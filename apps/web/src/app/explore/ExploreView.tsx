"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, ExternalLink, Globe2, Search, X } from "lucide-react";
import { CoreFeedWordmark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeProvider";
import GuestReaderDrawer, { PublicPreviewPost } from "@/components/GuestReaderDrawer";
import SpotlightCard from "@/components/motion/SpotlightCard";
import { FLAGSHIP_VERTICALS } from "@/lib/verticals";
import { formatRelativeTime, getReadMinutes } from "@/components/feed/types";

const REGIONS = ["All", "India", "China & Asia", "Europe", "US", "Global"];

interface ExploreViewProps {
  isLoggedIn: boolean;
  initialPosts: PublicPreviewPost[];
  initialNextCursor: number | null;
  initialVertical: string;
  initialQuery: string;
}

export default function ExploreView({
  isLoggedIn,
  initialPosts,
  initialNextCursor,
  initialVertical,
  initialQuery,
}: ExploreViewProps) {
  const [posts, setPosts] = useState<PublicPreviewPost[]>(initialPosts);
  const [cursor, setCursor] = useState<number | null>(initialNextCursor);
  const [vertical, setVertical] = useState<string>(initialVertical);
  const [region, setRegion] = useState<string>("All");
  const [searchInput, setSearchInput] = useState<string>(initialQuery);
  const [activeSearch, setActiveSearch] = useState<string>(initialQuery);
  const [loading, setLoading] = useState<boolean>(initialPosts.length === 0);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [activePost, setActivePost] = useState<PublicPreviewPost | null>(null);

  const isFirstHydration = useRef(initialPosts.length > 0 && !initialQuery);
  const abortRef = useRef<AbortController | null>(null);

  const fetchPosts = useCallback(
    async (opts: {
      verticalVal: string;
      regionVal: string;
      searchVal: string;
      cursorVal: number;
      append: boolean;
    }) => {
      if (opts.append) {
        setLoadingMore(true);
      } else {
        abortRef.current?.abort();
        abortRef.current = new AbortController();
        setLoading(true);
      }

      try {
        const params = new URLSearchParams({
          cursor: String(opts.cursorVal),
          limit: "18",
        });
        if (opts.verticalVal && opts.verticalVal !== "all") {
          params.set("vertical", opts.verticalVal);
        }
        if (opts.regionVal && opts.regionVal !== "All") {
          params.set("region", opts.regionVal);
        }
        if (opts.searchVal) {
          params.set("search", opts.searchVal);
        }

        const res = await fetch(`/api/explore?${params.toString()}`, {
          signal: opts.append ? undefined : abortRef.current?.signal,
        });
        if (res.ok) {
          const data = await res.json();
          setPosts((prev) => (opts.append ? [...prev, ...data.posts] : data.posts));
          setCursor(data.nextCursor);
        }
      } catch (err: unknown) {
        if ((err as Error)?.name !== "AbortError") {
          console.error("Failed to load explore feed:", err);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    []
  );

  useEffect(() => {
    if (
      isFirstHydration.current &&
      vertical === initialVertical &&
      region === "All" &&
      !activeSearch
    ) {
      isFirstHydration.current = false;
      return;
    }
    isFirstHydration.current = false;

    fetchPosts({
      verticalVal: vertical,
      regionVal: region,
      searchVal: activeSearch,
      cursorVal: 0,
      append: false,
    });
  }, [vertical, region, activeSearch, initialVertical, fetchPosts]);

  useEffect(() => {
    const t = setTimeout(() => setActiveSearch(searchInput.trim()), 280);
    return () => clearTimeout(t);
  }, [searchInput]);

  const currentVerticalMeta = FLAGSHIP_VERTICALS.find((v) => v.id === vertical);

  return (
    <div className="min-h-screen bg-[#F7F9FC] dark:bg-[#05070B] text-slate-900 dark:text-slate-100">
      {/* Sticky Obsidian Glass Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-white/[0.08] bg-[#F7F9FC]/85 dark:bg-[#05070B]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link href="/">
              <CoreFeedWordmark />
            </Link>
            <span className="hidden md:inline-flex items-center gap-1.5 font-mono-meta text-[11px] font-medium text-sky-700 dark:text-sky-300 bg-sky-500/10 border border-sky-500/20 px-2.5 py-0.5 rounded-full">
              Open Reading Room · No Sign-In Required
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setActiveSearch(searchInput.trim());
            }}
            className="flex-1 max-w-md"
          >
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search real papers & engineering posts..."
                className="w-full bg-white dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 rounded-full pl-9 pr-8 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-sky-500"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setActiveSearch("");
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-800 dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </form>

          <div className="flex items-center gap-2.5 flex-shrink-0">
            <ThemeToggle compact />
            <Link
              href={isLoggedIn ? "/feed" : "/login"}
              className="btn-magnetic inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold"
            >
              {isLoggedIn ? "My Feed" : "Personalize"}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Heading + Vertical Selector */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200/80 dark:border-white/[0.08] pb-6">
          <div className="max-w-2xl space-y-1.5">
            <p className="font-mono-meta text-[11px] font-semibold uppercase tracking-widest text-sky-700 dark:text-sky-400">
              Live Technical Index · 116 Verified Publications
            </p>
            <h1
              className="font-display-tight font-bold text-slate-950 dark:text-white leading-tight"
              style={{ fontSize: "clamp(1.85rem, 3.2vw, 2.6rem)" }}
            >
              {currentVerticalMeta ? currentVerticalMeta.label : "All Technical Editions"}
            </h1>
            <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed">
              {currentVerticalMeta
                ? currentVerticalMeta.tagline
                : "Click any article below to inspect its Intelligence Brief & Timeline immediately — no account needed."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative inline-flex items-center">
              <Globe2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 absolute left-3 pointer-events-none" />
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                aria-label="Filter by region"
                className="bg-white dark:bg-[#0C1018] border border-slate-200 dark:border-white/10 rounded-full pl-8 pr-6 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
              >
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r === "All" ? "All Regions" : r}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 5 Flagship Vertical Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setVertical("all")}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-all ${
              vertical === "all"
                ? "bg-slate-950 dark:bg-white border-slate-950 dark:border-white text-white dark:text-slate-950"
                : "bg-white/80 dark:bg-white/[0.04] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-sky-500/50"
            }`}
          >
            All Editions
          </button>
          {FLAGSHIP_VERTICALS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setVertical(v.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                vertical === v.id
                  ? "bg-slate-950 dark:bg-white border-slate-950 dark:border-white text-white dark:text-slate-950"
                  : "bg-white/80 dark:bg-white/[0.04] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-sky-500/50"
              }`}
            >
              {v.shortLabel}
            </button>
          ))}
        </div>

        {/* Feed Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="obsidian-glass rounded-2xl p-5 space-y-3 animate-pulse"
              >
                <div className="h-3 w-1/3 bg-slate-200 dark:bg-white/10 rounded" />
                <div className="h-5 w-5/6 bg-slate-200 dark:bg-white/10 rounded" />
                <div className="h-3 w-full bg-slate-200 dark:bg-white/10 rounded" />
                <div className="h-3 w-2/3 bg-slate-200 dark:bg-white/10 rounded" />
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="obsidian-glass rounded-2xl p-12 text-center space-y-2 max-w-lg mx-auto">
            <p className="font-display-tight text-lg font-bold text-slate-900 dark:text-slate-100">
              No matching technical articles
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Try a broader query or switch to All Editions.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {posts.map((post) => (
                <SpotlightCard
                  key={post.id}
                  onClick={() => setActivePost(post)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setActivePost(post);
                    }
                  }}
                  className="group cursor-pointer rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono-meta font-semibold text-sky-700 dark:text-sky-400 truncate">
                        {post.source.name}
                      </span>
                      <span className="font-mono-meta text-slate-500 dark:text-slate-400 flex-shrink-0">
                        {formatRelativeTime(post.publishedAt)} · {getReadMinutes(post.wordCount)}
                      </span>
                    </div>

                    <h2 className="font-display-tight text-[1.06rem] font-bold text-slate-950 dark:text-slate-50 group-hover:text-sky-600 dark:group-hover:text-sky-300 leading-snug line-clamp-3 transition-colors">
                      {post.title}
                    </h2>

                    {post.excerpt && (
                      <p className="text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                        {post.excerpt}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200/70 dark:border-white/[0.08]">
                    <div className="flex flex-wrap gap-1.5 min-w-0">
                      {post.tags.slice(0, 2).map((t) => (
                        <span
                          key={t.id}
                          className="font-mono-meta text-[10px] font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] px-2 py-0.5 rounded-md truncate max-w-[140px]"
                        >
                          {t.label}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 dark:text-sky-400">
                        <BookOpen className="w-3.5 h-3.5" /> Brief
                      </span>
                      <a
                        href={post.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        aria-label="Open original publication"
                        className="text-slate-400 hover:text-slate-900 dark:hover:text-white p-0.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </SpotlightCard>
              ))}
            </div>

            {cursor !== null && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() =>
                    fetchPosts({
                      verticalVal: vertical,
                      regionVal: region,
                      searchVal: activeSearch,
                      cursorVal: cursor,
                      append: true,
                    })
                  }
                  className="btn-magnetic px-6 py-2.5 rounded-full bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/15 hover:border-sky-500 text-slate-900 dark:text-slate-100 text-xs font-semibold disabled:opacity-50"
                >
                  {loadingMore ? "Loading..." : "Load more technical articles"}
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      <GuestReaderDrawer
        post={activePost}
        isLoggedIn={isLoggedIn}
        onClose={() => setActivePost(null)}
      />
    </div>
  );
}
