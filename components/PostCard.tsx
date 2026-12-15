"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import LikeButton from "@/components/LikeButton";
import CommentSection from "@/components/CommentSection";
import ReportButton from "@/components/ReportButton";
import GameIcon from "@/components/GameIcon";
import { gameByKey } from "@/lib/games";

type Post = {
  id: string;
  content: string;
  image_url?: string | null;
  video_url?: string | null;
  created_at: string;
  author_id: string;
  author: { username: string; avatar_url: string | null } | null;
  race_event: { slug: string; name: string; city: string } | null;
  game?: string | null;
};

export default function PostCard({
  post,
  currentUserId,
  officialLabel = null,
}: {
  post: Post;
  currentUserId: string;
  officialLabel?: string | null;
}) {
  const supabase = createClient();
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initials = (post.author?.username ?? "?").slice(0, 2).toUpperCase();
  const isMine = post.author_id === currentUserId;

  async function handleDelete() {
    if (!window.confirm("Delete this post? This can't be undone.")) return;
    setDeleting(true);
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (!error) {
      setRemoved(true);
      router.refresh();
    } else {
      setDeleting(false);
    }
  }

  async function handleBlock() {
    const name = post.author?.username ?? "this user";
    const ok = window.confirm(
      `Block ${name}? You won't see their posts, comments, tips or chat messages anymore, and they won't be able to message you. They won't be notified. You can unblock them later from your profile.`
    );
    if (!ok) return;
    setError(null);
    const { error: rpcError } = await supabase.rpc("block_user", {
      other_id: post.author_id,
    });
    if (rpcError) {
      setError("Couldn't block this user. Please try again.");
      return;
    }
    setRemoved(true);
    router.refresh();
  }

  if (removed) return null;

  return (
    <article className="rounded-sm border border-asphalt-700 bg-asphalt-900 p-4">
      <div className="flex items-center gap-3">
        <Link
          href={post.author ? `/users/${post.author_id}` : "#"}
          aria-label={post.author ? `View ${post.author.username}'s profile` : undefined}
          className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-asphalt-700"
        >
          {post.author?.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={post.author.avatar_url}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-mono text-xs text-paper/80">
              {initials}
            </div>
          )}
        </Link>
        <div className="flex-1">
          {post.author ? (
            <Link
              href={`/users/${post.author_id}`}
              className="text-sm font-medium text-paper hover:text-flag-amber hover:underline"
            >
              {post.author.username}
            </Link>
          ) : (
            <p className="text-sm font-medium text-paper">Deleted user</p>
          )}
          {officialLabel && (
            <span className="ml-1.5 rounded-sm bg-flag-amber/15 px-1.5 py-0.5 align-middle font-mono text-[10px] uppercase tracking-wider text-flag-amber">
              ✓ {officialLabel}
            </span>
          )}
          <p className="text-xs text-paper/50">
            {new Date(post.created_at).toLocaleString()}
          </p>
        </div>
        {gameByKey(post.game) && (
          <Link
            href={gameByKey(post.game)!.href}
            className="inline-flex items-center gap-1.5 rounded-sm border border-asphalt-600 py-0.5 pl-0.5 pr-2 font-mono text-[11px] text-flag-amber hover:border-flag-amber"
          >
            <GameIcon game={gameByKey(post.game)!.key} size={20} />
            {gameByKey(post.game)!.name}
          </Link>
        )}
        {post.race_event && (
          <Link
            href={`/races/${post.race_event.slug}`}
            className="rounded-sm border border-asphalt-600 px-2 py-1 font-mono text-[11px] text-flag-amber hover:border-flag-amber"
          >
            {post.race_event.city}
          </Link>
        )}
        {isMine ? (
          <button
            onClick={handleDelete}
            disabled={deleting}
            title="Delete post"
            className="rounded-sm p-1.5 text-paper/30 hover:bg-asphalt-800 hover:text-flag-red disabled:opacity-50"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z" />
            </svg>
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <ReportButton
              contentType="post"
              contentId={post.id}
              reportedUserId={post.author_id}
              reportedUsername={post.author?.username}
              snapshot={post.content}
              className="text-xs text-paper/40 hover:text-flag-amber"
            />
            <button
              type="button"
              onClick={handleBlock}
              className="text-xs text-paper/40 hover:text-flag-red"
            >
              Block
            </button>
          </div>
        )}
      </div>

      {post.content && (
        <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-paper/90">
          {post.content}
        </p>
      )}

      {post.video_url ? (
        <video
          src={post.video_url}
          controls
          playsInline
          preload="metadata"
          className="mt-3 max-h-[32rem] w-full rounded-sm bg-black"
        />
      ) : post.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.image_url}
          alt=""
          loading="lazy"
          className="mt-3 max-h-[32rem] w-full rounded-sm bg-black object-contain"
        />
      ) : null}

      {error && <p className="mt-2 text-sm text-flag-red">{error}</p>}

      <div className="mt-3 flex items-start gap-4 border-t border-asphalt-800 pt-2">
        <LikeButton postId={post.id} userId={currentUserId} />
        <div className="flex-1">
          <CommentSection postId={post.id} userId={currentUserId} />
        </div>
      </div>
    </article>
  );
}
