"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { safeNext } from "@/lib/safeNext";
import { createClient } from "@/lib/supabase/client";
import Captcha, { type CaptchaHandle } from "@/components/Captcha";
import PasswordInput from "@/components/PasswordInput";
import GoogleButton from "@/components/GoogleButton";
import { friendlyAuthError } from "@/lib/authErrors";
import { confirmRedirectUrl } from "@/lib/confirmRedirect";

const CAPTCHA_ENABLED = !!process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY;

// Youngest allowed birth year: someone born this year turns 18 at some point
// this calendar year. The 18+ checkbox covers the rest of the confirmation.
const LATEST_ALLOWED_YEAR = new Date().getFullYear() - 18;
const EARLIEST_YEAR = 1920;
const BIRTH_YEARS = Array.from(
  { length: LATEST_ALLOWED_YEAR - EARLIEST_YEAR + 1 },
  (_, i) => LATEST_ALLOWED_YEAR - i
);

export default function SignupPage() {
  const router = useRouter();
  const supabase = createClient();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const [resendInfo, setResendInfo] = useState<string | null>(null);
  const captchaRef = useRef<CaptchaHandle>(null);

  async function resendConfirmation() {
    setError(null);
    setResendInfo(null);
    if (CAPTCHA_ENABLED && !captchaToken) {
      setError("Tick the verification check first, then tap resend.");
      return;
    }
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: confirmRedirectUrl(),
        captchaToken: captchaToken ?? undefined,
      },
    });
    setCaptchaToken(null);
    captchaRef.current?.reset();
    if (resendError) setError(friendlyAuthError(resendError));
    else setResendInfo("Sent! Check your inbox and spam folder.");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const year = Number(birthYear);
    if (!birthYear || year < EARLIEST_YEAR || year > LATEST_ALLOWED_YEAR) {
      setError("Please choose your birth year. You need to be 18 or older to join.");
      return;
    }

    if (!agreed) {
      setError(
        "You need to confirm you're 18+ and accept the Terms and Privacy Policy to continue."
      );
      return;
    }

    if (CAPTCHA_ENABLED && !captchaToken) {
      setError("Please complete the verification check below.");
      return;
    }

    setLoading(true);

    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username,
          birth_year: year,
          age_confirmed_18: true,
          terms_accepted: true,
        },
        emailRedirectTo: confirmRedirectUrl(),
        captchaToken: captchaToken ?? undefined,
      },
    });

    setLoading(false);

    if (signUpError) {
      setError(friendlyAuthError(signUpError));
      setCaptchaToken(null);
      captchaRef.current?.reset();
      return;
    }

    // Supabase doesn't error for an email that's already registered (to avoid
    // leaking accounts); it returns a user with no identities instead.
    if (data.user && (data.user.identities?.length ?? 0) === 0) {
      setError("An account with this email already exists. Try logging in instead.");
      setCaptchaToken(null);
      captchaRef.current?.reset();
      return;
    }

    // Email confirmation is on: no session yet, they need to click the link.
    if (!data.session) {
      setCaptchaToken(null);
      setCheckEmail(true);
      return;
    }

    router.push(safeNext());
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="font-display text-3xl font-700 text-paper">
        Join LightsNGo
      </h1>
      <p className="mt-1 text-sm text-paper/60">
        Set up your profile in a minute — you can add your team, tracks
        visited, and photo after this.
      </p>

      {checkEmail ? (
        <div className="mt-8 rounded-sm border border-asphalt-600 bg-asphalt-900 p-4 text-sm text-paper/80">
          <p className="font-medium text-paper">Almost there! 🏁</p>
          <p className="mt-2">
            We sent a confirmation link to <span className="text-flag-amber">{email}</span>.
            Open it to activate your account and get straight in.
          </p>
          <p className="mt-4 text-paper/60">
            Can&rsquo;t find it? Check your spam folder first, or send it again:
          </p>
          <div className="mt-3 flex flex-col gap-3">
            <Captcha
              ref={captchaRef}
              onVerify={(token) => setCaptchaToken(token)}
              onExpire={() => setCaptchaToken(null)}
            />
            {error && <p className="text-flag-red">{error}</p>}
            {resendInfo && <p className="text-paper">{resendInfo}</p>}
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <button
                type="button"
                onClick={resendConfirmation}
                className="text-flag-amber hover:underline"
              >
                Resend email
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setResendInfo(null);
                  setCaptchaToken(null);
                  setCheckEmail(false);
                }}
                className="text-paper/60 hover:underline"
              >
                Wrong email? Change it
              </button>
            </div>
          </div>
        </div>
      ) : (
      <>
      <div className="mt-8">
        <GoogleButton label="Sign up with Google" onError={setError} />
        <p className="mt-2 text-xs text-paper/50">
          With Google you&rsquo;ll confirm your birth year (18+) on the next step.
        </p>
        <div className="my-6 flex items-center gap-3 text-xs text-paper/40">
          <span className="h-px flex-1 bg-asphalt-600" />
          or with email
          <span className="h-px flex-1 bg-asphalt-600" />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="mb-1 block text-sm text-paper/70">Username</label>
          <input
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-sm border border-asphalt-600 bg-asphalt-900 px-3 py-2 text-paper outline-none focus:border-flag-red"
            placeholder="scuderia_sam"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-paper/70">Email</label>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-sm border border-asphalt-600 bg-asphalt-900 px-3 py-2 text-paper outline-none focus:border-flag-red"
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-paper/70">Password</label>
          <PasswordInput
            value={password}
            onChange={setPassword}
            minLength={8}
            placeholder="At least 8 characters"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-paper/70">Birth year</label>
          <select
            required
            value={birthYear}
            onChange={(e) => setBirthYear(e.target.value)}
            className="w-full rounded-sm border border-asphalt-600 bg-asphalt-900 px-3 py-2 text-paper outline-none focus:border-flag-red"
          >
            <option value="" disabled>
              Choose your birth year
            </option>
            {BIRTH_YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-paper/50">
            Used to confirm you&rsquo;re 18+. It appears on your profile for
            other members.
          </p>
        </div>

        <label className="flex items-start gap-2.5 text-sm text-paper/70">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-flag-red"
          />
          <span>
            I confirm I&rsquo;m 18 or older and agree to the{" "}
            <Link href="/terms" className="text-flag-amber hover:underline" target="_blank">
              Terms and Conditions
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-flag-amber hover:underline" target="_blank">
              Privacy Policy
            </Link>
            .
          </span>
        </label>

        <Captcha
          ref={captchaRef}
          onVerify={(token) => setCaptchaToken(token)}
          onExpire={() => setCaptchaToken(null)}
        />

        {error && <p className="text-sm text-flag-red">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 rounded-sm bg-flag-red px-4 py-2.5 font-medium text-paper hover:bg-flag-red/90 disabled:opacity-60"
        >
          {loading ? "Creating account…" : "Create account"}
        </button>
      </form>
      </>
      )}

      <p className="mt-6 text-sm text-paper/60">
        Already have an account?{" "}
        <Link href="/login" className="text-flag-amber hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
