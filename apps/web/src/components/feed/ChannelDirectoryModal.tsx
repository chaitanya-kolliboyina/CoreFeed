"use client";

import { useState } from "react";
import { Check, ExternalLink, Globe2, Plus, Rss, Search, X } from "lucide-react";
import { CompanySource } from "./types";

interface ChannelDirectoryModalProps {
  open: boolean;
  sources: CompanySource[];
  onClose: () => void;
  onToggleFollow: (sourceId: string) => void;
  onSourceSubmitted: (source: CompanySource) => void;
}

const REGIONS = ["All", "India", "China & Asia", "Europe", "US", "Global"];

export default function ChannelDirectoryModal({
  open,
  sources,
  onClose,
  onToggleFollow,
  onSourceSubmitted,
}: ChannelDirectoryModalProps) {
  const [query, setQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState("All");
  const [showSubmit, setShowSubmit] = useState(false);

  // Submit custom RSS feed state
  const [newName, setNewName] = useState("");
  const [newFeedUrl, setNewFeedUrl] = useState("");
  const [newRegion, setNewRegion] = useState("Global");
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  if (!open) return null;

  const filtered = sources.filter((source) => {
    if (regionFilter !== "All" && (source.region || "Global") !== regionFilter) {
      return false;
    }
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      source.name.toLowerCase().includes(q) ||
      (source.region || "").toLowerCase().includes(q) ||
      source.tags.some(
        (t) =>
          t.label.toLowerCase().includes(q) ||
          (t.domain || "").toLowerCase().includes(q)
      )
    );
  });

  const handleSubmitFeed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newFeedUrl.trim() || submitting) return;

    setSubmitting(true);
    setSubmitMsg(null);
    try {
      const res = await fetch("/api/sources/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          feedUrl: newFeedUrl.trim(),
          region: newRegion,
        }),
      });
      const data = await res.json();
      if (res.ok && data.source) {
        onSourceSubmitted(data.source);
        setSubmitMsg({
          type: "ok",
          text: `Verified & added ${data.source.name} (${data.ingestedCount} articles pulled).`,
        });
        setNewName("");
        setNewFeedUrl("");
      } else {
        setSubmitMsg({ type: "err", text: data.error || "Could not validate feed URL." });
      }
    } catch {
      setSubmitMsg({ type: "err", text: "Network error while validating feed." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#12161F] border border-[#1E2430] rounded-2xl w-full max-w-4xl max-h-[86vh] flex flex-col shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#1E2430] flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-white">Global Channels Directory</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Follow verified blogs &amp; journals across US, India, China &amp; Asia, Europe, and all 20 domains — or add your own RSS feed.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSubmit((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/25 text-xs font-semibold transition-colors"
            >
              <Rss className="w-3.5 h-3.5" />
              {showSubmit ? "Hide Submit" : "+ Add RSS Feed"}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close directory"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* User Submit Any Global Feed Form */}
        {showSubmit && (
          <form
            onSubmit={handleSubmitFeed}
            className="px-6 py-4 bg-[#0B0E14] border-b border-[#1E2430] space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Publication / Company name (e.g. Sarvam AI Blog)"
                className="sm:col-span-4 bg-[#12161F] border border-[#1E2430] rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <input
                type="url"
                value={newFeedUrl}
                onChange={(e) => setNewFeedUrl(e.target.value)}
                placeholder="https://example.com/rss.xml or /feed"
                className="sm:col-span-5 bg-[#12161F] border border-[#1E2430] rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <select
                value={newRegion}
                onChange={(e) => setNewRegion(e.target.value)}
                className="sm:col-span-3 bg-[#12161F] border border-[#1E2430] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                {REGIONS.filter((r) => r !== "All").map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center justify-between gap-3">
              {submitMsg ? (
                <p
                  className={`text-xs ${
                    submitMsg.type === "ok" ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {submitMsg.text}
                </p>
              ) : (
                <span className="text-[11px] text-slate-500">
                  Validated live over HTTP and auto-classified across all 20 domains.
                </span>
              )}
              <button
                type="submit"
                disabled={submitting || !newName.trim() || !newFeedUrl.trim()}
                className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold transition-colors"
              >
                {submitting ? "Validating..." : "Validate & Add"}
              </button>
            </div>
          </form>
        )}

        {/* Search + Region Filter */}
        <div className="px-6 py-3.5 bg-[#0B0E14] border-b border-[#1E2430] space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by company, region, or domain (e.g. Zerodha, Qwen, Dairy, VLSI, Petrochem)..."
              className="w-full bg-[#12161F] border border-[#1E2430] rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Globe2 className="w-3.5 h-3.5 text-slate-500 mr-1" />
            {REGIONS.map((region) => (
              <button
                key={region}
                type="button"
                onClick={() => setRegionFilter(region)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                  regionFilter === region
                    ? "bg-indigo-600 border-indigo-500 text-white"
                    : "bg-[#12161F] border-[#1E2430] text-slate-400 hover:text-white"
                }`}
              >
                {region}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filtered.map((source) => (
            <div
              key={source.id}
              className="bg-[#0B0E14] border border-[#1E2430] rounded-xl p-4 flex flex-col justify-between gap-3.5 hover:border-slate-600/80 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-semibold text-white text-sm leading-snug truncate">
                      {source.name}
                    </h4>
                    <span className="text-[10px] text-slate-500">{source.region || "Global"}</span>
                  </div>
                  <a
                    href={source.siteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-500 hover:text-indigo-400 p-0.5 flex-shrink-0"
                    aria-label={`Visit ${source.name}`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {source.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag.id}
                      className="text-[10px] text-slate-400 bg-[#12161F] border border-[#1E2430] px-2 py-0.5 rounded-md truncate max-w-[140px]"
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
