"use client";

import { useCallback, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

// Hosts the Gear Shift mini-game (public/gearshift.html), saves every run
// to gearshift_scores and sends the all-time leaderboard back into the game.
const PENDING = "lng-pending-gearshift";

export default function GearShiftGame({ userId }: { userId: string | null }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const supabase = useRef(createClient()).current;

  const sendBoard = useCallback(async () => {
    const win = frame.current?.contentWindow;
    if (!win) return;

    // Guests can play but can't see or join the leaderboard: invite them to sign up.
    if (!userId) {
      win.postMessage({ type: "lng-gear-board", guest: true, signup: "/signup?next=/play/gearshift" }, window.location.origin);
      return;
    }

    const [{ data: rows }, { data: mine }, { count: total }] = await Promise.all([
      supabase
        .from("gearshift_leaderboard")
        .select("user_id, username, best_ms")
        .order("best_ms", { ascending: true })
        .limit(10),
      supabase.from("gearshift_leaderboard").select("best_ms").eq("user_id", userId).maybeSingle(),
      supabase.from("gearshift_leaderboard").select("user_id", { count: "exact", head: true }),
    ]);

    let myRank: number | null = null;
    if (mine && mine.best_ms != null) {
      const { count: ahead } = await supabase
        .from("gearshift_leaderboard")
        .select("user_id", { count: "exact", head: true })
        .lt("best_ms", mine.best_ms);
      myRank = (ahead ?? 0) + 1;
    }

    win.postMessage(
      {
        type: "lng-gear-board",
        rows: rows ?? [],
        me: userId,
        myBest: mine?.best_ms ?? null,
        myRank,
        total: total ?? 0,
      },
      window.location.origin
    );
  }, [supabase, userId]);

  // A run finished before signing up is saved as soon as the player has an account.
  useEffect(() => {
    if (!userId) return;
    let pending: { total_ms: number; perfect: number } | null = null;
    try {
      pending = JSON.parse(localStorage.getItem(PENDING) || "null");
    } catch {}
    if (!pending || typeof pending.total_ms !== "number") return;
    localStorage.removeItem(PENDING);
    supabase
      .from("gearshift_scores")
      .insert({ user_id: userId, total_ms: Math.round(pending.total_ms), perfect: pending.perfect })
      .then(() => sendBoard());
  }, [userId, supabase, sendBoard]);

  useEffect(() => {
    async function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin) return;
      if (e.source !== frame.current?.contentWindow) return;
      const m = e.data;
      if (m?.type === "lng-gear-ready") {
        sendBoard();
      } else if (m?.type === "lng-gear-score") {
        const total_ms = Math.max(0, Math.min(100000, Math.round(Number(m.total_ms))));
        if (!Number.isFinite(total_ms)) return;
        const perfect = Math.max(0, Math.min(7, Math.round(Number(m.perfect) || 0)));
        if (!userId) {
          // Keep the guest's best run; it is saved to their account once they sign up.
          try {
            const prev = JSON.parse(localStorage.getItem(PENDING) || "null");
            if (!prev || total_ms < prev.total_ms) {
              localStorage.setItem(PENDING, JSON.stringify({ total_ms, perfect }));
            }
          } catch {}
          sendBoard();
          return;
        }
        await supabase.from("gearshift_scores").insert({ user_id: userId, total_ms, perfect });
        sendBoard();
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [sendBoard, supabase, userId]);

  return (
    <iframe
      ref={frame}
      src="/gearshift.html?v=1"
      title="LightsNGo Gear Shift"
      className="block h-[calc(100dvh-57px)] w-full border-0"
    />
  );
}
