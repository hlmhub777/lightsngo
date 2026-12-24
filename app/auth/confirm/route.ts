import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

const TYPES: EmailOtpType[] = ["signup", "email", "recovery", "email_change", "magiclink"];

/** Only allow redirects inside our own site. */
function safePath(path: string | null): string | null {
  return path && path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\") ? path : null;
}

// The confirmation email links here with a one-time `token_hash`. Unlike the
// `code` used by /auth/callback, it works in ANY browser: people often sign up
// inside Instagram's browser and open the email somewhere else.
// `redirect_to` is the emailRedirectTo from sign-up; we only read ?next= from it.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  let next = safePath(searchParams.get("next"));
  const redirectTo = searchParams.get("redirect_to");
  if (!next && redirectTo) {
    try {
      next = safePath(new URL(redirectTo, origin).searchParams.get("next"));
    } catch {
      // Not a valid URL: fall back to the feed below.
    }
  }

  if (!tokenHash || !type || !TYPES.includes(type)) {
    return NextResponse.redirect(`${origin}/login?error=otp_expired`);
  }

  const supabase = createClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(error.code ?? "otp_expired")}`
    );
  }

  return NextResponse.redirect(`${origin}${next ?? "/feed"}`);
}
