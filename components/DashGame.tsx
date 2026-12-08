"use client";

import { useCallback, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

type Score = {
  score: number;
  distance: number;
  reaction_ms: number | null;
  finish_position: number;
  duration_ms: number | null;
};

// Hosts the Dash mini-game (public/dash.html), saves every finished run
// to game_scores and sends the all-time leaderboard back into the game.
export default function DashGame({ userId }: { userId: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const supabase = useRef(createClient()).current;

  const sendBoard = useCallback(async () => {
    const win = frame.current?.contentWindow;
    if (!win) return;

    const [{ data: rows }, { data: mine }, { count: total }] = await Promise.all([
      supabase
        .from("game_leaderboard")
        .select("user_id, username, best_score, best_score_ms")
        .not("best_score", "is", null)
        .order("best_score", { ascending: false })
        .order("best_score_ms", { ascending: true, nullsFirst: false })
        .limit(10),
      supabase
        .from("game_leaderboard")
        .select("best_score")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("game_leaderboard")
        .select("user_id", { count: "exact", head: true })
        .not("best_score", "is", null),
    ]);

    let myRank: number | null = null;
    if (mine && mine.best_score != null) {
      const { count: ahead } = await supabase
        .from("game_leaderboard")
        .select("user_id", { count: "exact", head: true })
        .gt("best_score", mine.best_score);
      myRank = (ahead ?? 0) + 1;
    }

    win.postMessage(
      {
        type: "lng-dash-board",
        rows: rows ?? [],
        me: userId,
        myBest: mine?.best_score ?? null,
        myRank,
        total: total ?? 0,
      },
      window.location.origin
    );
  }, [supabase, userId]);

  useEffect(() => {
    async function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin) return;
      if (e.source !== frame.current?.contentWindow) return;
      const m = e.data;
      if (m?.type === "lng-dash-ready") {
        sendBoard();
      } else if (m?.type === "lng-dash-score") {
        const s = m as Score;
        const score = Math.max(0, Math.min(100000, Math.round(Number(s.score) || 0)));
        const distance = Math.max(0, Math.min(200000, Math.round(Number(s.distance) || 0)));
        const reaction =
          s.reaction_ms == null ? null : Math.max(0, Math.min(5000, Math.round(Number(s.reaction_ms))));
        const position = Math.max(1, Math.min(20, Math.round(Number(s.finish_position) || 20)));
        const duration =
          s.duration_ms == null ? null : Math.max(0, Math.min(3600000, Math.round(Number(s.duration_ms) || 0)));
        await supabase.from("game_scores").insert({
          user_id: userId,
          score,
          distance,
          reaction_ms: reaction,
          finish_position: position,
          duration_ms: duration,
        });
        sendBoard();
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [sendBoard, supabase, userId]);

  return (
    <iframe
      ref={frame}
      src="/dash.html"
      title="LightsNGo Dash"
      className="block h-[calc(100dvh-57px)] w-full border-0"
    />
  );
}
