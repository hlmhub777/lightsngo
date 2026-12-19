// The LightsNGo games, used to tag posts in the Games feed.
export const GAMES = [
  { key: "reflex", name: "Reflex", href: "/reflex" },
  { key: "dash", name: "Dash", href: "/play/dash" },
  { key: "pitstop", name: "Pit Stop", href: "/play/pitstop" },
  { key: "line", name: "Racing Line", href: "/play/line" },
  { key: "gearshift", name: "Gear Shift", href: "/play/gearshift" },
] as const;

export type GameKey = (typeof GAMES)[number]["key"];

export function gameByKey(key: string | null | undefined) {
  return GAMES.find((g) => g.key === key) ?? null;
}
