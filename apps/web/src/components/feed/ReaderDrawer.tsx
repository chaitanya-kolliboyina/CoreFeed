"use client";

import { useEffect, useState } from "react";
import {
  Bookmark,
  Check,
  ExternalLink,
  Heart,
  MessageSquare,
  Repeat2,
  Send,
  X,
} from "lucide-react";
import {
  CommentItem,
  PostItem,
  formatRelativeTime,
  getReadMinutes,
} from "./types";

interface ReaderDrawerProps {
  post: PostItem | null;
  focusComments?: boolean;
  onClose: () => void;
  onLike: (postId: string) => void;
  onRepost: (postId: string) => void;
  onSave: (postId: string, label?: string) => void;
  onCommentAdded: (postId: string) => void;
}

export default function ReaderDrawer({
  post,
  focusComments = false,
  onClose,
  onLike,
  onRepost,
  onSave,
  onCommentAdded,
}: ReaderDrawerProps) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentBody, setCommentBody] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    if (!post) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [post, onClose]);

  useEffect(() => {
    if (!post) return;
    let cancelled = false;

    async function loadComments() {
      setCommentsLoading(true);
      try {
        const res = await fetch(`/api/posts/${post!.id}/comments`);
        if (res.ok && !cancelled) {
          const data = await res.json();
          setComments(data);
        }
      } catch (err) {
        console.error("Failed to fetch comments:", err);
      } finally {
        if (!cancelled) setCommentsLoading(false);
      }
    }

    loadComments();
    return () => {
      cancelled = true;
    };
  }, [post]);

  useEffect(() => {
    if (focusComments && post) {
      const el = document.getElementById("reader-comments-section");
      el?.scrollIntoView({ behavior: "smooth" });
    }
  }, [focusComments, post]);

  if (!post) return null;

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim() || submittingComment) return;

    setSubmittingComment(true);
    try {
      const res = await fetch(`/api/posts/${post.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: commentBody.trim() }),
      });
      if (res.ok) {
        const created = await res.json();
        setComments((prev) => [...prev, created]);
        setCommentBody("");
        onCommentAdded(post.id);
      }
    } catch (err) {
      console.error("Failed to post comment:", err);
    } finally {
      setSubmittingComment(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl h-full bg-[#12161F] border-l border-[#1E2430] flex flex-col shadow-2xl"
      >
        {/* Sticky Drawer Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1E2430] bg-[#12161F]/95 backdrop-blur">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xs font-semibold text-indigo-300 truncate">
              {post.source.name}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-xs text-slate-400 flex-shrink-0">
              {formatRelativeTime(post.publishedAt)}
            </span>
            {post.isRead && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full flex-shrink-0">
                <Check className="w-3 h-3" /> +10 XP
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <a
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
            >
              Read original
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close reader"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Article Header */}
          <div className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-white leading-snug">
              {post.title}
            </h2>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              {post.author && <span>By {post.author}</span>}
              {post.author && <span className="text-slate-600">·</span>}
              <span>{getReadMinutes(post.wordCount)}</span>
              {post.tags.map((tag) => (
                <span
                  key={tag.id}
                  className="text-[10px] font-medium text-slate-300 bg-[#0B0E14] border border-[#1E2430] px-2 py-0.5 rounded-md"
                >
                  #{tag.label}
                </span>
              ))}
            </div>
          </div>

          {/* Cover Image */}
          {post.imageUrl && (
            <div className="rounded-xl overflow-hidden border border-[#1E2430] bg-[#0B0E14] max-h-72">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.imageUrl}
                alt=""
                className="w-full h-full object-cover max-h-72"
              />
            </div>
          )}

          {/* Action Bar */}
          <div className="flex items-center gap-2 py-2.5 border-y border-[#1E2430]">
            <button
              type="button"
              onClick={() => onLike(post.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                post.isLiked
                  ? "bg-rose-500/10 border-rose-500/30 text-rose-400"
                  : "border-[#1E2430] text-slate-300 hover:bg-white/5"
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${post.isLiked ? "fill-current" : ""}`} />
              {post.likesCount}
            </button>

            <button
              type="button"
              onClick={() => onRepost(post.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                post.isReposted
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                  : "border-[#1E2430] text-slate-300 hover:bg-white/5"
              }`}
            >
              <Repeat2 className="w-3.5 h-3.5" />
              {post.repostsCount}
            </button>

            <button
              type="button"
              onClick={() => onSave(post.id, post.bookmarkLabel || "Reading List")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                post.isSaved
                  ? "bg-sky-500/10 border-sky-500/30 text-sky-400"
                  : "border-[#1E2430] text-slate-300 hover:bg-white/5"
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${post.isSaved ? "fill-current" : ""}`} />
              {post.isSaved ? post.bookmarkLabel || "Saved" : "Bookmark"}
            </button>
          </div>

          {/* Article Body Preview */}
          {post.contentHtml ? (
            <div
              className="reader-prose text-sm"
              dangerouslySetInnerHTML={{ __html: post.contentHtml }}
            />
          ) : (
            <div className="bg-[#0B0E14] border border-[#1E2430] rounded-xl p-5 space-y-4">
              <p className="text-sm text-slate-300 leading-relaxed">
                {post.excerpt || "This publication provides a summary link in its RSS feed."}
              </p>
              <a
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-400 hover:text-indigo-300"
              >
                Continue reading on {post.source.name}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Discussion Section */}
          <div id="reader-comments-section" className="pt-6 border-t border-[#1E2430] space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <MessageSquare className="w-4 h-4 text-indigo-400" />
              Discussion ({post.commentsCount})
            </div>

            <form onSubmit={handleSubmitComment} className="flex gap-2">
              <input
                type="text"
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Share a takeaway or question..."
                className="flex-1 bg-[#0B0E14] border border-[#1E2430] rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={submittingComment || !commentBody.trim()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                Post
              </button>
            </form>

            {commentsLoading ? (
              <div className="flex justify-center py-4">
                <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : comments.length === 0 ? (
              <p className="text-xs text-slate-500">
                No comments yet. Start the discussion above.
              </p>
            ) : (
              <div className="space-y-2.5">
                {comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="bg-[#0B0E14] border border-[#1E2430] p-3 rounded-xl flex gap-3"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        comment.user.image ||
                        `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(
                          comment.user.name || "Dev"
                        )}`
                      }
                      alt=""
                      className="w-7 h-7 rounded-full border border-[#1E2430] flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-slate-200">
                          {comment.user.name || "Developer"}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {formatRelativeTime(comment.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1 whitespace-pre-wrap leading-relaxed">
                        {comment.body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
