"use client";

import { useState, useRef, MouseEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Brain,
  Compass,
  Flame,
  GitBranch,
  Globe2,
  GraduationCap,
  Layers,
  MessageSquareText,
  Sparkles,
  Terminal,
} from "lucide-react";
import { DOMAINS, PILLARS, TAXONOMY_TAGS } from "@repo/db/taxonomy";

const PILLAR_HIGHLIGHTS = [
  {
    icon: GitBranch,
    title: "Connected Reading Paths",
    description:
      "Follow ideas naturally from one piece to the next without losing focus, and discover how breakthroughs connect across neighboring fields.",
  },
  {
    icon: MessageSquareText,
    title: "Learn Through Discussion",
    description:
      "Turn passive reading into real mastery. Share your takeaways, ask technical questions, and learn alongside curious builders.",
  },
  {
    icon: GraduationCap,
    title: "Grow Beyond One Specialty",
    description:
      "Stay sharp in your current industry while steadily building fluency in the emerging domains that will matter most next.",
  },
  {
    icon: BookOpen,
    title: "Calm Daily Briefings & Mobile PWA",
    description:
      "Finish a focused daily digest instead of scrolling endlessly. Install on Android or desktop with healthy streaks that respect rest days.",
  },
];

const GLOBAL_REGIONS = [
  {
    region: "India",
    examples: "Zerodha Tech · Razorpay Eng · Postman · Analytics India",
  },
  {
    region: "China & Asia",
    examples: "Qwen (Alibaba) · DeepSeek · Moonshot Kimi · Mercari · LINE",
  },
  {
    region: "Europe",
    examples: "CERN Courier · Arm · Spotify · Zalando · Hugging Face · RSC · Nature Biotech",
  },
  {
    region: "US & World Research",
    examples: "Cloudflare · Netflix · Meta · NVIDIA · SemiWiki · NASA · Quanta · IEEE · arXiv",
  },
];

export default function LandingView({ isLoggedIn }: { isLoggedIn: boolean }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [transformStyle, setTransformStyle] = useState("");
  const [activePillar, setActivePillar] = useState<string>(PILLARS[0]);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotateX = (y / rect.height - 0.5) * -12;
    const rotateY = (x / rect.width - 0.5) * 12;

    setTransformStyle(
      `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.015, 1.015, 1.015)`
    );
  };

  const handleMouseLeave = () => {
    setTransformStyle("perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)");
  };

  const pillarDomains = DOMAINS.filter((d) => d.pillar === activePillar);

  return (
    <div className="flex flex-col min-h-screen bg-[#0B0E14] text-slate-100">
      {/* Header */}
      <header className="border-b border-[#1E2430] bg-[#0B0E14]/90 backdrop-blur-md px-6 py-3.5 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center">
              <Terminal className="w-4 h-4 text-indigo-400" />
            </div>
            <span className="text-sm font-bold tracking-wider uppercase text-white">
              CoreFeed
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <a
              href="#domains"
              className="hidden sm:inline-block text-xs font-medium text-slate-400 hover:text-white px-3 py-2 transition-colors"
            >
              20 Domains
            </a>
            <a
              href="#philosophy"
              className="hidden sm:inline-block text-xs font-medium text-slate-400 hover:text-white px-3 py-2 transition-colors"
            >
              How It Works
            </a>
            <a
              href="#global"
              className="hidden md:inline-block text-xs font-medium text-slate-400 hover:text-white px-3 py-2 transition-colors"
            >
              Global Sources
            </a>
            <Link
              href="/changelog"
              className="hidden md:inline-block text-xs font-medium text-slate-400 hover:text-white px-3 py-2 transition-colors"
            >
              Changelog
            </Link>
            {isLoggedIn ? (
              <Link
                href="/feed"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 transition-colors"
              >
                Open Feed
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 transition-colors"
              >
                Sign In
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="flex flex-col gap-6 text-center lg:text-left">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 self-center lg:self-start bg-indigo-500/10 px-3.5 py-1.5 rounded-full border border-indigo-500/20">
            <Sparkles className="w-3.5 h-3.5" />
            Built for AI-Era Career Resilience
          </span>

          <h1 className="text-4xl md:text-5xl lg:text-[54px] font-bold leading-[1.1] tracking-tight text-white">
            Stay sharp in your field.{" "}
            <span className="bg-gradient-to-r from-indigo-400 via-sky-400 to-emerald-300 bg-clip-text text-transparent">
              Master new disciplines
            </span>{" "}
            for the AI era.
          </h1>

          <p className="text-sm md:text-base text-slate-400 max-w-xl leading-relaxed mx-auto lg:mx-0">
            CoreFeed brings together 70+ global engineering blogs and scientific journals across 20 independent domains — from VLSI, RecSys, HPC, and LLMs to Energy, Petrochemicals, Dairy &amp; Food Tech, Biotech, Neuroscience, and Mathematics — designed for focused learning without doomscrolling.
          </p>

          <div className="flex flex-wrap gap-3 justify-center lg:justify-start mt-1">
            {isLoggedIn ? (
              <Link
                href="/feed"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-semibold text-sm text-white transition-all shadow-lg shadow-indigo-600/20"
              >
                Open Your Feed
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-semibold text-sm text-white transition-all shadow-lg shadow-indigo-600/20"
              >
                Start Learning Free
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            <a
              href="#domains"
              className="px-6 py-3 rounded-xl border border-[#1E2430] bg-[#12161F] hover:border-slate-600 font-semibold text-sm text-slate-300 hover:text-white transition-colors"
            >
              Explore 20 Domains
            </a>
          </div>
        </div>

        {/* Interactive 3D Perspective Product Preview */}
        <div className="flex items-center justify-center">
          <div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="w-full max-w-md bg-[#12161F] border border-[#1E2430] rounded-2xl p-5 shadow-2xl transition-transform duration-200 ease-out relative overflow-hidden select-none"
            style={{ transform: transformStyle }}
          >
            <div className="flex items-center justify-between border-b border-[#1E2430] pb-3.5 mb-4">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-indigo-400" />
                <span className="text-xs font-semibold text-slate-200">Daily Briefing · 2 / 3 Goal</span>
              </div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-400 bg-[#0B0E14] border border-[#1E2430] px-2.5 py-0.5 rounded-full">
                <Flame className="w-3 h-3" />
                Weekend Grace
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {/* Cross-domain bridge card */}
              <div className="bg-[#0B0E14] border border-indigo-500/30 p-4 rounded-xl flex flex-col gap-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-indigo-300">Cross-Domain Bridge</span>
                  <span className="text-emerald-400 font-medium">Learning Goal</span>
                </div>
                <h4 className="text-sm font-semibold text-white leading-snug">
                  Hosting Agentic LLM Loops on Low-Power On-Chip NPUs &amp; Orbital Edge Nodes
                </h4>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="bg-[#12161F] border border-[#1E2430] text-slate-300 text-[10px] px-2 py-0.5 rounded-md">
                    AI Inference
                  </span>
                  <span className="bg-[#12161F] border border-[#1E2430] text-slate-300 text-[10px] px-2 py-0.5 rounded-md">
                    VLSI &amp; Silicon
                  </span>
                  <span className="bg-[#12161F] border border-[#1E2430] text-slate-300 text-[10px] px-2 py-0.5 rounded-md">
                    Aerospace
                  </span>
                </div>
              </div>

              {/* Active Insight Thread preview */}
              <div className="bg-[#0B0E14] border border-[#1E2430] p-4 rounded-xl flex flex-col gap-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1 font-semibold text-sky-300">
                    <Brain className="w-3 h-3" /> Community Takeaway
                  </span>
                  <span className="text-indigo-300 font-semibold">Domain Mastery</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  &ldquo;Key takeaway: KV-cache quantization cut our agent serving memory by 48% without hurting tool-calling accuracy...&rdquo;
                </p>
              </div>

              {/* Next reading preview */}
              <div className="bg-[#0B0E14]/80 border border-[#1E2430]/80 p-3.5 rounded-xl flex items-center justify-between text-[11px] text-slate-400">
                <span>Continue Reading:</span>
                <span className="text-indigo-300 font-medium">Serving &amp; Grid Power →</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 4-Pillar / 20-Domain Explorer */}
      <section
        id="domains"
        className="border-t border-b border-[#1E2430] bg-[#12161F]/40 py-16 md:py-24"
      >
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 uppercase tracking-wider">
                <Layers className="w-3.5 h-3.5" />
                20 Independent Domains · {TAXONOMY_TAGS.length} Sub-Topics
              </span>
              <h2 className="text-2xl md:text-3xl font-bold text-white mt-1.5">
                Every major engineering &amp; scientific discipline, unbundled
              </h2>
              <p className="text-sm text-slate-400 mt-2">
                Articles are automatically multi-tagged across interrelated domains so breakthroughs in silicon, AI, energy, petrochemicals, biotech, dairy/food tech, neuroscience, and math connect seamlessly.
              </p>
            </div>
          </div>

          {/* 4 Macro-Pillar Selector Tabs */}
          <div className="flex flex-wrap gap-2">
            {PILLARS.map((pillar) => (
              <button
                key={pillar}
                type="button"
                onClick={() => setActivePillar(pillar)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  activePillar === pillar
                    ? "bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/15"
                    : "bg-[#12161F] border-[#1E2430] text-slate-300 hover:border-slate-600 hover:text-white"
                }`}
              >
                {pillar}
              </button>
            ))}
          </div>

          {/* Domain Cards inside Selected Pillar */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pillarDomains.map((domain) => {
              const subTopics = TAXONOMY_TAGS.filter((t) => t.domain === domain.name);
              return (
                <div
                  key={domain.name}
                  className="bg-[#12161F] border border-[#1E2430] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-indigo-500/40 transition-colors"
                >
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-bold text-white">{domain.name}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{domain.tagline}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#1E2430]/70">
                    {subTopics.map((tag) => (
                      <span
                        key={tag.slug}
                        className="text-[10px] font-medium text-slate-300 bg-[#0B0E14] border border-[#1E2430] px-2 py-0.5 rounded-md"
                      >
                        {tag.label}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Product Philosophy */}
      <section id="philosophy" className="max-w-7xl mx-auto px-6 py-16 md:py-24 space-y-10">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">
            Built for Focus, Not Doomscrolling
          </span>
          <h2 className="text-2xl md:text-3xl font-bold text-white mt-1.5">
            Designed to make you genuinely sharper
          </h2>
          <p className="text-sm text-slate-400 mt-2">
            Most feeds compete for your screen time. CoreFeed is built for clarity, depth, and steady growth across the fields shaping your career.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {PILLAR_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-[#12161F] border border-[#1E2430] rounded-2xl p-5 flex flex-col gap-3 hover:border-slate-600/80 transition-colors"
              >
                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-indigo-400" />
                </div>
                <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Global Sources Section */}
      <section
        id="global"
        className="border-t border-[#1E2430] bg-[#12161F]/40 py-16 px-6"
      >
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 uppercase tracking-wider">
                <Globe2 className="w-3.5 h-3.5" />
                Truly Global Innovation
              </span>
              <h2 className="text-2xl font-bold text-white mt-1.5">
                Beyond US Big Tech — innovation from every continent
              </h2>
            </div>
            <p className="text-xs text-slate-400 max-w-md">
              Includes verified feeds across India, China &amp; East Asia, Europe, US, and global journals — plus you can submit any RSS/Atom blog worldwide directly inside the app.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {GLOBAL_REGIONS.map((item) => (
              <div
                key={item.region}
                className="bg-[#12161F] border border-[#1E2430] rounded-2xl p-4 space-y-2"
              >
                <p className="text-xs font-bold text-indigo-300 uppercase tracking-wider">
                  {item.region}
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">{item.examples}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1E2430] py-8 px-6 text-xs text-slate-500 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 CoreFeed. Global cross-disciplinary learning platform for engineers &amp; builders.</p>
          <div className="flex items-center gap-5">
            <Link href="/changelog" className="hover:text-slate-300 transition-colors">
              Release Notes
            </Link>
            <Link href="/login" className="hover:text-slate-300 transition-colors">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
