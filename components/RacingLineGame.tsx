"use client";

import { useCallback, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

// Hosts the Pit Stop mini-game (public/line.html), saves every stop
// to line_scores and sends the all-time leaderboard back into the game.
const PENDING = "lng-pending-line";

export default function RacingLineGame({ userId }: { userId: string | null }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const supabase = useRef(createClient()).current;

  const sendBoard = useCallback(async () => {
    const win = frame.current?.contentWindow;
    if (!win) return;

    // Guests can play but can't see or join the leaderboard: invite them to sign up.
    if (!userId) {
      win.postMessage({ type: "lng-line-board", guest: true, signup: "/signup?next=/play/line" }, window.location.origin);
      return;
    }

    const [{ data: rows }, { data: mine }, { count: total }] = await Promise.all([
      supabase
        .from("line_leaderboard")
        .select("user_id, username, best_ms")
        .eq("track", "monaco")
        .order("best_ms", { ascending: true })
        .limit(10),
      supabase.from("line_leaderboard").select("best_ms").eq("track", "monaco").eq("user_id", userId).maybeSingle(),
      supabase.from("line_leaderboard").select("user_id", { count: "exact", head: true }).eq("track", "monaco"),
    ]);

    let myRank: number | null = null;
    if (mine && mine.best_ms != null) {
      const { count: ahead } = await supabase
        .from("line_leaderboard")
        .select("user_id", { count: "exact", head: true })
        .eq("track", "monaco")
        .lt("best_ms", mine.best_ms);
      myRank = (ahead ?? 0) + 1;
    }

    win.postMessage(
      {
        type: "lng-line-board",
        rows: rows ?? [],
        me: userId,
        myBest: mine?.best_ms ?? null,
        myRank,
        total: total ?? 0,
      },
      window.location.origin
    );
  }, [supabase, userId]);

  // A lap driven before signing up is saved as soon as the player has an account.
  useEffect(() => {
    if (!userId) return;
    let p: { lap_ms: number; position: number; overtakes: number; hits: number } | null = null;
    try {
      p = JSON.parse(localStorage.getItem(PENDING) || "null");
    } catch {}
    if (!p || typeof p.lap_ms !== "number") return;
    localStorage.removeItem(PENDING);
    supabase
      .from("line_scores")
      .insert({ user_id: userId, track: "monaco", lap_ms: p.lap_ms, position: p.position, overtakes: p.overtakes, hits: p.hits })
      .then(() => sendBoard());
  }, [userId, supabase, sendBoard]);

  useEffect(() => {
    async function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin) return;
      if (e.source !== frame.current?.contentWindow) return;
      const m = e.data;
      if (m?.type === "lng-line-ready") {
        sendBoard();
      } else if (m?.type === "lng-line-score") {
        const lap_ms = Math.round(Number(m.lap_ms) || 0);
        if (lap_ms < 30000 || lap_ms > 600000) return;
        const position = Math.max(1, Math.min(5, Math.round(Number(m.position) || 5)));
        const overtakes = Math.max(0, Math.min(50, Math.round(Number(m.overtakes) || 0)));
        const hits = Math.max(0, Math.min(500, Math.round(Number(m.hits) || 0)));
        if (!userId) {
          // Keep the guest's fastest lap; it is saved to their account once they sign up.
          try {
            const prev = JSON.parse(localStorage.getItem(PENDING) || "null");
            if (!prev || lap_ms < prev.lap_ms) {
              localStorage.setItem(PENDING, JSON.stringify({ lap_ms, position, overtakes, hits }));
            }
          } catch {}
          sendBoard();
          return;
        }
        await supabase.from("line_scores").insert({ user_id: userId, track: "monaco", lap_ms, position, overtakes, hits });
        sendBoard();
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [sendBoard, supabase, userId]);

  return (
    <iframe
      ref={frame}
      src="/line.html?v=2"
      title="LightsNGo Racing Line"
      className="block h-[calc(100dvh-57px)] w-full border-0"
    />
  );
}
