import type { SupabaseClient } from "@supabase/supabase-js";

// Super Licence (the fan card) levels. A fan's level comes from points earned on LightsNGo,
// including the LightsNGo games.
// Later phases will unlock a different card style per level.
export type Level = {
  name: "Rookie" | "Driver" | "Racer" | "Pro" | "Champion" | "Legend";
  min: number;
  // Frame colours for the Collector Card (gradient stops).
  frame: [string, string, string];
};

// Super Licence levels. Thresholds were chosen so nobody drops a level
// when the old Rookie/Racer/Podium/Legend ladder was renamed.
export const LEVELS: Level[] = [
  { name: "Rookie", min: 0, frame: ["#8A94A3", "#E6E9EE", "#8A94A3"] },
  { name: "Driver", min: 100, frame: ["#4F78B8", "#CFE0F7", "#4F78B8"] },
  { name: "Racer", min: 250, frame: ["#E10600", "#FF6A3D", "#E10600"] },
  { name: "Pro", min: 600, frame: ["#D4AF37", "#F7E7A1", "#8A6D1D"] },
  { name: "Champion", min: 1000, frame: ["#F5A623", "#FFF3C4", "#E10600"] },
  { name: "Legend", min: 3000, frame: ["#F5A623", "#FFFFFF", "#F5A623"] },
];

// How points are earned. Shown to fans on their own profile.
export const POINTS = {
  raceAttended: 100,
  guideTip: 25,
  post: 10,
  likeReceived: 2,
  completeProfile: 50,
} as const;

// Game points: earned from your best results, so playing smarter counts,
// not playing more. Each line is earned once.
export const GAME_POINTS = {
  played: 20, // per game you've played at least once (Reflex/Dash, Pit Stop, Racing Line)
  reflex: [
    { under: 200, pts: 150, label: "Reflex under 200 ms" },
    { under: 250, pts: 75, label: "Reflex under 250 ms" },
    { under: 300, pts: 30, label: "Reflex under 300 ms" },
  ],
  pitstop: [
    { under: 50, pts: 150, label: "Perfect Pit Stop (within 5 cm)" },
    { under: 200, pts: 75, label: "Pit Stop within 20 cm" },
    { under: 500, pts: 30, label: "Pit Stop within 50 cm" },
  ],
  line: { win: 200, podium: 100 },
} as const;

type GameRecords = {
  playedReflexDash: boolean;
  bestReactionMs: number | null;
  playedPitstop: boolean;
  bestPitMm: number | null;
  playedLine: boolean;
  bestLinePosition: number | null;
};

function tierPoints(value: number | null, tiers: readonly { under: number; pts: number }[]) {
  if (value == null) return 0;
  for (const t of tiers) if (value < t.under) return t.pts;
  return 0;
}

export function gamePointsFor(g: GameRecords) {
  let pts = 0;
  if (g.playedReflexDash) pts += GAME_POINTS.played;
  if (g.playedPitstop) pts += GAME_POINTS.played;
  if (g.playedLine) pts += GAME_POINTS.played;
  pts += tierPoints(g.bestReactionMs, GAME_POINTS.reflex);
  pts += tierPoints(g.bestPitMm, GAME_POINTS.pitstop);
  if (g.bestLinePosition === 1) pts += GAME_POINTS.line.win;
  else if (g.bestLinePosition != null && g.bestLinePosition <= 3) pts += GAME_POINTS.line.podium;
  return pts;
}

export function levelFor(points: number) {
  let index = 0;
  LEVELS.forEach((l, i) => {
    if (points >= l.min) index = i;
  });
  const level = LEVELS[index];
  const next = LEVELS[index + 1] ?? null;
  return { level, index, next };
}

export type FanCardData = {
  id: string;
  username: string;
  avatarUrl: string | null;
  country: string | null;
  team: string | null;
  driver: string | null;
  age: number | null;
  tracks: string[];
  points: number;
  fanNumber: number;
  breakdown: {
    races: number;
    tips: number;
    posts: number;
    likes: number;
    complete: boolean;
    games: number;
  };
};

type ProfileRow = {
  id: string;
  username: string;
  avatar_url: string | null;
  country: string | null;
  birth_year: number | null;
  favorite_team: string | null;
  favorite_driver: string | null;
  tracks_visited: string[] | null;
  created_at: string;
};

export const FAN_CARD_PROFILE_FIELDS =
  "id, username, avatar_url, country, birth_year, favorite_team, favorite_driver, tracks_visited, created_at";

// Counts a fan's activity and turns it into points. Runs on the server with
// the signed-in visitor's session (all counted tables are readable by members).
export async function getFanCardData(
  supabase: SupabaseClient,
  profile: ProfileRow
): Promise<FanCardData> {
  const [posts, tips, likes, earlier, reflex, pit, line] = await Promise.all([
    supabase
      .from("posts")
      .select("id", { count: "exact", head: true })
      .eq("author_id", profile.id),
    supabase
      .from("guide_entries")
      .select("id", { count: "exact", head: true })
      .eq("author_id", profile.id),
    supabase
      .from("post_likes")
      .select("id, posts!inner(author_id)", { count: "exact", head: true })
      .eq("posts.author_id", profile.id)
      .neq("user_id", profile.id),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .lte("created_at", profile.created_at),
    supabase
      .from("game_leaderboard")
      .select("best_reaction_ms, runs")
      .eq("user_id", profile.id)
      .maybeSingle(),
    supabase
      .from("pitstop_leaderboard")
      .select("best_mm, stops")
      .eq("user_id", profile.id)
      .maybeSingle(),
    // Racing Line may not exist yet on older databases: a failed query just counts as "not played".
    supabase
      .from("line_scores")
      .select("position")
      .eq("user_id", profile.id)
      .order("position", { ascending: true })
      .limit(1),
  ]);

  const lineBest = !line.error && line.data && line.data.length > 0 ? (line.data[0] as { position: number }).position : null;
  const games = gamePointsFor({
    playedReflexDash: !reflex.error && Boolean(reflex.data),
    bestReactionMs: (!reflex.error && (reflex.data as { best_reaction_ms: number | null } | null)?.best_reaction_ms) || null,
    playedPitstop: !pit.error && Boolean(pit.data),
    bestPitMm: !pit.error && pit.data ? (pit.data as { best_mm: number }).best_mm : null,
    playedLine: lineBest != null,
    bestLinePosition: lineBest,
  });

  const tracks = profile.tracks_visited ?? [];
  const complete = Boolean(
    profile.avatar_url &&
      profile.country &&
      profile.birth_year &&
      profile.favorite_team &&
      profile.favorite_driver
  );
  const breakdown = {
    races: tracks.length,
    tips: tips.count ?? 0,
    posts: posts.count ?? 0,
    likes: likes.count ?? 0,
    complete,
    games,
  };
  const points =
    breakdown.races * POINTS.raceAttended +
    breakdown.tips * POINTS.guideTip +
    breakdown.posts * POINTS.post +
    breakdown.likes * POINTS.likeReceived +
    (complete ? POINTS.completeProfile : 0) +
    games;

  return {
    id: profile.id,
    username: profile.username,
    avatarUrl: profile.avatar_url,
    country: profile.country,
    team: profile.favorite_team,
    driver: profile.favorite_driver,
    age: profile.birth_year ? new Date().getFullYear() - profile.birth_year : null,
    tracks,
    points,
    fanNumber: Math.max(1, earlier.count ?? 1),
    breakdown,
  };
}

export function formatFanNumber(n: number) {
  return "#" + String(n).padStart(5, "0");
}
