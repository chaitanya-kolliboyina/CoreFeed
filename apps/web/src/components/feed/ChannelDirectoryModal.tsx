"use client";

import { useState } from "react";
import { Check, ExternalLink, Plus, Search, X } from "lucide-react";
import { CompanySource } from "./types";

interface ChannelDirectoryModalProps {
  open: boolean;
  sources: CompanySource[];
  onClose: () => void;
  onToggleFollow: (sourceId: string) => void;
}

export default function ChannelDirectoryModal({
  open,
  sources,
  onClose,
  onToggleFollow,
}: ChannelDirectoryModalProps) {
  const [query, setQuery] = useState("");

  if (!open) return null;

  const filtered = sources.filter((source) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      source.name.toLowerCase().includes(q) ||
      source.tags.some((t) => t.label.toLowerCase().includes(q))
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#12161F] border border-[#1E2430] rounded-2xl w-full max-w-4xl max-h-[84vh] flex flex-col shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#1E2430] flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white">Explore Engineering Channels</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Follow company engineering blogs and research labs to boost their articles in your feed.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close directory"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3.5 bg-[#0B0E14] border-b border-[#1E2430]">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by company or field (e.g. Cloudflare, Semiconductors, NASA)..."
              className="w-full bg-[#12161F] border border-[#1E2430] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filtered.map((source) => (
            <div
              key={source.id}
              className="bg-[#0B0E14] border border-[#1E2430] rounded-xl p-4 flex flex-col justify-between gap-3.5 hover:border-slate-600/80 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-semibold text-white text-sm leading-snug">
                    {source.name}
                  </h4>
                  <a
                    href={source.siteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-500 hover:text-indigo-400 p-0.5"
                    aria-label={`Visit ${source.name}`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {source.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag.id}
                      className="text-[10px] text-slate-400 bg-[#12161F] border border-[#1E2430] px-2 py-0.5 rounded-md"
                    >
                      {tag.label}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onToggleFollow(source.id)}
                className={`w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                  source.isFollowed
                    ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-300 hover:bg-rose-500/10 hover:border-rose-500/30 hover:text-rose-300"
                    : "bg-[#181D29] border-[#252C3B] text-white hover:bg-indigo-600 hover:border-indigo-500"
                }`}
              >
                {source.isFollowed ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Following
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    Follow
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
