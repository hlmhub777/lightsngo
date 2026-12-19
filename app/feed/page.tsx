import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PostComposer from "@/components/PostComposer";
import PostCard from "@/components/PostCard";
import Link from "next/link";
import GameIcon from "@/components/GameIcon";

type Mood = "paddock" | "games";

export default async function FeedPage({ searchParams }: { searchParams: { tab?: string } }) {
  const mood: Mood = searchParams?.tab === "games" ? "games" : "paddock";
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: posts } = await supabase
    .from("posts")
    .select(
      "id, content, image_url, video_url, game, created_at, author_id, author:profiles(username, avatar_url), race_event:race_events(slug, name, city)"
    )
    .eq("mood", mood)
    .order("created_at", { ascending: false })
    .limit(50);

  const { data: officials } = await supabase.from("official_accounts").select("user_id, label");
  const official = new Map((officials ?? []).map((o: { user_id: string; label: string }) => [o.user_id, o.label]));

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="font-display text-2xl font-700 text-paper">Feed</h1>

      <div role="tablist" className="mt-4 grid grid-cols-2 gap-1 rounded-md border border-asphalt-700 bg-asphalt-900 p-1">
        {([
          ["paddock", "🥂 Paddock", "Race trips, hospitality, style"],
          ["games", "🎮 Games", "Scores, records, challenges"],
        ] as const).map(([key, label, sub]) => (
          <Link
            key={key}
            role="tab"
            aria-selected={mood === key}
            href={key === "paddock" ? "/feed" : "/feed?tab=games"}
            className={
              "rounded-[5px] px-3 py-2 text-center transition " +
              (mood === key ? "bg-asphalt-700 text-paper" : "text-paper/55 hover:text-paper")
            }
          >
            <span className="block font-display text-base font-700">{label}</span>
            <span className="block text-[11px] text-paper/50">{sub}</span>
          </Link>
        ))}
      </div>

      {mood === "games" && (
        <div className="mt-4 grid grid-cols-5 gap-2">
          {([
            ["/reflex", "reflex", "Reflex"],
            ["/play/dash", "dash", "Dash"],
            ["/play/pitstop", "pitstop", "Pit Stop"],
            ["/play/line", "line", "Racing Line"],
            ["/play/gearshift", "gearshift", "Gear Shift"],
          ] as const).map(([href, icon, name]) => (
            <Link key={href} href={href} className="flex flex-col items-center gap-1 text-center text-[11px] text-paper/70 hover:text-paper">
              <GameIcon game={icon} size={52} />
              {name}
            </Link>
          ))}
        </div>
      )}

      <div className="mt-6">
        <PostComposer userId={user.id} mood={mood} />
      </div>

      <div className="mt-6 flex flex-col gap-4">
        {posts && posts.length > 0 ? (
          posts.map((post: any) => (
            <PostCard key={post.id} post={post} currentUserId={user.id} officialLabel={official.get(post.author_id) ?? null} />
          ))
        ) : (
          <p className="rounded-sm border border-dashed border-asphalt-600 p-6 text-center text-sm text-paper/50">
            {mood === "paddock"
              ? "No race-trip posts yet. Been to a Grand Prix? Share the view from your seat."
              : "No game posts yet. Beat a record? Post it here."}
          </p>
        )}
      </div>
    </div>
  );
}
