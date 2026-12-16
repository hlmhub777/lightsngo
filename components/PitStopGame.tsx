"use client";

import { useCallback, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

// Hosts the Pit Stop mini-game (public/pitstop.html), saves every stop
// to pitstop_scores and sends the all-time leaderboard back into the game.
const PENDING = "lng-pending-pitstop";

export default function PitStopGame({ userId }: { userId: string | null }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const supabase = useRef(createClient()).current;

  const sendBoard = useCallback(async () => {
    const win = frame.current?.contentWindow;
    if (!win) return;

    // Guests can play but can't see or join the leaderboard: invite them to sign up.
    if (!userId) {
      win.postMessage({ type: "lng-pit-board", guest: true, signup: "/signup?next=/play/pitstop" }, window.location.origin);
      return;
    }

    const [{ data: rows }, { data: mine }, { count: total }] = await Promise.all([
      supabase
        .from("pitstop_leaderboard")
        .select("user_id, username, best_mm")
        .order("best_mm", { ascending: true })
        .limit(10),
      supabase.from("pitstop_leaderboard").select("best_mm").eq("user_id", userId).maybeSingle(),
      supabase.from("pitstop_leaderboard").select("user_id", { count: "exact", head: true }),
    ]);

    let myRank: number | null = null;
    if (mine && mine.best_mm != null) {
      const { count: ahead } = await supabase
        .from("pitstop_leaderboard")
        .select("user_id", { count: "exact", head: true })
        .lt("best_mm", mine.best_mm);
      myRank = (ahead ?? 0) + 1;
    }

    win.postMessage(
      {
        type: "lng-pit-board",
        rows: rows ?? [],
        me: userId,
        myBest: mine?.best_mm ?? null,
        myRank,
        total: total ?? 0,
      },
      window.location.origin
    );
  }, [supabase, userId]);

  // A stop made before signing up is saved as soon as the player has an account.
  useEffect(() => {
    if (!userId) return;
    let pending: { error_mm: number; brake_m: number | null } | null = null;
    try {
      pending = JSON.parse(localStorage.getItem(PENDING) || "null");
    } catch {}
    if (!pending || typeof pending.error_mm !== "number") return;
    localStorage.removeItem(PENDING);
    supabase
      .from("pitstop_scores")
      .insert({ user_id: userId, error_mm: Math.round(pending.error_mm), brake_m: pending.brake_m })
      .then(() => sendBoard());
  }, [userId, supabase, sendBoard]);

  useEffect(() => {
    async function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin) return;
      if (e.source !== frame.current?.contentWindow) return;
      const m = e.data;
      if (m?.type === "lng-pit-ready") {
        sendBoard();
      } else if (m?.type === "lng-pit-score") {
        // A drive-through (no brakes) is not a stop, so it doesn't go on the board.
        if (m.error_mm == null) return;
        const error_mm = Math.max(-100000, Math.min(100000, Math.round(Number(m.error_mm) || 0)));
        const brake_m =
          m.brake_m == null ? null : Math.max(-10, Math.min(200, Math.round(Number(m.brake_m) * 100) / 100));
        if (!userId) {
          // Keep the guest's best stop; it is saved to their account once they sign up.
          try {
            const prev = JSON.parse(localStorage.getItem(PENDING) || "null");
            if (!prev || Math.abs(error_mm) < Math.abs(prev.error_mm)) {
              localStorage.setItem(PENDING, JSON.stringify({ error_mm, brake_m }));
            }
          } catch {}
          sendBoard();
          return;
        }
        await supabase.from("pitstop_scores").insert({ user_id: userId, error_mm, brake_m });
        sendBoard();
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [sendBoard, supabase, userId]);

  return (
    <iframe
      ref={frame}
      src="/pitstop.html?v=3"
      title="LightsNGo Pit Stop"
      className="block h-[calc(100dvh-57px)] w-full border-0"
    />
  );
}
