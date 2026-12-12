"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ExternalLink,
  GitBranch,
  Highlighter,
  X,
} from "lucide-react";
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
  deltaDays?: number | null;
  bridgeDomain?: string | null;
  source: {
    id?: string;
    name: string;
    siteUrl: string;
    region?: string;
    contentPolicy?: "open" | "excerpt_only" | string;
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
  const [currentPost, setCurrentPost] = useState<PublicPreviewPost | null>(post);
  const [trail, setTrail] = useState<PublicPreviewPost[]>([]);
  const [contentHtml, setContentHtml] = useState<string | null>(null);
  const [resolvedPolicy, setResolvedPolicy] = useState<string>("excerpt_only");
  const [loading, setLoading] = useState(false);
  const [newerUpdates, setNewerUpdates] = useState<PublicPreviewPost[]>([]);
  const [predecessors, setPredecessors] = useState<PublicPreviewPost[]>([]);
  const [bridges, setBridges] = useState<PublicPreviewPost[]>([]);
  const [relatedLoading, setRelatedLoading] = useState(false);

  useEffect(() => {
    setCurrentPost(post);
    setTrail([]);
  }, [post]);

  useEffect(() => {
    if (!currentPost) return;
    let active = true;
    const isKnownExcerptOnly = currentPost.source.contentPolicy === "excerpt_only";
    setContentHtml(null);
    setResolvedPolicy(currentPost.source.contentPolicy || "excerpt_only");
    setLoading(!isKnownExcerptOnly);
    setRelatedLoading(true);
    setNewerUpdates([]);
    setPredecessors([]);
    setBridges([]);

    const detailPromise = isKnownExcerptOnly
      ? Promise.resolve(null)
      : fetch(`/api/explore/${currentPost.id}`).then((r) => (r.ok ? r.json() : null));

    Promise.all([
      detailPromise,
      fetch(`/api/explore/${currentPost.id}/related`).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([detail, rel]) => {
        if (!active) return;
        if (detail) {
          const policy = detail.contentPolicy || detail.source?.contentPolicy || "excerpt_only";
          setResolvedPolicy(policy);
          setContentHtml(policy === "open" ? detail.contentHtml || null : null);
        }
        if (rel) {
          setNewerUpdates(rel.newerUpdates || []);
          setPredecessors(rel.predecessors || []);
          setBridges(rel.bridges || []);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) {
          setLoading(false);
          setRelatedLoading(false);
        }
      });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      active = false;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [currentPost, onClose]);

  if (!currentPost) return null;

  const isOpenAccess = resolvedPolicy === "open";
  const isGitHubRelease = isOpenAccess && currentPost.url.includes("github.com/");

  const jumpTo = (target: PublicPreviewPost) => {
    setTrail((prev) => [...prev.slice(-6), currentPost]);
    setCurrentPost(target);
  };

  const goBack = () => {
    if (trail.length === 0) return;
    const prev = trail[trail.length - 1];
    setTrail((t) => t.slice(0, -1));
    setCurrentPost(prev);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 dark:bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl h-full bg-[#F7F9FC] dark:bg-[#080B12] border-l border-slate-200 dark:border-white/10 flex flex-col shadow-2xl"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0C1018]/90 backdrop-blur-xl">
          <div className="flex items-center gap-2 min-w-0 font-mono-meta text-xs">
            <span className="font-semibold text-sky-700 dark:text-sky-400 truncate">
              {currentPost.source.name}
            </span>
            <span className="text-slate-400 dark:text-slate-600">·</span>
            <span className="text-slate-500 dark:text-slate-400">
              {formatRelativeTime(currentPost.publishedAt)}
            </span>
            <span className="text-slate-400 dark:text-slate-600">·</span>
            <span className="text-slate-500 dark:text-slate-400">
              {getReadMinutes(currentPost.wordCount)}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <a
              href={currentPost.url}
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
          {trail.length > 0 && (
            <button
              type="button"
              onClick={goBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-600/10 border border-teal-700/20 dark:border-teal-400/20 px-3 py-1.5 rounded-lg max-w-full"
            >
              <ArrowLeft className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">Back to: {trail[trail.length - 1].title}</span>
            </button>
          )}

          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {currentPost.domains.slice(0, 3).map((d) => (
                <span
                  key={d}
                  className="text-[11px] font-medium text-teal-800 dark:text-teal-300 bg-teal-600/10 border border-teal-700/20 dark:border-teal-400/20 px-2.5 py-0.5 rounded-full"
                >
                  {d}
                </span>
              ))}
            </div>

            <h2 className="font-display-tight text-2xl sm:text-[28px] font-bold text-slate-950 dark:text-white leading-snug">
              {currentPost.title}
            </h2>

            {currentPost.author && (
              <p className="text-xs text-stone-500 dark:text-slate-400">
                By{" "}
                <span className="font-medium text-stone-700 dark:text-slate-300">
                  {currentPost.author}
                </span>
              </p>
            )}
          </div>

          <div className="border-t border-stone-200 dark:border-[#242B38] pt-5">
            {loading ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-3.5 w-full bg-stone-200 dark:bg-[#1C222D] rounded" />
                <div className="h-3.5 w-11/12 bg-stone-200 dark:bg-[#1C222D] rounded" />
                <div className="h-3.5 w-4/5 bg-stone-200 dark:bg-[#1C222D] rounded" />
              </div>
            ) : isOpenAccess && contentHtml && contentHtml.trim().length > 80 ? (
              <div className="space-y-4">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-teal-800 dark:text-teal-300 bg-teal-600/10 border border-teal-700/20 dark:border-teal-400/20 px-2.5 py-0.5 rounded-full">
                  {isGitHubRelease ? "Open-Source Release Notes" : "Open-Access Abstract · In-App"}
                </div>
                <div
                  className="reader-prose text-[15px]"
                  dangerouslySetInnerHTML={{ __html: contentHtml }}
                />
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-stone-200 dark:border-[#242B38] text-xs text-stone-500 dark:text-slate-400">
                  <span>Source: {currentPost.source.name}</span>
                  <a
                    href={currentPost.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-teal-800 dark:text-teal-300 hover:underline"
                  >
                    {isGitHubRelease ? "View on GitHub" : "Open full paper / PDF"}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-stone-200 dark:border-[#242B38] bg-white dark:bg-[#151A22] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                    Article Intelligence Brief
                  </span>
                  <span className="text-stone-500 dark:text-slate-400">
                    {currentPost.source.name} · {getReadMinutes(currentPost.wordCount)}
                  </span>
                </div>

                {currentPost.excerpt && (
                  <blockquote className="text-[15px] text-stone-700 dark:text-slate-300 leading-relaxed border-l-2 border-teal-600/70 pl-4">
                    {currentPost.excerpt}
                  </blockquote>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="flex items-start gap-2.5">
                    <BookOpen className="w-4 h-4 text-teal-700 dark:text-teal-400 mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-stone-500 dark:text-slate-400 leading-relaxed">
                      Publishers retain full copyright. Read the full article directly on{" "}
                      <span className="font-medium text-stone-700 dark:text-slate-200">
                        {currentPost.source.name}
                      </span>
                      , and use CoreFeed for the Article Timeline below.
                    </p>
                  </div>
                  <a
                    href={currentPost.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold flex-shrink-0 transition-colors"
                  >
                    Read Full Article
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Temporal Article Lineage: Newer Updates ↑, Predecessors ↓, Cross-Domain Bridges ⇄ */}
          <section className="border-t border-stone-200 dark:border-[#242B38] pt-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
              <GitBranch className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              Article Timeline &amp; Connected Reading
            </div>

            {relatedLoading ? (
              <div className="h-14 rounded-xl bg-stone-100 dark:bg-[#151A22] animate-pulse" />
            ) : newerUpdates.length === 0 && predecessors.length === 0 && bridges.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-slate-500">
                Browse more editions to explore linked follow-ups and foundational articles.
              </p>
            ) : (
              <div className="space-y-4">
                {newerUpdates.length > 0 && (
                  <div className="space-y-2">
                    <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-800 dark:text-teal-300">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      Newer Updates &amp; Follow-Ups
                    </p>
                    {newerUpdates.map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => jumpTo(rel)}
                        className="w-full text-left bg-white dark:bg-[#151A22] border border-teal-700/20 dark:border-teal-400/25 hover:border-teal-600 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors group"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-[10px] text-stone-500 dark:text-slate-400">
                            <span className="font-semibold text-teal-800 dark:text-teal-300 bg-teal-600/10 px-1.5 py-0.5 rounded">
                              {rel.deltaDays && rel.deltaDays > 0 ? `+${rel.deltaDays}d newer` : "Newer"}
                            </span>
                            <span>{rel.source.name}</span>
                          </div>
                          <p className="text-xs font-semibold text-stone-900 dark:text-slate-100 group-hover:text-teal-800 dark:group-hover:text-teal-300 line-clamp-2 mt-1">
                            {rel.title}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-teal-600 flex-shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

                {predecessors.length > 0 && (
                  <div className="space-y-2">
                    <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                      <ArrowDownLeft className="w-3.5 h-3.5" />
                      Predecessors &amp; Foundational Context
                    </p>
                    {predecessors.map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => jumpTo(rel)}
                        className="w-full text-left bg-white dark:bg-[#151A22] border border-amber-700/20 dark:border-amber-400/25 hover:border-amber-600 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors group"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-[10px] text-stone-500 dark:text-slate-400">
                            <span className="font-semibold text-amber-800 dark:text-amber-300 bg-amber-600/10 px-1.5 py-0.5 rounded">
                              {rel.deltaDays && rel.deltaDays > 0 ? `${rel.deltaDays}d earlier` : "Earlier"}
                            </span>
                            <span>{rel.source.name}</span>
                          </div>
                          <p className="text-xs font-semibold text-stone-900 dark:text-slate-100 group-hover:text-amber-800 dark:group-hover:text-amber-300 line-clamp-2 mt-1">
                            {rel.title}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-amber-600 flex-shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

                {bridges.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                      Cross-Domain Bridges
                    </p>
                    {bridges.map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => jumpTo(rel)}
                        className="w-full text-left bg-white dark:bg-[#151A22] border border-stone-200 dark:border-[#242B38] hover:border-emerald-600 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors group"
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
                            → {rel.bridgeDomain} · <span className="text-stone-500 font-normal">{rel.source.name}</span>
                          </p>
                          <p className="text-xs font-semibold text-stone-900 dark:text-slate-100 group-hover:text-emerald-800 dark:group-hover:text-emerald-300 line-clamp-1 mt-0.5">
                            {rel.title}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-emerald-600 flex-shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Soft Conversion Footer */}
        <div className="px-6 py-3.5 border-t border-stone-200 dark:border-[#242B38] bg-white dark:bg-[#151A22] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-slate-400">
            <Highlighter className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
            <span>
              {isLoggedIn
                ? "Open in your workspace to highlight passages, save notes, and join threads."
                : "Sign in to highlight passages, add your own niche RSS journals, and personalize Core vs. Learning feeds."}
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
