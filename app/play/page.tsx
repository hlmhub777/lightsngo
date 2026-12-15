import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Play — LightsNGo games",
  description: "Four F1 games for LightsNGo fans: the Reflex test, Dash, Pit Stop and Racing Line. Every score goes on the all-time leaderboard.",
};

const GAMES = [
  {
    href: "/reflex",
    name: "Reflex",
    line: "Five red lights. Lights out. Tap. Are you as fast as an F1 driver (~0.2 s)?",
    tag: "One tap",
  },
  {
    href: "/play/dash",
    name: "Dash",
    line: "Launch off the line, then dodge every row of cars. +1 per row. One touch and it's over.",
    tag: "Endless",
  },
  {
    href: "/play/pitstop",
    name: "Pit Stop",
    line: "Roll in at 80 km/h. Tap once to brake. Stop your nose exactly on the yellow line.",
    tag: "One try",
  },
  {
    href: "/play/line",
    name: "Racing Line",
    line: "One lap of Monaco from the back of the grid. A better line carries more speed: pass them all.",
    tag: "Monaco",
  },
];

export default async function PlayPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/play");

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-16 pt-8">
      <h1 className="font-display text-3xl font-700 text-paper">Play</h1>
      <p className="mt-1 text-sm text-paper/60">Four F1 games. Every score goes on the all-time leaderboard.</p>
      <div className="mt-5 space-y-3">
        {GAMES.map((g) => (
          <Link
            key={g.href}
            href={g.href}
            className="block rounded-sm border border-asphalt-700 bg-asphalt-900 p-5 hover:border-flag-red"
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-2xl font-700 text-paper">{g.name}</span>
              <span className="rounded-sm bg-asphalt-800 px-2 py-0.5 font-mono text-xs text-flag-amber">{g.tag}</span>
            </div>
            <p className="mt-1.5 text-sm text-paper/70">{g.line}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
