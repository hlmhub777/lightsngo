import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import GameIcon from "@/components/GameIcon";

export const metadata = {
  title: "Play — LightsNGo games",
  description: "Five F1 games for LightsNGo fans: the Reflex test, Dash, Pit Stop, Racing Line and Gear Shift. Every score goes on the all-time leaderboard.",
};

const GAMES = [
  {
    href: "/reflex",
    icon: "reflex" as const,
    name: "Reflex",
    line: "Five red lights. Lights out. Tap. Are you as fast as an F1 driver (~0.2 s)?",
    tag: "One tap",
  },
  {
    href: "/play/dash",
    icon: "dash" as const,
    name: "Dash",
    line: "Launch off the line, then dodge every row of cars. +1 per row. One touch and it's over.",
    tag: "Endless",
  },
  {
    href: "/play/pitstop",
    icon: "pitstop" as const,
    name: "Pit Stop",
    line: "Roll in at 80 km/h. Tap once to brake. Stop your nose exactly on the yellow line.",
    tag: "One try",
  },
  {
    href: "/play/line",
    icon: "line" as const,
    name: "Racing Line",
    line: "One lap of Monaco from the back of the grid. A better line carries more speed: pass them all.",
    tag: "Monaco",
  },
  {
    href: "/play/gearshift",
    icon: "gearshift" as const,
    name: "Gear Shift",
    line: "The shift lights fill up. Tap the moment all 15 are lit. Seven shifts, every gear faster.",
    tag: "New",
  },
];

export default async function PlayPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // Open to everyone. Dash still needs an account; the others can be played as a guest.

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-16 pt-8">
      <h1 className="font-display text-3xl font-700 text-paper">Play</h1>
      <p className="mt-1 text-sm text-paper/60">
        Five F1 games. {user ? "Every score goes on the all-time leaderboard." : "Play free, no account needed. Sign up to save your scores."}
      </p>
      <div className="mt-5 space-y-3">
        {GAMES.map((g) => (
          <Link
            key={g.href}
            href={!user && g.href === "/play/dash" ? "/login?next=/play/dash" : g.href}
            className="flex items-center gap-4 rounded-md border border-asphalt-700 bg-asphalt-900 p-3 pr-4 transition hover:border-flag-red active:scale-[0.99]"
          >
            <GameIcon game={g.icon} size={72} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-xl font-700 text-paper">{g.name}</span>
                <span className="shrink-0 rounded-sm bg-asphalt-800 px-2 py-0.5 font-mono text-[11px] text-flag-amber">{g.tag}</span>
              </div>
              <p className="mt-1 text-[13px] leading-snug text-paper/65">{g.line}</p>
            </div>
            <span aria-hidden className="font-display text-2xl text-flag-red">›</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
