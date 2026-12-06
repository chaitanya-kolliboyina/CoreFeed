"use client";

import { useState, useRef, MouseEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Atom,
  BookOpen,
  Bookmark,
  Cpu,
  Dna,
  Flame,
  Orbit,
  Rss,
  Smartphone,
  Sparkles,
  Terminal,
} from "lucide-react";

const FEATURES = [
  {
    icon: Rss,
    title: "25+ Verified Tech & Research Feeds",
    description:
      "Follow engineering blogs from Cloudflare, Netflix, Stripe, GitHub, NASA JPL, CERN, Quanta, and IEEE Spectrum in one stream.",
  },
  {
    icon: BookOpen,
    title: "Distraction-Free In-App Reader",
    description:
      "Preview cleaned articles and discuss takeaways in a slide-over reader drawer without drowning in dozens of browser tabs.",
  },
  {
    icon: Bookmark,
    title: "Custom Bookmark Collections",
    description:
      "Save important deep dives into your own topic folders like Architecture, AI, or Semiconductors for quick recall later.",
  },
  {
    icon: Smartphone,
    title: "Installable Mobile PWA & Streaks",
    description:
      "Install CoreFeed straight to your Android home screen and build daily reading momentum with XP, levels, and streaks.",
  },
];

const DISCIPLINES = [
  {
    icon: Cpu,
    title: "Semiconductors & Systems",
    description:
      "Lithography breakthroughs, silicon photonics, distributed storage, and kernel engineering.",
  },
  {
    icon: Orbit,
    title: "Astrophysics & Aerospace",
    description:
      "Deep-space telemetry, propulsion architecture, orbital robotics, and mission logs.",
  },
  {
    icon: Atom,
    title: "Nuclear & Quantum Science",
    description:
      "Fusion confinement, reactor materials, quantum error correction, and particle physics.",
  },
  {
    icon: Dna,
    title: "Bioengineering & AI",
    description:
      "Programmable biology, foundation model scaling, inference systems, and protein design.",
  },
];

export default function LandingView({ isLoggedIn }: { isLoggedIn: boolean }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [transformStyle, setTransformStyle] = useState("");

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card) return;

    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const rotateX = (y / rect.height - 0.5) * -14;
    const rotateY = (x / rect.width - 0.5) * 14;

    setTransformStyle(
      `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.015, 1.015, 1.015)`
    );
  };

  const handleMouseLeave = () => {
    setTransformStyle("perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)");
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#0B0E14] text-slate-100">
      {/* Navigation Header */}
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
              href="#features"
              className="hidden sm:inline-block text-xs font-medium text-slate-400 hover:text-white px-3 py-2 transition-colors"
            >
              Features
            </a>
            <a
              href="#disciplines"
              className="hidden sm:inline-block text-xs font-medium text-slate-400 hover:text-white px-3 py-2 transition-colors"
            >
              Topics
            </a>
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
            High-Signal Engineering &amp; Deep-Tech Feed
          </span>

          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-[1.1] tracking-tight text-white">
            The daily reader for{" "}
            <span className="bg-gradient-to-r from-indigo-400 via-sky-400 to-indigo-300 bg-clip-text text-transparent">
              engineers &amp; researchers
            </span>
            .
          </h1>

          <p className="text-sm md:text-base text-slate-400 max-w-lg leading-relaxed mx-auto lg:mx-0">
            Follow top engineering blogs, semiconductor updates, AI breakthroughs, and deep-science journals — freshly synced every two hours with zero social noise.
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
                Get Started Free
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            <a
              href="#features"
              className="px-6 py-3 rounded-xl border border-[#1E2430] bg-[#12161F] hover:border-slate-600 font-semibold text-sm text-slate-300 hover:text-white transition-colors"
            >
              Explore Features
            </a>
          </div>
        </div>

        {/* Interactive 3D Perspective Feed Preview */}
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
                <Terminal className="w-4 h-4 text-indigo-400" />
                <span className="text-xs font-semibold text-slate-200">For You</span>
              </div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-400 bg-[#0B0E14] border border-[#1E2430] px-2.5 py-0.5 rounded-full">
                <Flame className="w-3 h-3" />
                12d streak
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div className="bg-[#0B0E14] border border-[#1E2430] p-4 rounded-xl flex flex-col gap-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-semibold text-indigo-300">Cloudflare Blog</span>
                  <span>2h ago · 6m read</span>
                </div>
                <h4 className="text-sm font-semibold text-white leading-snug">
                  Scaling Zero-Copy Packet Processing Across Global Edge PoPs
                </h4>
                <div className="flex gap-1.5 pt-1">
                  <span className="bg-[#12161F] border border-[#1E2430] text-slate-400 text-[10px] px-2 py-0.5 rounded-md">
                    #System Design
                  </span>
                  <span className="bg-[#12161F] border border-[#1E2430] text-slate-400 text-[10px] px-2 py-0.5 rounded-md">
                    #Backend
                  </span>
                </div>
              </div>

              <div className="bg-[#0B0E14] border border-[#1E2430] p-4 rounded-xl flex flex-col gap-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-semibold text-sky-300">IEEE Spectrum</span>
                  <span>5h ago · 4m read</span>
                </div>
                <h4 className="text-sm font-semibold text-white leading-snug">
                  Co-Packaged Silicon Photonics Breaks the Copper Interconnect Wall
                </h4>
                <div className="flex gap-1.5 pt-1">
                  <span className="bg-[#12161F] border border-[#1E2430] text-slate-400 text-[10px] px-2 py-0.5 rounded-md">
                    #Semiconductors
                  </span>
                </div>
              </div>

              <div className="bg-[#0B0E14]/70 border border-[#1E2430]/70 p-4 rounded-xl flex flex-col gap-1.5 opacity-75">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-semibold text-slate-300">NASA JPL News</span>
                  <span>8h ago · 5m read</span>
                </div>
                <h4 className="text-sm font-semibold text-slate-200 leading-snug">
                  Autonomous Navigation Updates for Deep-Space Exploration Probes
                </h4>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Features Section */}
      <section
        id="features"
        className="border-t border-b border-[#1E2430] bg-[#12161F]/40 py-16 md:py-24"
      >
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">
              Why CoreFeed
            </span>
            <h2 className="text-2xl md:text-3xl font-bold text-white mt-1.5">
              Built for focused technical reading
            </h2>
            <p className="text-sm text-slate-400 mt-2">
              Skip algorithmic outrage and clickbait. Read directly from primary engineering teams and research labs.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="bg-[#12161F] border border-[#1E2430] rounded-2xl p-5 flex flex-col gap-3 hover:border-slate-600/80 transition-colors"
                >
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-indigo-400" />
                  </div>
                  <h3 className="text-sm font-semibold text-white">{feature.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Disciplines Showcase */}
      <section id="disciplines" className="max-w-7xl mx-auto px-6 py-16 md:py-24 space-y-10">
        <div className="text-center max-w-xl mx-auto">
          <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">
            Broad Disciplines
          </span>
          <h2 className="text-2xl md:text-3xl font-bold text-white mt-1.5">
            Beyond mainstream web dev
          </h2>
          <p className="text-sm text-slate-400 mt-2">
            Customize your feed across software architecture and hard-science engineering domains.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {DISCIPLINES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-[#12161F] border border-[#1E2430] rounded-2xl p-5 flex flex-col gap-3 hover:border-indigo-500/40 transition-colors"
              >
                <div className="w-9 h-9 rounded-xl bg-[#0B0E14] border border-[#1E2430] flex items-center justify-center">
                  <Icon className="w-4 h-4 text-indigo-400" />
                </div>
                <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1E2430] py-8 px-6 text-center text-xs text-slate-500 mt-auto">
        <p>© 2026 CoreFeed. Curated engineering &amp; deep-tech reader.</p>
      </footer>
    </div>
  );
}
