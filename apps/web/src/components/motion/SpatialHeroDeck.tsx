"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, ArrowDownLeft, ExternalLink, Layers } from "lucide-react";
import type { PublicPreviewPost } from "@/components/GuestReaderDrawer";
import { formatRelativeTime, getReadMinutes } from "@/components/feed/types";

interface SpatialHeroDeckProps {
  articles: PublicPreviewPost[];
  motionPaused: boolean;
  onSelectArticle: (post: PublicPreviewPost) => void;
}

type FocusMode = "default" | "timeline" | "signal";

export default function SpatialHeroDeck({
  articles,
  motionPaused,
  onSelectArticle,
}: SpatialHeroDeckProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [focusMode, setFocusMode] = useState<FocusMode>("default");
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ inside: false, rx: 4, ry: -7 });
  const pausedRef = useRef(motionPaused);

  useEffect(() => {
    pausedRef.current = motionPaused;
  }, [motionPaused]);

  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let t = 0;
    let curRx = 4;
    let curRy = -6;

    const loop = () => {
      if (pausedRef.current || prefersReduced) {
        rig.style.transform = "rotateX(2deg) rotateY(-3deg)";
      } else {
        t += 0.01;
        const targetRx = pointerRef.current.inside
          ? pointerRef.current.rx
          : Math.cos(t * 0.7) * 4 + 3.5;
        const targetRy = pointerRef.current.inside
          ? pointerRef.current.ry
          : Math.sin(t * 0.85) * 6.5 - 3.5;

        curRx += (targetRx - curRx) * 0.09;
        curRy += (targetRy - curRy) * 0.09;
        rig.style.transform = `rotateX(${curRx.toFixed(2)}deg) rotateY(${curRy.toFixed(2)}deg)`;
      }
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  if (articles.length === 0) return null;

  const lead = articles[activeIndex % articles.length];
  const nextItem = articles[(activeIndex + 1) % articles.length] || lead;
  const prevItem = articles[(activeIndex + 2) % articles.length] || lead;
  const isOpen = lead.source.contentPolicy === "open";

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    pointerRef.current = {
      inside: true,
      ry: nx * 16,
      rx: -ny * 12,
    };
  };

  const handleMouseLeave = () => {
    pointerRef.current.inside = false;
  };

  return (
    <div className="space-y-4">
      {/* Interactive 3D Layer Controls + Live Story Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="3D spatial layer focus"
          className="inline-flex items-center gap-1 p-1 rounded-full border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] backdrop-blur-md text-[11px]"
        >
          {(
            [
              ["default", "3D Deck"],
              ["timeline", "Timeline Layer"],
              ["signal", "Signal Layer"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFocusMode(id)}
              className={`px-3 py-1 rounded-full font-semibold transition-colors ${
                focusMode === id
                  ? "bg-slate-900 dark:bg-white text-white dark:text-slate-950"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {articles.length > 1 && (
          <div className="flex items-center gap-1.5">
            {articles.slice(0, 4).map((a, idx) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Preview live article ${idx + 1}: ${a.title}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === activeIndex
                    ? "w-6 bg-sky-500 dark:bg-sky-400"
                    : "w-1.5 bg-slate-300 dark:bg-white/20 hover:bg-slate-400 dark:hover:bg-white/40"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Multi-Plane 3D Spatial Viewport */}
      <div
        ref={viewportRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="spatial-viewport py-4 sm:px-3"
      >
        <div
          ref={rigRef}
          data-focus={focusMode}
          className="spatial-rig relative min-h-[340px]"
        >
          {/* Plane 1: Primary Live Article Intelligence Card */}
          <div
            onClick={() => onSelectArticle(lead)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelectArticle(lead);
              }
            }}
            className="spatial-plane-base obsidian-glass rounded-2xl p-6 space-y-4 cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-sky-500 dark:bg-sky-400 flex-shrink-0" />
                <span className="font-semibold text-slate-900 dark:text-white truncate">
                  {lead.source.name}
                </span>
                <span className="font-mono-meta text-[11px] px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/20 flex-shrink-0">
                  {isOpen ? "Open Access" : "Publisher Brief"}
                </span>
              </div>
              <span className="font-mono-meta text-[11px] text-slate-500 dark:text-slate-400 flex-shrink-0">
                {getReadMinutes(lead.wordCount)}
              </span>
            </div>

            <div key={lead.id} className="space-y-2.5 kinetic-enter">
              <h2 className="font-display-tight text-xl sm:text-[1.4rem] font-bold text-slate-950 dark:text-white leading-snug group-hover:text-sky-600 dark:group-hover:text-sky-300 transition-colors line-clamp-3">
                {lead.title}
              </h2>
              {lead.excerpt && (
                <p className="text-[13.5px] text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                  {lead.excerpt}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/80 dark:border-white/10 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                {lead.domains.slice(0, 2).map((d) => (
                  <span
                    key={d}
                    className="font-mono-meta text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300"
                  >
                    {d}
                  </span>
                ))}
              </div>
              <div className="inline-flex items-center gap-2">
                <span className="font-semibold text-sky-600 dark:text-sky-400 inline-flex items-center gap-1">
                  Open Brief
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
                <a
                  href={lead.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  aria-label={`Read original on ${lead.source.name}`}
                  className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Plane 2 (Z = +44px): Floating Live Signal & Vertical Card */}
          <div className="spatial-plane-top sm:absolute sm:-right-3 sm:-top-5 sm:w-60 mt-3 sm:mt-0 obsidian-glass rounded-xl p-3.5 space-y-2 pointer-events-none">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-mono-meta font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                <Layers className="w-3 h-3" />
                LIVE EDITION
              </span>
              <span className="font-mono-meta text-slate-500 dark:text-slate-400">
                {formatRelativeTime(lead.publishedAt)}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
              <div className="h-full w-[88%] rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 to-emerald-400" />
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
              Curated primary source ·{" "}
              <span className="text-slate-900 dark:text-slate-200 font-medium">
                {lead.domains[0] || "Engineering"}
              </span>
            </p>
          </div>

          {/* Plane 3 (Z = +58px): Floating Temporal Lineage Satellite */}
          <div
            onClick={() => onSelectArticle(nextItem)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelectArticle(nextItem);
              }
            }}
            className="spatial-plane-bottom sm:absolute sm:-left-3 sm:-bottom-5 sm:w-72 mt-3 sm:mt-0 obsidian-glass rounded-xl p-3.5 space-y-1.5 cursor-pointer hover:border-sky-400/50 transition-colors"
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-mono-meta font-semibold text-sky-600 dark:text-sky-400 inline-flex items-center gap-1">
                <ArrowUpRight className="w-3 h-3" />
                CONNECTED READING
              </span>
              <span className="font-mono-meta text-slate-500 dark:text-slate-400 truncate max-w-[110px]">
                {nextItem.source.name}
              </span>
            </div>
            <p className="font-display-tight text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
              {nextItem.title}
            </p>
            <div className="pt-1.5 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between text-[10px]">
              <span className="font-mono-meta text-amber-600 dark:text-amber-400 inline-flex items-center gap-1 truncate">
                <ArrowDownLeft className="w-3 h-3 flex-shrink-0" />
                <span className="truncate">{prevItem.source.name}</span>
              </span>
              <span className="font-mono-meta text-slate-500 dark:text-slate-400 flex-shrink-0">
                Timeline →
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
