"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ExternalLink,
  GitBranch,
  GraduationCap,
  Highlighter,
  MessageSquareText,
  Rss,
} from "lucide-react";
import { CoreFeedWordmark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeProvider";
import GuestReaderDrawer, { PublicPreviewPost } from "@/components/GuestReaderDrawer";
import { FLAGSHIP_VERTICALS } from "@/lib/verticals";
import { formatRelativeTime, getReadMinutes } from "@/components/feed/types";

interface LandingViewProps {
  isLoggedIn: boolean;
  totalSources: number;
  verticalCounts: Record<string, number>;
  verticalSamples: Record<string, PublicPreviewPost[]>;
  featuredArticles: PublicPreviewPost[];
}

const CAPABILITIES = [
  {
    icon: GraduationCap,
    title: "Core Specialty + Skills to Learn",
    description:
      "Separate the field you work in today from the adjacent disciplines you want to master next — with a one-click focus toggle inside your reading workspace.",
  },
  {
    icon: Highlighter,
    title: "Reader Highlights & Notebook",
    description:
      "Read cleaned articles in place, highlight technical passages with personal notes, and build a searchable engineering notebook instead of losing links in tabs.",
  },
  {
    icon: GitBranch,
    title: "Connected Reading Across Fields",
    description:
      "Follow related follow-up articles and cross-disciplinary bridges directly inside the reader so complex topics compound instead of fragmenting.",
  },
  {
    icon: MessageSquareText,
    title: "Calm Briefings & Active Synthesis",
    description:
      "Finish a finite daily briefing without doomscrolling, or share structured analyses and open questions with peers across disciplines.",
  },
];

const NICHE_EXAMPLES = [
  "Journal of Dairy Science",
  "Chemical Engineering Journal",
  "Food Chemistry",
  "Petrochemical & Refining RSS",
  "Civil & Structural Codes",
  "Agronomy & Soil Sensors",
  "arXiv Lab Preprints",
  "University Research Feeds",
];

export default function LandingView({
  isLoggedIn,
  totalSources,
  verticalCounts,
  verticalSamples,
  featuredArticles,
}: LandingViewProps) {
  const [activeVerticalId, setActiveVerticalId] = useState<string>(FLAGSHIP_VERTICALS[0].id);
  const [readerPost, setReaderPost] = useState<PublicPreviewPost | null>(null);

  const activeVertical =
    FLAGSHIP_VERTICALS.find((v) => v.id === activeVerticalId) || FLAGSHIP_VERTICALS[0];
  const activeArticles = verticalSamples[activeVertical.id] || [];

  return (
    <div className="flex flex-col min-h-screen bg-[#FAF9F6] dark:bg-[#0E1116] text-stone-900 dark:text-slate-100">
      {/* Editorial Top Bar */}
      <header className="sticky top-0 z-40 border-b border-stone-200 dark:border-[#242B38] bg-[#FAF9F6]/95 dark:bg-[#0E1116]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 h-14 flex items-center justify-between gap-4">
          <Link href="/">
            <CoreFeedWordmark />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-stone-600 dark:text-slate-400">
            <Link
              href="/explore"
              className="hover:text-stone-950 dark:hover:text-white transition-colors"
            >
              Live Feed
            </Link>
            <a
              href="#editions"
              className="hover:text-stone-950 dark:hover:text-white transition-colors"
            >
              5 Verticals
            </a>
            <a
              href="#niche-feeds"
              className="hover:text-stone-950 dark:hover:text-white transition-colors"
            >
              Custom Journals
            </a>
            <Link
              href="/changelog"
              className="hover:text-stone-950 dark:hover:text-white transition-colors"
            >
              Release Notes
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {isLoggedIn ? (
              <Link
                href="/feed"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white px-3.5 py-1.5 rounded-lg bg-stone-900 dark:bg-teal-600 hover:bg-stone-800 dark:hover:bg-teal-500 transition-colors"
              >
                Open Workspace
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-800 dark:text-slate-200 px-3.5 py-1.5 rounded-lg border border-stone-300 dark:border-[#2A3242] hover:border-teal-600 dark:hover:border-teal-400 transition-colors"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section: Real Live Technical Articles, Zero Synthetic Mockups */}
      <section className="max-w-7xl mx-auto w-full px-5 sm:px-6 pt-12 pb-16 md:pt-16 md:pb-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-6 flex flex-col gap-6 pt-2">
          <div className="inline-flex items-center gap-2 self-start text-[11px] font-semibold tracking-wide uppercase text-teal-800 dark:text-teal-300 bg-teal-600/10 border border-teal-700/20 dark:border-teal-400/20 px-3 py-1 rounded-full">
            <span>{totalSources} Verified Engineering &amp; Scientific Sources</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[52px] font-bold leading-[1.1] tracking-tight text-stone-950 dark:text-slate-50">
            Technical reading for engineers and scientists — without the noise.
          </h1>

          <p className="text-base text-stone-600 dark:text-slate-400 leading-relaxed max-w-xl">
            CoreFeed curates primary engineering blogs and peer-reviewed journals across{" "}
            <strong className="font-semibold text-stone-900 dark:text-slate-200">
              five focused technical verticals
            </strong>{" "}
            — filtering out corporate funding announcements and clickbait so deep technical work leads every briefing.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-stone-900 dark:bg-teal-600 hover:bg-stone-800 dark:hover:bg-teal-500 text-white text-sm font-semibold transition-colors shadow-sm"
            >
              <BookOpen className="w-4 h-4" />
              Read Live Feed — No Sign-In
            </Link>

            <Link
              href={isLoggedIn ? "/feed" : "/login"}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-stone-300 dark:border-[#2A3242] bg-white dark:bg-[#151A22] hover:border-teal-600 dark:hover:border-teal-400 text-stone-800 dark:text-slate-200 text-sm font-semibold transition-colors"
            >
              {isLoggedIn ? "Go to My Feed" : "Personalize Free"}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <p className="text-xs text-stone-500 dark:text-slate-500">
            Click any live article on the right to inspect the full reader immediately. Switch between{" "}
            <strong className="text-stone-700 dark:text-slate-300">Paper</strong> and{" "}
            <strong className="text-stone-700 dark:text-slate-300">Obsidian</strong> themes in the top bar.
          </p>
        </div>

        {/* Right Column: Real Live Technical Desk (Directly from Neon DB — Clickable!) */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-stone-200 dark:border-[#242B38] bg-white dark:bg-[#151A22] shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-stone-200 dark:border-[#242B38] flex items-center justify-between bg-stone-50/80 dark:bg-[#12161E]">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-teal-600 dark:bg-teal-400" />
                <span className="text-xs font-semibold text-stone-800 dark:text-slate-200">
                  Live on CoreFeed Right Now
                </span>
              </div>
              <Link
                href="/explore"
                className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 hover:underline"
              >
                Browse all →
              </Link>
            </div>

            <div className="divide-y divide-stone-100 dark:divide-[#1E2430]">
              {featuredArticles.length > 0 ? (
                featuredArticles.map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => setReaderPost(post)}
                    className="w-full text-left px-5 py-4 hover:bg-stone-50 dark:hover:bg-[#1A202B] transition-colors group"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                      <span className="font-semibold text-teal-800 dark:text-teal-300 truncate">
                        {post.source.name}
                      </span>
                      <span className="text-stone-500 dark:text-slate-500 flex-shrink-0">
                        {formatRelativeTime(post.publishedAt)} · {getReadMinutes(post.wordCount)}
                      </span>
                    </div>
                    <h3 className="font-serif text-[16px] font-bold text-stone-900 dark:text-slate-100 group-hover:text-teal-800 dark:group-hover:text-teal-300 leading-snug line-clamp-2 transition-colors">
                      {post.title}
                    </h3>
                    {post.excerpt && (
                      <p className="text-xs text-stone-600 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                        {post.excerpt}
                      </p>
                    )}
                    <div className="flex items-center justify-between mt-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {post.domains.slice(0, 2).map((d) => (
                          <span
                            key={d}
                            className="text-[10px] font-medium text-stone-600 dark:text-slate-400 bg-stone-100 dark:bg-[#0E1116] border border-stone-200 dark:border-[#242B38] px-2 py-0.5 rounded"
                          >
                            {d}
                          </span>
                        ))}
                      </div>
                      <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 opacity-80 group-hover:opacity-100">
                        Read now →
                      </span>
                    </div>
                  </button>
                ))
              ) : (
                <div className="p-8 text-center text-xs text-stone-500 dark:text-slate-400">
                  Open the{" "}
                  <Link href="/explore" className="text-teal-700 dark:text-teal-400 underline">
                    Live Feed
                  </Link>{" "}
                  to browse published articles.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 5 Focused Technical Verticals with Real Live Articles Per Tab */}
      <section
        id="editions"
        className="border-t border-b border-stone-200 dark:border-[#242B38] bg-white/70 dark:bg-[#12161E]/70 py-16 md:py-20"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-6 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-widest text-teal-700 dark:text-teal-400">
              5 Focused Flagship Verticals
            </p>
            <h2 className="font-serif text-3xl font-bold text-stone-950 dark:text-slate-50 tracking-tight">
              Depth per discipline, not a thin bookmark list
            </h2>
            <p className="text-sm text-stone-600 dark:text-slate-400 leading-relaxed">
              Each flagship vertical pulls from 12 to 35+ primary engineering blogs and peer-reviewed journals. Pick any vertical below to inspect real articles ingested today.
            </p>
          </div>

          {/* Vertical Selector Tabs with Real Source Counts */}
          <div className="flex flex-wrap gap-2">
            {FLAGSHIP_VERTICALS.map((v) => {
              const count = verticalCounts[v.id] || v.flagshipSources.length;
              const active = activeVertical.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setActiveVerticalId(v.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                    active
                      ? "bg-stone-900 dark:bg-teal-600 border-stone-900 dark:border-teal-600 text-white"
                      : "bg-white dark:bg-[#151A22] border-stone-200 dark:border-[#242B38] text-stone-700 dark:text-slate-300 hover:border-stone-400 dark:hover:border-slate-500"
                  }`}
                >
                  <span>{v.shortLabel}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                      active
                        ? "bg-white/15 text-white"
                        : "bg-stone-100 dark:bg-[#0E1116] text-stone-500 dark:text-slate-400"
                    }`}
                  >
                    {count} sources
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Vertical Description + Real Live Sample Cards */}
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#FAF9F6] dark:bg-[#151A22] border border-stone-200 dark:border-[#242B38] rounded-2xl p-5">
              <div className="space-y-1">
                <h3 className="font-serif text-xl font-bold text-stone-950 dark:text-slate-100">
                  {activeVertical.label}
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-400 max-w-2xl">
                  {activeVertical.tagline}
                </p>
              </div>
              <Link
                href={`/explore?vertical=${activeVertical.id}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 hover:underline flex-shrink-0"
              >
                Open full {activeVertical.shortLabel} edition
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeArticles.slice(0, 6).map((post) => (
                <article
                  key={post.id}
                  onClick={() => setReaderPost(post)}
                  className="group cursor-pointer bg-white dark:bg-[#151A22] border border-stone-200 dark:border-[#242B38] hover:border-teal-600/60 dark:hover:border-teal-400/50 rounded-2xl p-5 flex flex-col justify-between gap-3.5 transition-all"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                      <span className="font-semibold text-teal-800 dark:text-teal-300 truncate">
                        {post.source.name}
                      </span>
                      <span className="flex-shrink-0">{formatRelativeTime(post.publishedAt)}</span>
                    </div>
                    <h4 className="font-serif text-[16px] font-bold text-stone-900 dark:text-slate-100 group-hover:text-teal-800 dark:group-hover:text-teal-300 leading-snug line-clamp-3 transition-colors">
                      {post.title}
                    </h4>
                    {post.excerpt && (
                      <p className="text-xs text-stone-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {post.excerpt}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-stone-100 dark:border-[#1E2430] text-[11px]">
                    <span className="text-stone-500 dark:text-slate-400">
                      {getReadMinutes(post.wordCount)}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-teal-700 dark:text-teal-400">
                        Preview →
                      </span>
                      <a
                        href={post.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        aria-label="Open original source"
                        className="text-stone-400 hover:text-stone-700 dark:hover:text-slate-200"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Dedicated Niche-Field Practitioners Section (Dairy, Petrochem, Civil, Agronomy, Lab Feeds) */}
      <section id="niche-feeds" className="max-w-7xl mx-auto w-full px-5 sm:px-6 py-16 md:py-20">
        <div className="rounded-2xl border border-stone-200 dark:border-[#242B38] bg-white dark:bg-[#151A22] p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-amber-800 dark:text-amber-400">
              <Rss className="w-3.5 h-3.5" />
              Built for Niche Specialists Too
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-950 dark:text-slate-50 leading-tight">
              Work in a specialized field? Plug in your exact journals in seconds.
            </h2>
            <p className="text-sm text-stone-600 dark:text-slate-400 leading-relaxed">
              Whether you work in petrochemical process engineering, dairy science, structural metallurgy, agronomy, or a niche lab sub-field, you can add any RSS/Atom journal or publication URL directly inside CoreFeed. Your custom channels automatically get attributed Intelligence Briefs, Article Timelines, takeaway notebooks, multi-word search, and pinned sidebar feeds.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href={isLoggedIn ? "/feed" : "/login"}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-900 dark:bg-teal-600 hover:bg-stone-800 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors"
              >
                Add Your Journals Free
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/explore?vertical=bio-life-food"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-300 dark:border-[#2A3242] text-stone-800 dark:text-slate-200 hover:border-teal-600 text-xs font-semibold transition-colors"
              >
                Inspect Bio &amp; Food Science Feed
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-wrap gap-2">
            {NICHE_EXAMPLES.map((item) => (
              <span
                key={item}
                className="text-xs font-medium text-stone-700 dark:text-slate-300 bg-[#FAF9F6] dark:bg-[#0E1116] border border-stone-200 dark:border-[#242B38] px-3 py-2 rounded-xl"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Core Platform Capabilities */}
      <section className="max-w-7xl mx-auto w-full px-5 sm:px-6 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {CAPABILITIES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white dark:bg-[#151A22] border border-stone-200 dark:border-[#242B38] rounded-2xl p-6 space-y-3"
              >
                <div className="w-9 h-9 rounded-lg bg-teal-600/10 border border-teal-700/20 dark:border-teal-400/20 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-teal-800 dark:text-teal-300" />
                </div>
                <h3 className="font-serif text-base font-bold text-stone-950 dark:text-slate-100">
                  {item.title}
                </h3>
                <p className="text-xs text-stone-600 dark:text-slate-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-stone-200 dark:border-[#242B38] py-8 px-6 text-xs text-stone-500 dark:text-slate-500 mt-auto bg-white/50 dark:bg-[#0E1116]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3">
            <CoreFeedWordmark size="sm" />
            <span>
              · Independent technical intelligence across engineering &amp; applied science.
              Publishers retain full copyright to their articles.
            </span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/explore" className="hover:text-stone-900 dark:hover:text-slate-200">
              Live Feed
            </Link>
            <Link href="/changelog" className="hover:text-stone-900 dark:hover:text-slate-200">
              Release Notes
            </Link>
            <Link href="/login" className="hover:text-stone-900 dark:hover:text-slate-200">
              Sign In
            </Link>
          </div>
        </div>
      </footer>

      {/* Live Zero-Login Reader Drawer */}
      <GuestReaderDrawer
        post={readerPost}
        isLoggedIn={isLoggedIn}
        onClose={() => setReaderPost(null)}
      />
    </div>
  );
}
