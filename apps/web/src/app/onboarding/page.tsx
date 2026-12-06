"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Search, Terminal } from "lucide-react";

type Tag = {
  id: string;
  slug: string;
  label: string;
};

const SOFTWARE_SLUGS = new Set([
  "frontend",
  "backend",
  "system-design",
  "devops",
  "react",
  "ai-ml",
  "mobile",
  "security",
  "databases",
  "typescript",
  "rust",
  "web3",
]);

export default function OnboardingPage() {
  const [tags, setTags] = useState<Tag[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    async function loadTags() {
      try {
        const res = await fetch("/api/tags");
        if (res.ok) {
          const data = await res.json();
          setTags(data);
        }
      } catch (e) {
        console.error("Failed to load tags:", e);
      } finally {
        setLoading(false);
      }
    }
    loadTags();
  }, []);

  const toggleTag = (id: string) => {
    setSelectedTags((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tags;
    return tags.filter((t) => t.label.toLowerCase().includes(q));
  }, [tags, query]);

  const softwareTags = filtered.filter((t) => SOFTWARE_SLUGS.has(t.slug));
  const deepTechTags = filtered.filter((t) => !SOFTWARE_SLUGS.has(t.slug));

  const handleSubmit = async () => {
    if (selectedTags.length === 0 || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tags: selectedTags }),
      });

      if (res.ok) {
        window.location.href = "/feed";
        return;
      }

      setError("Could not save topics. Please try again.");
      setSubmitting(false);
    } catch {
      setError("Network error while saving topics.");
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0E14] flex items-center justify-center">
        <div className="w-7 h-7 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col items-center justify-center px-4 py-12">
      <div className="max-w-2xl w-full bg-[#12161F] border border-[#1E2430] rounded-2xl p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
              <Terminal className="w-4 h-4 text-indigo-400" />
            </div>
            <span className="text-sm font-bold tracking-wider uppercase text-slate-300">
              CoreFeed Setup
            </span>
          </div>
          <span className="text-xs font-medium text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 rounded-full">
            {selectedTags.length} selected
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Choose your topics
        </h1>
        <p className="text-sm text-slate-400 mt-1.5 mb-6">
          Pick the engineering and science domains you want ranked highest in your daily feed.
        </p>

        {/* Search Filter */}
        <div className="relative mb-6">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter topics (e.g. Semiconductors, Rust, AI)..."
            className="w-full bg-[#0B0E14] border border-[#1E2430] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        <div className="space-y-6 max-h-[48vh] overflow-y-auto pr-1">
          {softwareTags.length > 0 && (
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                Software, AI &amp; Systems
              </h2>
              <div className="flex flex-wrap gap-2">
                {softwareTags.map((tag) => {
                  const isSelected = selectedTags.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                        isSelected
                          ? "bg-indigo-500/15 border-indigo-500/50 text-indigo-200"
                          : "bg-[#0B0E14] border-[#1E2430] text-slate-300 hover:border-slate-600 hover:text-white"
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                      {tag.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {deepTechTags.length > 0 && (
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                Deep Tech, Hardware &amp; Science
              </h2>
              <div className="flex flex-wrap gap-2">
                {deepTechTags.map((tag) => {
                  const isSelected = selectedTags.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                        isSelected
                          ? "bg-indigo-500/15 border-indigo-500/50 text-indigo-200"
                          : "bg-[#0B0E14] border-[#1E2430] text-slate-300 hover:border-slate-600 hover:text-white"
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                      {tag.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {error && (
          <p className="text-xs text-red-400 mt-4">{error}</p>
        )}

        <div className="mt-7 pt-5 border-t border-[#1E2430] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="text-xs text-slate-400 hover:text-white transition-colors"
          >
            Back
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={selectedTags.length === 0 || submitting}
            className={`inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              selectedTags.length > 0 && !submitting
                ? "bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20"
                : "bg-[#181D29] text-slate-500 cursor-not-allowed"
            }`}
          >
            {submitting ? "Opening your feed..." : "Continue to Feed"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
