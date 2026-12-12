"use client";

import { useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Brain,
  Check,
  ExternalLink,
  GitBranch,
  Heart,
  HelpCircle,
  Highlighter,
  MessageSquare,
  Repeat2,
  Send,
  Sparkles,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";
import {
  HighlightItem,
  InsightThreadItem,
  PostItem,
  UserStats,
  formatRelativeTime,
  getReadMinutes,
} from "./types";

interface ReaderDrawerProps {
  post: PostItem | null;
  focusComments?: boolean;
  prefetchedContent?: Record<string, string | null>;
  onClose: () => void;
  onSelectRelatedPost: (post: PostItem) => void;
  onLike: (postId: string) => void;
  onRepost: (postId: string) => void;
  onSave: (postId: string, label?: string) => void;
  onThreadCreated: (postId: string, updatedUser?: Partial<UserStats>, xpGained?: number) => void;
}

const THREAD_KINDS = [
  { id: "analysis", label: "Analysis (+25 XP)" },
  { id: "application", label: "Apply It (+25 XP)" },
  { id: "question", label: "Ask Question (+15 XP)" },
  { id: "debate", label: "Debate (+25 XP)" },
] as const;

export default function ReaderDrawer({
  post,
  focusComments = false,
  prefetchedContent,
  onClose,
  onSelectRelatedPost,
  onLike,
  onRepost,
  onSave,
  onThreadCreated,
}: ReaderDrawerProps) {
  const [threads, setThreads] = useState<InsightThreadItem[]>([]);
  const [threadsLoading, setThreadsLoading] = useState(false);
  const [threadKind, setThreadKind] = useState<string>("analysis");
  const [threadBody, setThreadBody] = useState("");
  const [submittingThread, setSubmittingThread] = useState(false);
  const [threadError, setThreadError] = useState<string | null>(null);
  const [xpToast, setXpToast] = useState<string | null>(null);

  // Reply composer per thread
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);

  // On-demand article contentHtml state (only fetched for open-access / release-note sources)
  const [loadedHtml, setLoadedHtml] = useState<string | null | undefined>(undefined);
  const [contentLoading, setContentLoading] = useState(false);

  // In-Reader Highlights & Quotes state
  const [highlights, setHighlights] = useState<HighlightItem[]>([]);
  const [showHighlightBox, setShowHighlightBox] = useState(false);
  const [highlightQuote, setHighlightQuote] = useState("");
  const [highlightNote, setHighlightNote] = useState("");
  const [savingHighlight, setSavingHighlight] = useState(false);

  // Temporal lineage & attention-based related articles (Newer Updates, Predecessors, Bridges)
  const [newerUpdates, setNewerUpdates] = useState<PostItem[]>([]);
  const [predecessors, setPredecessors] = useState<PostItem[]>([]);
  const [bridges, setBridges] = useState<PostItem[]>([]);
  const [relatedLoading, setRelatedLoading] = useState(false);
  const [readingTrail, setReadingTrail] = useState<PostItem[]>([]);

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

    const isOpenSource = post.source.contentPolicy === "open";
    const cachedHtml = !isOpenSource
      ? null
      : post.contentHtml !== undefined
      ? post.contentHtml
      : prefetchedContent && post.id in prefetchedContent
      ? prefetchedContent[post.id]
      : undefined;

    setLoadedHtml(cachedHtml);
    setContentLoading(isOpenSource && cachedHtml === undefined);

    async function loadDrawerData() {
      setThreadsLoading(true);
      setRelatedLoading(true);
      try {
        const requests: Promise<Response>[] = [
          fetch(`/api/threads?postId=${post!.id}`),
          fetch(`/api/posts/${post!.id}/related`),
          fetch(`/api/highlights?postId=${post!.id}`),
        ];
        if (isOpenSource && cachedHtml === undefined) {
          requests.push(fetch(`/api/posts/${post!.id}`));
        }

        const [threadsRes, relatedRes, highlightsRes, contentRes] = await Promise.all(requests);
        if (threadsRes?.ok && !cancelled) {
          setThreads(await threadsRes.json());
        }
        if (relatedRes?.ok && !cancelled) {
          const rel = await relatedRes.json();
          setNewerUpdates(rel.newerUpdates || []);
          setPredecessors(rel.predecessors || []);
          setBridges(rel.bridges || []);
        }
        if (highlightsRes?.ok && !cancelled) {
          setHighlights(await highlightsRes.json());
        }
        if (contentRes?.ok && !cancelled) {
          const detail = await contentRes.json();
          setLoadedHtml(detail.contentPolicy === "open" ? detail.contentHtml ?? null : null);
        }
      } catch (err) {
        console.error("Failed to load reader drawer data:", err);
      } finally {
        if (!cancelled) {
          setThreadsLoading(false);
          setRelatedLoading(false);
          setContentLoading(false);
        }
      }
    }

    loadDrawerData();
    return () => {
      cancelled = true;
    };
  }, [post, prefetchedContent]);

  useEffect(() => {
    if (focusComments && post) {
      const el = document.getElementById("reader-threads-section");
      el?.scrollIntoView({ behavior: "smooth" });
    }
  }, [focusComments, post]);

  if (!post) return null;

  const handleJumpToRelated = (target: PostItem) => {
    if (post) {
      setReadingTrail((prev) => [...prev.slice(-6), post]);
    }
    onSelectRelatedPost(target);
  };

  const handleGoBackInTrail = () => {
    if (readingTrail.length === 0) return;
    const prevPost = readingTrail[readingTrail.length - 1];
    setReadingTrail((prev) => prev.slice(0, -1));
    onSelectRelatedPost(prevPost);
  };

  const handleCloseDrawer = () => {
    setReadingTrail([]);
    onClose();
  };

  const showXp = (msg: string) => {
    setXpToast(msg);
    setTimeout(() => setXpToast(null), 3500);
  };

  const handlePublishThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!threadBody.trim() || submittingThread) return;
    setSubmittingThread(true);
    setThreadError(null);

    try {
      const res = await fetch("/api/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          postId: post.id,
          kind: threadKind,
          body: threadBody.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.thread) {
        setThreads((prev) => [data.thread, ...prev]);
        setThreadBody("");
        onThreadCreated(post.id, data.user, data.xpAwarded);
        showXp(`+${data.xpAwarded} Mastery XP earned for active synthesis!`);
      } else {
        setThreadError(data.error || "Could not publish insight thread.");
      }
    } catch {
      setThreadError("Network error publishing thread.");
    } finally {
      setSubmittingThread(false);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent, threadId: string) => {
    e.preventDefault();
    if (!replyText.trim() || submittingReply) return;
    setSubmittingReply(true);
    try {
      const res = await fetch(`/api/threads/${threadId}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: replyText.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.reply) {
        setThreads((prev) =>
          prev.map((t) =>
            t.id === threadId ? { ...t, replies: [...t.replies, data.reply] } : t
          )
        );
        setReplyText("");
        setReplyOpenId(null);
        onThreadCreated(post.id, data.user, data.xpAwarded);
        showXp(`+${data.xpAwarded} Mastery XP for contributing an answer!`);
      }
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleUpvoteThread = async (threadId: string) => {
    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== threadId) return t;
        const next = !t.isUpvoted;
        return {
          ...t,
          isUpvoted: next,
          upvotesCount: Math.max(0, t.upvotesCount + (next ? 1 : -1)),
        };
      })
    );
    await fetch(`/api/threads/${threadId}/upvote`, { method: "POST" });
  };

  const handleCaptureSelection = () => {
    const selected = window.getSelection()?.toString().trim() || "";
    if (selected.length >= 12) {
      setHighlightQuote(selected.slice(0, 1000));
      setShowHighlightBox(true);
    }
  };

  const handleSaveHighlight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (highlightQuote.trim().length < 10 || savingHighlight) return;
    setSavingHighlight(true);
    try {
      const res = await fetch("/api/highlights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          postId: post.id,
          quote: highlightQuote.trim(),
          note: highlightNote.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.highlight) {
        setHighlights((prev) => [data.highlight, ...prev]);
        setHighlightQuote("");
        setHighlightNote("");
        setShowHighlightBox(false);
        onThreadCreated(post.id, data.user, data.xpAwarded);
        showXp(`Saved highlight to Notebook (+${data.xpAwarded} XP)`);
      }
    } finally {
      setSavingHighlight(false);
    }
  };

  const handleDeleteHighlight = async (id: string) => {
    setHighlights((prev) => prev.filter((h) => h.id !== id));
    await fetch(`/api/highlights/${id}`, { method: "DELETE" }).catch(() => {});
  };

  const isOpenAccess = post.source.contentPolicy === "open";
  const isGitHubRelease = isOpenAccess && post.url.includes("github.com/");
  const reflectionQuestion =
    post.reflectionPrompt ||
    `What core trade-off or breakthrough in "${post.title}" changes how you'd approach a real-world system or problem?`;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      onClick={handleCloseDrawer}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl h-full bg-[#080B12] border-l border-white/10 flex flex-col shadow-2xl"
      >
        {/* Sticky Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#080B12]/90 backdrop-blur-xl">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono-meta text-xs font-semibold text-sky-400 truncate">
              {post.source.name}
            </span>
            <span className="text-slate-600">·</span>
            <span className="font-mono-meta text-xs text-slate-400 flex-shrink-0">
              {formatRelativeTime(post.publishedAt)}
            </span>
            {isOpenAccess ? (
              <span className="hidden sm:inline-flex items-center text-[10px] font-medium text-teal-300 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded-full flex-shrink-0">
                {isGitHubRelease ? "Release Notes" : "Open Access"}
              </span>
            ) : (
              <span className="hidden sm:inline-flex items-center text-[10px] font-medium text-slate-300 bg-white/5 border border-white/10 px-2 py-0.5 rounded-full flex-shrink-0">
                Publisher Brief
              </span>
            )}
            {post.isRead && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full flex-shrink-0">
                <Check className="w-3 h-3" /> Read (+5 XP)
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
              onClick={handleCloseDrawer}
              aria-label="Close reader"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {readingTrail.length > 0 && (
            <button
              type="button"
              onClick={handleGoBackInTrail}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-400 hover:text-teal-300 bg-teal-500/10 border border-teal-500/20 px-3 py-1.5 rounded-lg transition-colors max-w-full"
            >
              <ArrowLeft className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">
                Back to: {readingTrail[readingTrail.length - 1].title}
              </span>
            </button>
          )}

          {xpToast && (
            <div className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              {xpToast}
            </div>
          )}

          {/* Header & Cross-Domain Badges */}
          <div className="space-y-3">
            <h2 className="font-display-tight text-2xl sm:text-[27px] font-bold text-white leading-snug">
              {post.title}
            </h2>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              {post.author && <span>By {post.author}</span>}
              {post.author && <span className="text-slate-600">·</span>}
              <span>{getReadMinutes(post.wordCount)}</span>
              {post.domains && post.domains.length >= 2 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-md">
                  <GitBranch className="w-3 h-3" />
                  {post.domains.slice(0, 3).join(" × ")}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {post.tags.slice(0, 5).map((tag) => (
                <span
                  key={tag.id}
                  className="text-[10px] font-medium text-slate-300 bg-[#0B0E14] border border-[#1E2430] px-2 py-0.5 rounded-md"
                >
                  #{tag.label}
                </span>
              ))}
            </div>
          </div>

          {post.imageUrl && (
            <div className="rounded-xl overflow-hidden border border-[#1E2430] bg-[#0B0E14] max-h-64">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={post.imageUrl} alt="" className="w-full h-full object-cover max-h-64" />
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

            <button
              type="button"
              onClick={() => setShowHighlightBox((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                showHighlightBox
                  ? "bg-amber-500/15 border-amber-500/30 text-amber-300"
                  : "border-[#1E2430] text-slate-300 hover:bg-white/5"
              }`}
            >
              <Highlighter className="w-3.5 h-3.5" />
              {isOpenAccess ? "Highlight / Note" : "Add Takeaway"}
            </button>
          </div>

          {/* Highlight / Quote / Takeaway Saver Box (auto-opens on text selection for open sources) */}
          {showHighlightBox && (
            <form
              onSubmit={handleSaveHighlight}
              className="bg-amber-500/[0.06] border border-amber-500/25 rounded-xl p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                  <Highlighter className="w-3.5 h-3.5" />
                  Save Quote or Takeaway to Notebook (+10–15 XP)
                </span>
                <button
                  type="button"
                  onClick={() => setShowHighlightBox(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                value={highlightQuote}
                onChange={(e) => setHighlightQuote(e.target.value)}
                placeholder={
                  isOpenAccess
                    ? "Select any text below or paste a key passage..."
                    : "Paste a key quote from the article or write your engineering takeaway..."
                }
                className="w-full bg-[#0B0E14] border border-[#1E2430] rounded-lg p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 resize-none"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={highlightNote}
                  onChange={(e) => setHighlightNote(e.target.value)}
                  placeholder="Optional personal note or takeaway..."
                  className="flex-1 bg-[#0B0E14] border border-[#1E2430] rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={savingHighlight || highlightQuote.trim().length < 10}
                  className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-bold transition-colors"
                >
                  {savingHighlight ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          )}

          {/* Saved Highlights on This Article */}
          {highlights.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300/90">
                Your Highlights ({highlights.length})
              </p>
              {highlights.map((h) => (
                <div
                  key={h.id}
                  className="bg-[#0B0E14] border-l-2 border-amber-400 rounded-r-xl p-3 flex items-start justify-between gap-2"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs text-slate-200 italic leading-relaxed">
                      &ldquo;{h.quote}&rdquo;
                    </p>
                    {h.note && <p className="text-[11px] text-amber-300/90">Note: {h.note}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteHighlight(h.id)}
                    aria-label="Delete highlight"
                    className="text-slate-500 hover:text-rose-400 p-1 flex-shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* License-Aware Article Body: In-App for Open Access / Releases, Intelligence Brief + Outbound CTA for Publisher Blogs */}
          <div onMouseUp={isOpenAccess ? handleCaptureSelection : undefined}>
            {contentLoading ? (
              <div className="space-y-3 py-2 animate-pulse">
                <div className="h-3.5 w-full bg-[#181D29] rounded" />
                <div className="h-3.5 w-11/12 bg-[#181D29] rounded" />
                <div className="h-3.5 w-4/5 bg-[#181D29] rounded" />
              </div>
            ) : isOpenAccess && loadedHtml ? (
              <div className="space-y-4">
                <div
                  className="reader-prose text-sm"
                  dangerouslySetInnerHTML={{ __html: loadedHtml }}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#1E2430] text-[11px] text-slate-400">
                  <span>
                    {isGitHubRelease
                      ? `Open-source release changelog from ${post.source.name}.`
                      : `Open-access abstract / release from ${post.source.name}.`}
                  </span>
                  <a
                    href={post.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-teal-400 hover:text-teal-300"
                  >
                    {isGitHubRelease ? "View release on GitHub" : "Open full paper / source"}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="bg-[#0B0E14] border border-[#1E2430] rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className="font-semibold uppercase tracking-wider text-teal-400">
                    Article Intelligence Brief
                  </span>
                  <span>
                    {post.source.name} · {getReadMinutes(post.wordCount)}
                  </span>
                </div>

                <blockquote className="text-sm text-slate-200 leading-relaxed border-l-2 border-indigo-500/70 pl-3.5">
                  {post.excerpt ||
                    `Read the full technical article directly on ${post.source.name}.`}
                </blockquote>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <a
                    href={post.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
                  >
                    Read Full Article on {post.source.name}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setShowHighlightBox(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#262E3F] hover:border-amber-400/50 text-slate-200 hover:text-amber-300 text-xs font-medium transition-colors"
                  >
                    <Highlighter className="w-3.5 h-3.5" />
                    Log a Takeaway
                  </button>
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Opens the original publisher in a new tab so authors get full credit and traffic.
                  Keep this drawer open to record takeaways, explore the Article Timeline, or join an
                  Insight Thread.
                </p>
              </div>
            )}
          </div>

          {/* Active Learning: Think, Analyze & Post Insight Thread */}
          <section
            id="reader-threads-section"
            className="bg-[#0B0E14] border border-indigo-500/25 rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Brain className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-indigo-300 uppercase tracking-wider">
                  Think &amp; Synthesize (Active Learning)
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">{reflectionQuestion}</p>
              </div>
            </div>

            <form onSubmit={handlePublishThread} className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {THREAD_KINDS.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => setThreadKind(k.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                      threadKind === k.id
                        ? "bg-indigo-600 border-indigo-500 text-white"
                        : "bg-[#12161F] border-[#1E2430] text-slate-400 hover:text-white"
                    }`}
                  >
                    {k.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={threadBody}
                onChange={(e) => setThreadBody(e.target.value)}
                placeholder={
                  threadKind === "question"
                    ? "Ask a specific technical question based on this article (min 20 chars)..."
                    : "Share your analysis, trade-off breakdown, or how you'd apply this (min 40 chars)..."
                }
                className="w-full bg-[#12161F] border border-[#1E2430] rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 resize-none"
              />

              {threadError && <p className="text-xs text-rose-400">{threadError}</p>}

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500">
                  {threadBody.trim().length} chars · Credits Domain Mastery XP
                </span>
                <button
                  type="submit"
                  disabled={submittingThread || !threadBody.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submittingThread ? "Publishing..." : "Post Thread"}
                </button>
              </div>
            </form>

            {/* Existing Insight Threads on this Article */}
            <div className="pt-3 border-t border-[#1E2430] space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                Insight Threads ({threads.length})
              </div>

              {threadsLoading ? (
                <div className="flex justify-center py-3">
                  <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : threads.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No synthesis threads yet. Post the first analysis or question above.
                </p>
              ) : (
                <div className="space-y-3">
                  {threads.map((thread) => (
                    <div
                      key={thread.id}
                      className="bg-[#12161F] border border-[#1E2430] rounded-xl p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-200">
                            {thread.user.name || "Engineer"}
                          </span>
                          <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300">
                            {thread.kind}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {formatRelativeTime(thread.createdAt)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleUpvoteThread(thread.id)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-medium transition-colors ${
                            thread.isUpvoted
                              ? "text-indigo-300 bg-indigo-500/15"
                              : "text-slate-400 hover:text-white hover:bg-white/5"
                          }`}
                        >
                          <ThumbsUp className="w-3 h-3" />
                          {thread.upvotesCount}
                        </button>
                      </div>

                      <p className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">
                        {thread.body}
                      </p>

                      {/* Replies */}
                      {thread.replies.length > 0 && (
                        <div className="pl-3 border-l-2 border-[#1E2430] space-y-2 pt-1">
                          {thread.replies.map((rep) => (
                            <div key={rep.id} className="text-xs space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-slate-200">
                                  {rep.user.name || "Engineer"}
                                </span>
                                <span className="text-[10px] text-slate-500">
                                  {formatRelativeTime(rep.createdAt)}
                                </span>
                              </div>
                              <p className="text-slate-400 leading-relaxed">{rep.body}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="pt-1">
                        {replyOpenId === thread.id ? (
                          <form
                            onSubmit={(e) => handleReplySubmit(e, thread.id)}
                            className="flex gap-2"
                          >
                            <input
                              type="text"
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder={
                                thread.kind === "question"
                                  ? "Answer this question (+25 XP)..."
                                  : "Add your perspective (+15 XP)..."
                              }
                              className="flex-1 bg-[#0B0E14] border border-[#1E2430] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                            />
                            <button
                              type="submit"
                              disabled={submittingReply || replyText.trim().length < 15}
                              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold"
                            >
                              Reply
                            </button>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setReplyOpenId(thread.id);
                              setReplyText("");
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-400 hover:text-indigo-300"
                          >
                            <HelpCircle className="w-3 h-3" />
                            {thread.kind === "question" ? "Answer question (+25 XP)" : "Reply (+15 XP)"}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Temporal Article Lineage: Newer Updates ↑, Predecessors ↓, Cross-Domain Bridges ⇄ */}
          <section className="space-y-4 pt-3 border-t border-[#1E2430]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                <GitBranch className="w-3.5 h-3.5 text-teal-400" />
                Article Timeline &amp; Connected Reading
              </div>
              <span className="text-[10px] text-slate-500 hidden sm:inline">
                Forward for updates · Back for foundations
              </span>
            </div>

            {relatedLoading ? (
              <div className="flex justify-center py-4">
                <div className="w-4 h-4 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : newerUpdates.length === 0 && predecessors.length === 0 && bridges.length === 0 ? (
              <p className="text-xs text-slate-500">
                No linked updates or predecessors found yet — sync more feeds to expand this topic timeline.
              </p>
            ) : (
              <div className="space-y-5">
                {newerUpdates.length > 0 && (
                  <div className="space-y-2">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-teal-300">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      Newer Updates &amp; Follow-Ups (What Happened Next)
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {newerUpdates.map((rel) => (
                        <button
                          key={rel.id}
                          type="button"
                          onClick={() => handleJumpToRelated(rel)}
                          className="text-left bg-[#0B0E14] border border-teal-500/25 hover:border-teal-400/60 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors group"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center flex-wrap gap-2 text-[11px] text-slate-400">
                              <span className="text-[10px] font-semibold text-teal-300 bg-teal-500/15 px-1.5 py-0.5 rounded">
                                {rel.deltaDays && rel.deltaDays > 0
                                  ? `+${rel.deltaDays}d newer`
                                  : "Newer"}
                              </span>
                              <span>
                                {rel.source.name} · {formatRelativeTime(rel.publishedAt)}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-slate-200 group-hover:text-teal-300 line-clamp-2 mt-1">
                              {rel.title}
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-teal-400 flex-shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {predecessors.length > 0 && (
                  <div className="space-y-2">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                      <ArrowDownLeft className="w-3.5 h-3.5" />
                      Predecessors &amp; Foundational Context (Read Earlier Background)
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {predecessors.map((rel) => (
                        <button
                          key={rel.id}
                          type="button"
                          onClick={() => handleJumpToRelated(rel)}
                          className="text-left bg-[#0B0E14] border border-amber-500/20 hover:border-amber-400/55 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors group"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center flex-wrap gap-2 text-[11px] text-slate-400">
                              <span className="text-[10px] font-semibold text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded">
                                {rel.deltaDays && rel.deltaDays > 0
                                  ? `${rel.deltaDays}d earlier`
                                  : "Earlier"}
                              </span>
                              <span>
                                {rel.source.name} · {formatRelativeTime(rel.publishedAt)}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-slate-200 group-hover:text-amber-300 line-clamp-2 mt-1">
                              {rel.title}
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 flex-shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {bridges.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-emerald-300">
                      Cross-Domain Bridges (Adjacent Disciplines)
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {bridges.map((rel) => (
                        <button
                          key={rel.id}
                          type="button"
                          onClick={() => handleJumpToRelated(rel)}
                          className="text-left bg-[#0B0E14] border border-[#1E2430] hover:border-emerald-500/50 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors group"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-[10px]">
                              <span className="text-emerald-300 font-semibold">
                                → {rel.bridgeDomain}
                              </span>
                              <span className="text-slate-500">{rel.source.name}</span>
                            </div>
                            <p className="text-xs font-semibold text-slate-200 group-hover:text-emerald-300 line-clamp-1 mt-0.5">
                              {rel.title}
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 flex-shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          <p className="text-[10px] text-slate-500 border-t border-[#1E2430] pt-4 leading-relaxed">
            Publishers retain full copyright to their original work. CoreFeed displays attributed
            metadata and brief excerpts for copyrighted publications and renders full abstracts or
            changelogs only for open-access and public release feeds.
          </p>
        </div>
      </div>
    </div>
  );
}
