"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Phase = "ready" | "lights" | "go" | "result" | "jump";
type Row = { username: string; best_ms: number; attempts: number; driver_label: string | null };

const F1_MS = 200; // typical F1 driver reaction at a race start (in the car)
const FAN_MS = 320; // typical fan on a phone: human reaction plus touchscreen and display delay
const MIN_REAL_MS = 100; // faster than this is a guess, not a reaction

// Thresholds are for phone times: phones add roughly 50–150 ms of touch and screen delay.
function verdict(ms: number) {
  if (ms < 190) return "Faster than most F1 drivers. Are you sure you're not on the grid?";
  if (ms <= 230) return "F1-level reflexes. Lights out and away you go!";
  if (ms <= 280) return "Close to the grid! Quicker than most fans.";
  if (ms <= 350) return "Average fan. The grid would have left you behind.";
  return "Still on the grid… try again!";
}

export default function ReflexGame({ userId }: { userId: string | null }) {
  const supabase = useRef(createClient()).current;
  const [phase, setPhase] = useState<Phase>("ready");
  const [lit, setLit] = useState(0);
  const [ms, setMs] = useState<number | null>(null);
  const [best, setBest] = useState<number | null>(null);
  const [tries, setTries] = useState<number[]>([]);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [board, setBoard] = useState<Row[]>([]);
  const [myRank, setMyRank] = useState<{ rank: number; total: number; best: number } | null>(null);

  const outAt = useRef(0);
  const frameMs = useRef(16.7);
  const timers = useRef<number[]>([]);
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const loadBoard = useCallback(async () => {
    const { data } = await supabase.rpc("reflex_leaderboard", { limit_n: 10 });
    setBoard((data as Row[] | null) ?? []);
    if (userId) {
      const { data: mine } = await supabase
        .from("reflex_scores")
        .select("reaction_ms")
        .eq("user_id", userId)
        .order("reaction_ms", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (mine) {
        const { data: r } = await supabase.rpc("reflex_rank", { ms: mine.reaction_ms });
        const row = Array.isArray(r) ? r[0] : r;
        if (row) setMyRank({ rank: Number(row.rank), total: Number(row.total), best: mine.reaction_ms });
      }
    }
  }, [supabase, userId]);

  useEffect(() => {
    loadBoard();
    return clearTimers;
  }, [loadBoard]);

  // Measure this screen's frame time (60/90/120 Hz), so "lights out" is timed at the frame it is shown.
  useEffect(() => {
    let n = 0;
    let t0 = 0;
    let id = 0;
    const f = (t: number) => {
      if (!n) t0 = t;
      n++;
      if (n < 31) id = requestAnimationFrame(f);
      else frameMs.current = (t - t0) / 30;
    };
    id = requestAnimationFrame(f);
    return () => cancelAnimationFrame(id);
  }, []);

  function startSequence() {
    clearTimers();
    setLit(0);
    setMs(null);
    setSaved("idle");
    setPhase("lights");
    // One light every 0.8 s, like a real start, then a random hold before lights out.
    for (let i = 1; i <= 5; i++) {
      timers.current.push(window.setTimeout(() => setLit(i), i * 800));
    }
    const hold = 5 * 800 + 400 + Math.random() * 2400;
    timers.current.push(
      window.setTimeout(() => {
        // Switch the lights off inside an animation frame: they reach the screen one frame later,
        // so the clock starts when the player can actually see lights out.
        requestAnimationFrame((t) => {
          setLit(0);
          outAt.current = t + frameMs.current;
          setPhase("go");
        });
      }, hold)
    );
  }

  async function record(reaction: number) {
    setMs(reaction);
    setTries((t) => [reaction, ...t].slice(0, 5));
    setBest((b) => (b == null || reaction < b ? reaction : b));
    setPhase("result");
    if (userId) {
      setSaved("saving");
      const { error } = await supabase.from("reflex_scores").insert({ user_id: userId, reaction_ms: reaction });
      setSaved(error ? "error" : "saved");
      if (!error) loadBoard();
    }
  }

  function tap(touchedAt: number = performance.now()) {
    if (phase === "ready" || phase === "result" || phase === "jump") {
      startSequence();
    } else if (phase === "lights") {
      clearTimers();
      setLit(0);
      setPhase("jump");
    } else if (phase === "go") {
      // touchedAt is when the screen registered the touch, not when the code got round to it.
      const reaction = Math.round(touchedAt - outAt.current);
      if (reaction < MIN_REAL_MS) {
        setPhase("jump");
        return;
      }
      record(reaction);
    }
  }

  // Space / Enter also work on a computer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        tap(e.timeStamp || performance.now());
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const bar = (v: number) => `${Math.max(8, Math.min(100, (v / 450) * 100))}%`;

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-16 pt-6">
      <h1 className="text-center font-display text-3xl font-700 text-paper">
        Are your reflexes <span className="text-flag-red">F1 fast</span>?
      </h1>
      <p className="mt-1 text-center text-sm text-paper/60">
        Wait for the five red lights to go out, then tap as fast as you can.
      </p>

      {/* The game area: tap anywhere on it */}
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          tap(e.nativeEvent.timeStamp || performance.now());
        }}
        className="mt-5 flex w-full select-none flex-col items-center justify-center rounded-sm border border-asphalt-700 bg-asphalt-900 px-4 py-8 focus:outline-none focus-visible:ring-2 focus-visible:ring-flag-amber"
        style={{ touchAction: "manipulation", minHeight: 300 }}
        aria-label="Reaction game: tap to start, then tap when the lights go out"
      >
        <div className="flex gap-2.5 rounded-sm bg-asphalt-800 p-3 sm:gap-3 sm:p-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <span
              key={i}
              className="h-10 w-10 rounded-full sm:h-12 sm:w-12"
              style={
                i <= lit
                  ? { backgroundColor: "#E10600", boxShadow: "0 0 18px rgba(225,6,0,.8)" }
                  : { backgroundColor: "#3A4250" }
              }
            />
          ))}
        </div>

        <div className="mt-7 min-h-[96px] text-center">
          {phase === "ready" && (
            <p className="font-display text-3xl font-700 text-paper">TAP TO START</p>
          )}
          {/* Like a real F1 start: no "GO" sign. The text stays the same, the only cue is the lights going out. */}
          {(phase === "lights" || phase === "go") && (
            <p className="font-display text-2xl font-700 text-paper/70">TAP WHEN THE LIGHTS GO OUT</p>
          )}
          {phase === "jump" && (
            <>
              <p className="font-display text-4xl font-700 text-flag-red">JUMP START!</p>
              <p className="mt-1 text-sm text-paper/70">You moved before lights out. Tap to try again.</p>
            </>
          )}
          {phase === "result" && ms != null && (
            <>
              <p className="font-display text-6xl font-700 text-flag-amber">{(ms / 1000).toFixed(3)} s</p>
              <p className="mt-2 text-sm text-paper/80">{verdict(ms)}</p>
              <p className="mt-1 text-xs text-paper/50">Tap to race again</p>
            </>
          )}
        </div>
      </button>

      {/* You vs the grid */}
      {ms != null && phase === "result" && (
        <div className="mt-4 space-y-2 rounded-sm border border-asphalt-700 bg-asphalt-900 p-4 text-sm">
          {[
            { label: "You", v: ms, c: "#F5A623" },
            { label: "F1 driver (in the car)", v: F1_MS, c: "#E10600" },
            { label: "Fan on a phone", v: FAN_MS, c: "#3A4250" },
          ].map((r) => (
            <div key={r.label} className="flex items-center gap-3">
              <span className="w-36 shrink-0 text-paper/80">{r.label}</span>
              <span className="h-3 min-w-0 flex-1 rounded-sm bg-asphalt-800">
                <span className="block h-3 rounded-sm" style={{ width: bar(r.v), backgroundColor: r.c }} />
              </span>
              <span className="ml-auto shrink-0 font-mono text-paper">{(r.v / 1000).toFixed(3)} s</span>
            </div>
          ))}
          {best != null && (
            <p className="pt-1 text-paper/60">
              Session best: <b className="text-paper">{(best / 1000).toFixed(3)} s</b>
              {tries.length > 1 && <> · last {tries.length}: {tries.map((t) => (t / 1000).toFixed(3)).join(", ")}</>}
            </p>
          )}
          {userId && saved === "saved" && <p className="text-signal-green">Saved to the leaderboard ✓</p>}
          {userId && saved === "error" && <p className="text-flag-red">Couldn&rsquo;t save this one. Try again.</p>}
        </div>
      )}

      {/* Visitors: join to get on the board */}
      {!userId && (
        <div className="mt-4 rounded-sm border border-flag-red/40 bg-asphalt-900 p-4 text-center">
          <p className="font-display text-xl font-700 text-paper">Want your name on the leaderboard?</p>
          <p className="mt-1 text-sm text-paper/70">
            Create a free LightsNGo account to save your times and race every F1 fan.
          </p>
          <div className="mt-3 flex justify-center gap-3">
            <Link
              href="/signup?next=/reflex"
              className="rounded-sm bg-flag-red px-5 py-2.5 font-medium text-paper hover:bg-flag-red/90"
            >
              Join free
            </Link>
            <Link
              href="/login?next=/reflex"
              className="rounded-sm border border-asphalt-600 px-5 py-2.5 font-medium text-paper hover:border-paper/50"
            >
              Log in
            </Link>
          </div>
        </div>
      )}

      {/* Public leaderboard: usernames and best times only */}
      <div className="mt-6">
        <h2 className="font-display text-lg font-700 tracking-wide text-flag-amber">FASTEST FANS</h2>
        <p className="text-xs text-paper/60">🌍 One worldwide leaderboard: you&rsquo;re racing F1 fans from every country.</p>
        {(() => {
          const pro = board.find((r) => r.driver_label);
          return pro ? (
            <p className="mt-2 rounded-sm border border-flag-amber/40 bg-asphalt-900 px-3 py-2 text-sm text-paper">
              🏁 <b>Beat the pro:</b> {pro.username} ({pro.driver_label}) ·{" "}
              <span className="whitespace-nowrap font-mono">{(pro.best_ms / 1000).toFixed(3)} s</span>
            </p>
          ) : null;
        })()}
        <ol className="mt-2 divide-y divide-asphalt-800 rounded-sm border border-asphalt-700 bg-asphalt-900 text-sm">
          {board.length === 0 && <li className="px-4 py-3 text-paper/60">No times yet. Be the first!</li>}
          {board.map((r, i) => (
            <li key={r.username + i} className="flex items-center gap-3 px-4 py-2.5">
              <span className="w-6 text-paper/50">{i + 1}.</span>
              <span className="min-w-0 flex-1 truncate text-paper">
                {r.username}
                {r.driver_label && (
                  <span className="ml-2 rounded-sm bg-flag-amber/15 px-1.5 py-0.5 align-middle text-[11px] font-medium text-flag-amber">
                    ✔ {r.driver_label}
                  </span>
                )}
              </span>
              <span className="font-mono text-paper">{(r.best_ms / 1000).toFixed(3)} s</span>
            </li>
          ))}
        </ol>
        {userId && myRank && (
          <p className="mt-2 text-sm text-paper/70">
            You: #{myRank.rank} of {myRank.total} · best {(myRank.best / 1000).toFixed(3)} s
          </p>
        )}
      </div>

      <p className="mt-6 text-center text-sm text-paper/70">
        🌍 Every time goes on one global board. Beat fans from all over the world, one lights-out at a time.
      </p>
      <p className="mt-2 text-center text-xs text-paper/40">
        F1 drivers react in about 0.2 s. Phones add a little touch and screen delay, the same for everyone on the board. Times under 0.100 s count as a jump start.
      </p>
    </div>
  );
}
