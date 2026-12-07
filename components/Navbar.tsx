import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import StartLights from "@/components/StartLights";

export default async function Navbar() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let username: string | null = null;
  let avatarUrl: string | null = null;
  let pendingRequests = 0;
  if (user) {
    const [{ data: profile }, { count }] = await Promise.all([
      supabase
        .from("profiles")
        .select("username, avatar_url")
        .eq("id", user.id)
        .single(),
      supabase
        .from("contacts")
        .select("id", { count: "exact", head: true })
        .eq("recipient_id", user.id)
        .eq("status", "pending"),
    ]);
    username = profile?.username ?? null;
    avatarUrl = profile?.avatar_url ?? null;
    pendingRequests = count ?? 0;
  }

  return (
    <header className="sticky top-0 z-20 border-b border-asphalt-700 bg-asphalt-950/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-3 py-3 sm:px-4">
        <Link href="/feed" className="flex shrink-0 items-center gap-2.5">
          <span className="hidden sm:inline-flex">
            <StartLights size="sm" />
          </span>
          <span className="font-display text-base font-700 tracking-wide text-paper sm:text-xl">
            Lights<span className="text-flag-red">N</span>Go
          </span>
        </Link>

        {user ? (
          <nav className="flex min-w-0 items-center gap-2.5 text-[13px] sm:gap-5 sm:text-sm">
            <Link href="/feed" className="text-paper/80 hover:text-paper">
              Feed
            </Link>
            <Link href="/races" className="text-paper/80 hover:text-paper">
              Races
            </Link>
            <Link href="/play" className="text-paper/80 hover:text-paper">
              Play
            </Link>
            <Link
              href="/messages"
              className="relative text-paper/80 hover:text-paper"
              aria-label={
                pendingRequests > 0
                  ? `Messages, ${pendingRequests} new contact request${pendingRequests === 1 ? "" : "s"}`
                  : undefined
              }
            >
              Messages
              {pendingRequests > 0 && (
                <span className="absolute -right-2 -top-1.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-flag-red px-1 font-mono text-[9px] font-medium leading-none text-paper">
                  {pendingRequests > 9 ? "9+" : pendingRequests}
                </span>
              )}
            </Link>
            <Link
              href="/profile"
              className="flex shrink-0 items-center gap-2 rounded-sm border border-asphalt-600 px-1.5 py-1 text-paper hover:border-flag-red sm:px-3 sm:py-1.5"
            >
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt=""
                  className="h-6 w-6 shrink-0 rounded-full object-cover sm:h-5 sm:w-5"
                />
              ) : null}
              <span className={avatarUrl ? "hidden sm:inline" : ""}>
                {username ?? "Profile"}
              </span>
            </Link>
          </nav>
        ) : (
          <nav className="flex items-center gap-3 text-sm">
            <Link href="/login" className="text-paper/80 hover:text-paper">
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-sm bg-flag-red px-3 py-1.5 font-medium text-paper hover:bg-flag-red/90"
            >
              Join
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
