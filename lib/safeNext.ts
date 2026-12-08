/** Where to send someone after login/signup: a ?next=/path on this site, else the feed. */
export function safeNext(fallback = "/feed"): string {
  if (typeof window === "undefined") return fallback;
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}
