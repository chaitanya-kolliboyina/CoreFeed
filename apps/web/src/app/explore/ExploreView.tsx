"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, ExternalLink, Globe2, Search, X } from "lucide-react";
import { CoreFeedWordmark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeProvider";
import GuestReaderDrawer, { PublicPreviewPost } from "@/components/GuestReaderDrawer";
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
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0E1116] text-stone-900 dark:text-slate-100">
      {/* Sticky Editorial Header */}
      <header className="sticky top-0 z-40 border-b border-stone-200 dark:border-[#242B38] bg-[#FAF9F6]/95 dark:bg-[#0E1116]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link href="/">
              <CoreFeedWordmark />
            </Link>
            <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-medium text-teal-800 dark:text-teal-300 bg-teal-600/10 border border-teal-700/15 dark:border-teal-400/20 px-2.5 py-0.5 rounded-full">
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
              <Search className="w-4 h-4 text-stone-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search real papers & engineering posts..."
                className="w-full bg-white dark:bg-[#151A22] border border-stone-200 dark:border-[#242B38] rounded-xl pl-9 pr-8 py-1.5 text-xs sm:text-sm text-stone-900 dark:text-slate-100 placeholder-stone-400 dark:placeholder-slate-500 focus:outline-none focus:border-teal-600"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setActiveSearch("");
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-white"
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
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-stone-900 dark:bg-teal-600 hover:bg-stone-800 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors"
            >
              {isLoggedIn ? "My Feed" : "Personalize"}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Heading + Vertical Selector */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 dark:border-[#242B38] pb-6">
          <div className="max-w-2xl space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-widest text-teal-700 dark:text-teal-400">
              Live Technical Index · 100 Verified Publications
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-stone-900 dark:text-slate-50 tracking-tight">
              {currentVerticalMeta ? currentVerticalMeta.label : "All Technical Editions"}
            </h1>
            <p className="text-sm text-stone-600 dark:text-slate-400 leading-relaxed">
              {currentVerticalMeta
                ? currentVerticalMeta.tagline
                : "Click any article below to read it immediately — no account needed. Funding announcements and clickbait are automatically filtered behind technical work."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative inline-flex items-center">
              <Globe2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 absolute left-3 pointer-events-none" />
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                aria-label="Filter by region"
                className="bg-white dark:bg-[#151A22] border border-stone-200 dark:border-[#242B38] rounded-xl pl-8 pr-6 py-1.5 text-xs font-medium text-stone-800 dark:text-slate-200 focus:outline-none focus:border-teal-600"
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
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              vertical === "all"
                ? "bg-stone-900 dark:bg-teal-600 border-stone-900 dark:border-teal-600 text-white"
                : "bg-white dark:bg-[#151A22] border-stone-200 dark:border-[#242B38] text-stone-700 dark:text-slate-300 hover:border-stone-400 dark:hover:border-slate-500"
            }`}
          >
            All Editions
          </button>
          {FLAGSHIP_VERTICALS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setVertical(v.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                vertical === v.id
                  ? "bg-stone-900 dark:bg-teal-600 border-stone-900 dark:border-teal-600 text-white"
                  : "bg-white dark:bg-[#151A22] border-stone-200 dark:border-[#242B38] text-stone-700 dark:text-slate-300 hover:border-stone-400 dark:hover:border-slate-500"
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
                className="bg-white dark:bg-[#151A22] border border-stone-200 dark:border-[#242B38] rounded-2xl p-5 space-y-3 animate-pulse"
              >
                <div className="h-3 w-1/3 bg-stone-200 dark:bg-[#1C222D] rounded" />
                <div className="h-5 w-5/6 bg-stone-200 dark:bg-[#1C222D] rounded" />
                <div className="h-3 w-full bg-stone-200 dark:bg-[#1C222D] rounded" />
                <div className="h-3 w-2/3 bg-stone-200 dark:bg-[#1C222D] rounded" />
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-white dark:bg-[#151A22] border border-stone-200 dark:border-[#242B38] rounded-2xl p-12 text-center space-y-2 max-w-lg mx-auto">
            <p className="font-serif text-lg font-bold text-stone-900 dark:text-slate-100">
              No matching technical articles
            </p>
            <p className="text-xs text-stone-500 dark:text-slate-400">
              Try a broader query or switch to All Editions.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {posts.map((post) => (
                <article
                  key={post.id}
                  onClick={() => setActivePost(post)}
                  className="group cursor-pointer bg-white dark:bg-[#151A22] border border-stone-200 dark:border-[#242B38] hover:border-teal-600/60 dark:hover:border-teal-400/50 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all hover:shadow-lg hover:shadow-stone-900/5 dark:hover:shadow-black/30"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                      <span className="font-semibold text-teal-800 dark:text-teal-300 truncate">
                        {post.source.name}
                      </span>
                      <span className="flex-shrink-0">
                        {formatRelativeTime(post.publishedAt)} · {getReadMinutes(post.wordCount)}
                      </span>
                    </div>

                    <h2 className="font-serif text-[17px] font-bold text-stone-900 dark:text-slate-100 group-hover:text-teal-800 dark:group-hover:text-teal-300 leading-snug line-clamp-3 transition-colors">
                      {post.title}
                    </h2>

                    {post.excerpt && (
                      <p className="text-xs text-stone-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                        {post.excerpt}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-stone-100 dark:border-[#1E2430]">
                    <div className="flex flex-wrap gap-1.5 min-w-0">
                      {post.tags.slice(0, 2).map((t) => (
                        <span
                          key={t.id}
                          className="text-[10px] font-medium text-stone-600 dark:text-slate-400 bg-stone-100 dark:bg-[#0E1116] border border-stone-200 dark:border-[#242B38] px-2 py-0.5 rounded-md truncate max-w-[140px]"
                        >
                          {t.label}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                        <BookOpen className="w-3.5 h-3.5" /> Read
                      </span>
                      <a
                        href={post.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        aria-label="Open original publication"
                        className="text-stone-400 hover:text-stone-700 dark:hover:text-slate-200 p-0.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </article>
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
                  className="px-6 py-2.5 rounded-xl bg-white dark:bg-[#151A22] border border-stone-200 dark:border-[#242B38] hover:border-teal-600 text-stone-800 dark:text-slate-200 text-xs font-semibold transition-colors disabled:opacity-50"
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
