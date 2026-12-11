"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, ExternalLink, Highlighter, X } from "lucide-react";
import { formatRelativeTime, getReadMinutes } from "@/components/feed/types";

export interface PublicPreviewPost {
  id: string;
  title: string;
  url: string;
  author?: string | null;
  excerpt: string | null;
  imageUrl?: string | null;
  publishedAt: string;
  wordCount: number | null;
  reflectionPrompt?: string | null;
  source: {
    id?: string;
    name: string;
    siteUrl: string;
    region?: string;
  };
  tags: {
    id: string;
    slug: string;
    label: string;
    domain?: string;
  }[];
  domains: string[];
}

interface GuestReaderDrawerProps {
  post: PublicPreviewPost | null;
  isLoggedIn?: boolean;
  onClose: () => void;
}

export default function GuestReaderDrawer({
  post,
  isLoggedIn = false,
  onClose,
}: GuestReaderDrawerProps) {
  const [contentHtml, setContentHtml] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!post) return;
    let active = true;
    setContentHtml(null);
    setLoading(true);

    fetch(`/api/explore/${post.id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setContentHtml(data.contentHtml || null);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      active = false;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [post, onClose]);

  if (!post) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 dark:bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl h-full bg-[#FAF9F6] dark:bg-[#11151C] border-l border-stone-200 dark:border-[#242B38] flex flex-col shadow-2xl"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-stone-200 dark:border-[#242B38] bg-white/90 dark:bg-[#151A22]/90">
          <div className="flex items-center gap-2 min-w-0 text-xs">
            <span className="font-semibold text-stone-900 dark:text-slate-100 truncate">
              {post.source.name}
            </span>
            <span className="text-stone-400 dark:text-slate-600">·</span>
            <span className="text-stone-500 dark:text-slate-400">
              {formatRelativeTime(post.publishedAt)}
            </span>
            <span className="text-stone-400 dark:text-slate-600">·</span>
            <span className="text-stone-500 dark:text-slate-400">
              {getReadMinutes(post.wordCount)}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <a
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-[#2A3242] bg-white dark:bg-[#1C222D] text-stone-700 dark:text-slate-200 hover:border-teal-600 text-xs font-medium transition-colors"
            >
              Original Source
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close reader"
              className="p-1.5 rounded-lg text-stone-500 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-white/5"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Article Body */}
        <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {post.domains.slice(0, 3).map((d) => (
                <span
                  key={d}
                  className="text-[11px] font-medium text-teal-800 dark:text-teal-300 bg-teal-600/10 border border-teal-700/20 dark:border-teal-400/20 px-2.5 py-0.5 rounded-full"
                >
                  {d}
                </span>
              ))}
            </div>

            <h2 className="font-serif text-2xl sm:text-[28px] font-bold text-stone-900 dark:text-slate-50 leading-snug">
              {post.title}
            </h2>

            {post.author && (
              <p className="text-xs text-stone-500 dark:text-slate-400">
                By <span className="font-medium text-stone-700 dark:text-slate-300">{post.author}</span>
              </p>
            )}
          </div>

          <div className="border-t border-stone-200 dark:border-[#242B38] pt-5">
            {loading ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-3.5 w-full bg-stone-200 dark:bg-[#1C222D] rounded" />
                <div className="h-3.5 w-11/12 bg-stone-200 dark:bg-[#1C222D] rounded" />
                <div className="h-3.5 w-4/5 bg-stone-200 dark:bg-[#1C222D] rounded" />
                <div className="h-3.5 w-full bg-stone-200 dark:bg-[#1C222D] rounded mt-4" />
                <div className="h-3.5 w-5/6 bg-stone-200 dark:bg-[#1C222D] rounded" />
              </div>
            ) : contentHtml && contentHtml.trim().length > 180 ? (
              <div
                className="reader-prose text-[15px]"
                dangerouslySetInnerHTML={{ __html: contentHtml }}
              />
            ) : (
              <div className="space-y-4">
                {post.excerpt && (
                  <p className="text-[15px] text-stone-700 dark:text-slate-300 leading-relaxed">
                    {post.excerpt}
                  </p>
                )}
                <div className="rounded-xl border border-stone-200 dark:border-[#242B38] bg-white dark:bg-[#151A22] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <BookOpen className="w-5 h-5 text-teal-700 dark:text-teal-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-stone-900 dark:text-slate-100">
                        Publisher provides summary only in RSS
                      </p>
                      <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                        Continue reading the complete paper or post directly on {post.source.name}.
                      </p>
                    </div>
                  </div>
                  <a
                    href={post.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold flex-shrink-0 transition-colors"
                  >
                    Read Full Article
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {post.reflectionPrompt && (
            <div className="rounded-xl border border-amber-700/20 dark:border-amber-500/25 bg-amber-500/5 p-4 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                Reflection Question
              </p>
              <p className="text-xs text-stone-700 dark:text-slate-300 leading-relaxed">
                {post.reflectionPrompt}
              </p>
            </div>
          )}
        </div>

        {/* Soft Conversion Footer (only when logged out) */}
        <div className="px-6 py-3.5 border-t border-stone-200 dark:border-[#242B38] bg-white dark:bg-[#151A22] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-slate-400">
            <Highlighter className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
            <span>
              {isLoggedIn
                ? "Open in your workspace to highlight passages, save notes, and join threads."
                : "Want to highlight passages, add your own niche RSS journals, and personalize Core vs. Learning feeds?"}
            </span>
          </div>
          <Link
            href={isLoggedIn ? "/feed" : "/login"}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-stone-900 dark:bg-teal-600 hover:bg-stone-800 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors"
          >
            {isLoggedIn ? "Open Workspace" : "Personalize Free"}
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
