"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ExternalLink,
  GitBranch,
  GraduationCap,
  Highlighter,
  MessageSquareText,
  Pause,
  Play,
  Rss,
} from "lucide-react";
import { CoreFeedWordmark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeProvider";
import GuestReaderDrawer, { PublicPreviewPost } from "@/components/GuestReaderDrawer";
import AmbientConstellation from "@/components/motion/AmbientConstellation";
import SpatialHeroDeck from "@/components/motion/SpatialHeroDeck";
import SpotlightCard from "@/components/motion/SpotlightCard";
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
    eyebrow: "TWO-INTENT RANKING",
    title: "Core Stack + Skills to Learn",
    description:
      "Separate what you ship today from the adjacent disciplines you want to master next — with a one-click focus lens inside your workspace.",
  },
  {
    icon: GitBranch,
    eyebrow: "TEMPORAL LINEAGE",
    title: "Follow What Shipped Next — or Before",
    description:
      "Jump forward to newer updates and follow-ups or step back to foundational predecessors and cross-domain bridges inside every brief.",
  },
  {
    icon: Highlighter,
    eyebrow: "PUBLISHER-FRIENDLY WORKFLOW",
    title: "Intelligence Briefs & Takeaway Notebook",
    description:
      "Read open-access preprints and GitHub releases in-app, link directly to company blogs, and save structured engineering takeaways.",
  },
  {
    icon: MessageSquareText,
    eyebrow: "CALM BY DESIGN",
    title: "Finite Briefings & Insight Threads",
    description:
      "Finish a curated daily briefing without infinite-scroll traps, and share technical analyses or open questions with peers across fields.",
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
  const [motionPaused, setMotionPaused] = useState<boolean>(false);

  // Sliding spring-physics pill geometry for vertical tabs
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [thumbStyle, setThumbStyle] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });

  useEffect(() => {
    const updateThumb = () => {
      const btn = tabRefs.current[activeVerticalId];
      if (!btn) return;
      setThumbStyle({ left: btn.offsetLeft, width: btn.offsetWidth });
    };
    updateThumb();
    window.addEventListener("resize", updateThumb);
    return () => window.removeEventListener("resize", updateThumb);
  }, [activeVerticalId]);

  const activeVertical =
    FLAGSHIP_VERTICALS.find((v) => v.id === activeVerticalId) || FLAGSHIP_VERTICALS[0];
  const activeArticles = verticalSamples[activeVertical.id] || [];

  return (
    <div className="flex flex-col min-h-screen bg-[#F7F9FC] dark:bg-[#05070B] text-slate-900 dark:text-slate-100">
      {/* Frosted Obsidian Glass Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-white/[0.08] bg-[#F7F9FC]/85 dark:bg-[#05070B]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Link href="/" className="focus-visible:rounded-lg">
              <CoreFeedWordmark />
            </Link>
            <span className="hidden lg:inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] font-mono-meta text-[11px] text-slate-600 dark:text-slate-300">
              <span className="relative inline-block w-2 h-2 rounded-full bg-emerald-500 text-emerald-500 live-pulse" />
              {totalSources} live feeds
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-slate-600 dark:text-slate-400">
            <Link
              href="/explore"
              className="hover:text-slate-950 dark:hover:text-white transition-colors"
            >
              Live Feed
            </Link>
            <a
              href="#editions"
              className="hover:text-slate-950 dark:hover:text-white transition-colors"
            >
              5 Verticals
            </a>
            <a
              href="#niche-feeds"
              className="hover:text-slate-950 dark:hover:text-white transition-colors"
            >
              Custom Journals
            </a>
            <Link
              href="/changelog"
              className="hover:text-slate-950 dark:hover:text-white transition-colors"
            >
              Release Notes
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {isLoggedIn ? (
              <Link
                href="/feed"
                className="btn-magnetic inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950"
              >
                Open Workspace
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <Link
                href="/login"
                className="btn-magnetic inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950"
              >
                Sign In
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section: Live 60fps 3D Knowledge Constellation + Multi-Plane Spatial Deck */}
      <section className="relative overflow-hidden border-b border-slate-200/80 dark:border-white/[0.08]">
        <AmbientConstellation paused={motionPaused} />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-6 pt-12 pb-16 md:pt-20 md:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <div className="lg:col-span-6 flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 font-mono-meta text-[11px] font-semibold tracking-wider uppercase text-sky-700 dark:text-sky-300 bg-sky-500/10 border border-sky-500/20 px-3 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-500 dark:bg-sky-400" />
                Engineering &amp; Applied Science Intelligence
              </span>
              <button
                type="button"
                onClick={() => setMotionPaused((prev) => !prev)}
                className="inline-flex items-center gap-1.5 font-mono-meta text-[11px] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-2.5 py-1 rounded-full border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] transition-colors"
                aria-label={motionPaused ? "Resume background motion" : "Pause background motion"}
              >
                {motionPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                {motionPaused ? "Play 3D" : "Pause 3D"}
              </button>
            </div>

            <h1
              className="font-display-tight font-bold leading-[1.03] text-slate-950 dark:text-white"
              style={{ fontSize: "clamp(2.35rem, 4.8vw, 3.85rem)" }}
            >
              Read what <span className="hero-gradient-text">shapes the frontier.</span> Skip the
              noise.
            </h1>

            <p className="text-[15.5px] sm:text-[17px] text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
              Primary engineering blogs, arXiv preprints, and open-source releases across{" "}
              <strong className="font-semibold text-slate-900 dark:text-slate-200">
                five technical verticals
              </strong>{" "}
              — stripped of VC funding press releases and connected across time so every breakthrough
              makes sense.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/explore"
                className="btn-magnetic inline-flex items-center gap-2 px-6 py-3 rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-sm font-semibold"
              >
                Explore Live Editions
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href={isLoggedIn ? "/feed" : "/login"}
                className="btn-magnetic inline-flex items-center gap-2 px-5 py-3 rounded-full border border-slate-300 dark:border-white/15 bg-white/80 dark:bg-white/[0.04] hover:border-sky-500/60 text-slate-900 dark:text-slate-100 text-sm font-semibold backdrop-blur-md"
              >
                {isLoggedIn ? "Go to My Feed" : "Personalize Free"}
              </Link>
            </div>

            {/* Crisp Precision Telemetry Bar */}
            <div className="grid grid-cols-3 gap-5 pt-5 mt-1 border-t border-slate-200/80 dark:border-white/10 max-w-md">
              <div>
                <div className="font-display-tight font-mono-meta text-2xl font-bold text-slate-950 dark:text-white">
                  {totalSources}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Verified Sources
                </div>
              </div>
              <div>
                <div className="font-display-tight font-mono-meta text-2xl font-bold text-slate-950 dark:text-white">
                  2h
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Fast-Tier Refresh
                </div>
              </div>
              <div>
                <div className="font-display-tight font-mono-meta text-2xl font-bold text-slate-950 dark:text-white">
                  0ms
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Cached Tab Switch
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Live 4-Plane 3D Spatial Product Deck (Real Neon DB Articles) */}
          <div className="lg:col-span-6">
            <SpatialHeroDeck
              articles={featuredArticles}
              motionPaused={motionPaused}
              onSelectArticle={setReaderPost}
            />
          </div>
        </div>
      </section>

      {/* 5 Flagship Technical Verticals with Sliding Spring Pill Tabs & Cursor-Lit Cards */}
      <section
        id="editions"
        className="max-w-7xl mx-auto w-full px-5 sm:px-6 py-16 md:py-24 space-y-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2.5 max-w-2xl">
            <span className="font-mono-meta text-[11px] font-semibold uppercase tracking-widest text-sky-700 dark:text-sky-400">
              LIVE VERTICAL EDITIONS
            </span>
            <h2
              className="font-display-tight font-bold text-slate-950 dark:text-white leading-tight"
              style={{ fontSize: "clamp(1.75rem, 3.2vw, 2.5rem)" }}
            >
              Five dense technical disciplines. Zero fluff.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Click any vertical to inspect real, freshly ingested articles — open any brief
              immediately with zero sign-in wall.
            </p>
          </div>
          <Link
            href={`/explore?vertical=${activeVertical.id}`}
            className="inline-flex items-center gap-1.5 font-mono-meta text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline self-start md:self-auto"
          >
            Browse all {activeVertical.shortLabel}
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Spring-Physics Sliding Pill Selector */}
        <div className="overflow-x-auto pb-2 -mx-1 px-1">
          <div
            role="tablist"
            aria-label="Flagship technical verticals"
            className="relative inline-flex items-center p-1 rounded-full border border-slate-200 dark:border-white/10 bg-slate-100/90 dark:bg-white/[0.04] backdrop-blur-md"
          >
            {thumbStyle.width > 0 && (
              <div
                aria-hidden="true"
                className="spring-pill-thumb absolute top-1 bottom-1 left-0 rounded-full bg-slate-950 dark:bg-white shadow-md pointer-events-none"
                style={{
                  width: `${thumbStyle.width}px`,
                  transform: `translateX(${thumbStyle.left}px)`,
                }}
              />
            )}
            {FLAGSHIP_VERTICALS.map((v) => {
              const active = v.id === activeVertical.id;
              const count = verticalCounts[v.id] || 0;
              return (
                <button
                  key={v.id}
                  ref={(el) => {
                    tabRefs.current[v.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveVerticalId(v.id)}
                  className={`relative z-10 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? "text-white dark:text-slate-950"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white"
                  }`}
                >
                  <span>{v.shortLabel}</span>
                  {count > 0 && (
                    <span
                      className={`font-mono-meta text-[10px] px-1.5 py-0.5 rounded-full ${
                        active
                          ? "bg-white/20 dark:bg-slate-950/15"
                          : "bg-slate-200/80 dark:bg-white/10"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Vertical Description & Cursor-Lit Live Cards */}
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
            <p className="max-w-2xl leading-relaxed">{activeVertical.tagline}</p>
            <span className="font-mono-meta text-[11px] text-slate-500 dark:text-slate-500">
              {activeVertical.flagshipSources.slice(0, 4).join(" · ")}
            </span>
          </div>

          <div
            key={activeVertical.id}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {activeArticles.map((post, idx) => {
              const isOpen = post.source.contentPolicy === "open";
              return (
                <SpotlightCard
                  key={post.id}
                  onClick={() => setReaderPost(post)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setReaderPost(post);
                    }
                  }}
                  style={{ animationDelay: `${idx * 45}ms` }}
                  className="rounded-2xl p-5 flex flex-col justify-between gap-4 cursor-pointer kinetic-enter group"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono-meta text-[11px] font-semibold text-sky-700 dark:text-sky-400 truncate">
                        {post.source.name}
                      </span>
                      <span className="font-mono-meta text-[11px] text-slate-500 dark:text-slate-500 flex-shrink-0">
                        {formatRelativeTime(post.publishedAt)}
                      </span>
                    </div>

                    <h3 className="font-display-tight text-[1.08rem] font-bold text-slate-950 dark:text-slate-50 leading-snug group-hover:text-sky-600 dark:group-hover:text-sky-300 transition-colors line-clamp-2">
                      {post.title}
                    </h3>

                    {post.excerpt && (
                      <p className="text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                        {post.excerpt}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-200/70 dark:border-white/[0.08] text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-meta text-[11px] text-slate-500 dark:text-slate-400">
                        {getReadMinutes(post.wordCount)}
                      </span>
                      {isOpen && (
                        <span className="font-mono-meta text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                          Open Access
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sky-700 dark:text-sky-400 text-xs">
                        Brief →
                      </span>
                      <a
                        href={post.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Open original article on ${post.source.name}`}
                        className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dedicated Niche-Field Practitioners Section */}
      <section id="niche-feeds" className="max-w-7xl mx-auto w-full px-5 sm:px-6 py-10 md:py-16">
        <div className="obsidian-glass rounded-3xl p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3.5">
            <span className="inline-flex items-center gap-1.5 font-mono-meta text-[11px] font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
              <Rss className="w-3.5 h-3.5" />
              Bring Any Specialist Journal
            </span>
            <h2
              className="font-display-tight font-bold text-slate-950 dark:text-white leading-tight"
              style={{ fontSize: "clamp(1.5rem, 2.6vw, 2.15rem)" }}
            >
              Work in a niche engineering or lab discipline? Plug in your exact feeds in seconds.
            </h2>
            <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              Whether you work in petrochemical process engineering, dairy science, structural
              metallurgy, agronomy, or a niche lab sub-field, add any RSS/Atom journal URL directly
              inside CoreFeed. Your custom channels automatically get attributed Intelligence Briefs,
              Article Timelines, takeaway notebooks, multi-word search, and pinned sidebar feeds.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href={isLoggedIn ? "/feed" : "/login"}
                className="btn-magnetic inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold"
              >
                Add Your Journals Free
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/explore?vertical=bio-life-food"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-300 dark:border-white/15 text-slate-800 dark:text-slate-200 hover:border-sky-500/60 text-xs font-semibold transition-colors"
              >
                Inspect Bio &amp; Food Science Feed
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-wrap gap-2">
            {NICHE_EXAMPLES.map((item) => (
              <span
                key={item}
                className="font-mono-meta text-xs font-medium text-slate-700 dark:text-slate-300 bg-white/80 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 px-3 py-2 rounded-xl"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Core Platform Capabilities Bento */}
      <section className="max-w-7xl mx-auto w-full px-5 sm:px-6 pt-6 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {CAPABILITIES.map((item) => {
            const Icon = item.icon;
            return (
              <SpotlightCard
                key={item.title}
                as="div"
                className="rounded-2xl p-6 space-y-3.5"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  </div>
                  <span className="font-mono-meta text-[10px] font-semibold tracking-wider text-slate-500 dark:text-slate-500">
                    {item.eyebrow}
                  </span>
                </div>
                <h3 className="font-display-tight text-base font-bold text-slate-950 dark:text-white leading-snug">
                  {item.title}
                </h3>
                <p className="text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.description}
                </p>
              </SpotlightCard>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 dark:border-white/[0.08] py-8 px-6 text-xs text-slate-500 dark:text-slate-400 mt-auto bg-white/50 dark:bg-[#05070B]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3">
            <CoreFeedWordmark size="sm" />
            <span>
              · Independent technical intelligence across engineering &amp; applied science.
              Publishers retain full copyright to their articles.
            </span>
          </div>
          <div className="flex items-center gap-5 font-medium">
            <Link href="/explore" className="hover:text-slate-950 dark:hover:text-white">
              Live Feed
            </Link>
            <Link href="/changelog" className="hover:text-slate-950 dark:hover:text-white">
              Release Notes
            </Link>
            <Link href="/login" className="hover:text-slate-950 dark:hover:text-white">
              Sign In
            </Link>
          </div>
        </div>
      </footer>

      {/* Live Zero-Login Article Intelligence Drawer */}
      <GuestReaderDrawer
        post={readerPost}
        isLoggedIn={isLoggedIn}
        onClose={() => setReaderPost(null)}
      />
    </div>
  );
}
