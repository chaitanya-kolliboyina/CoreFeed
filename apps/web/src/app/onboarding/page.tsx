"use client";

import { useState, useEffect, useMemo } from "react";
import { ArrowLeft, ArrowRight, Check, GraduationCap, Search, Sparkles } from "lucide-react";
import { CoreFeedMark } from "@/components/BrandMark";
import { PILLARS } from "@repo/db/taxonomy";

type Tag = {
  id: string;
  slug: string;
  label: string;
  pillar: string;
  domain: string;
};

export default function OnboardingPage() {
  const [tags, setTags] = useState<Tag[]>([]);
  const [step, setStep] = useState<1 | 2>(1);
  const [activePillar, setActivePillar] = useState<string>("All");
  const [coreTags, setCoreTags] = useState<string[]>([]);
  const [learningTags, setLearningTags] = useState<string[]>([]);
  const [dailyGoal, setDailyGoal] = useState<number>(3);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/tags");
        if (res.ok) {
          setTags(await res.json());
        }
      } catch (e) {
        console.error("Failed to load tags:", e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const toggleCore = (id: string) => {
    setCoreTags((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const toggleLearning = (id: string) => {
    setLearningTags((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const filteredGrouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const visible = tags.filter((t) => {
      if (activePillar !== "All" && t.pillar !== activePillar) return false;
      if (!q) return true;
      return (
        t.label.toLowerCase().includes(q) ||
        t.domain.toLowerCase().includes(q) ||
        t.pillar.toLowerCase().includes(q)
      );
    });

    const byDomain = new Map<string, Tag[]>();
    for (const tag of visible) {
      const list = byDomain.get(tag.domain) || [];
      list.push(tag);
      byDomain.set(tag.domain, list);
    }
    return Array.from(byDomain.entries());
  }, [tags, activePillar, query]);

  const handleSubmit = async () => {
    if (coreTags.length === 0 && learningTags.length === 0) return;
    if (submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ coreTags, learningTags, dailyGoal }),
      });

      if (res.ok) {
        window.location.href = "/feed";
        return;
      }

      setError("Could not save your learning profile. Please try again.");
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

  const activeSelection = step === 1 ? coreTags : learningTags;
  const toggleActive = step === 1 ? toggleCore : toggleLearning;

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col items-center justify-center px-4 py-10">
      <div className="max-w-3xl w-full bg-[#12161F] border border-[#1E2430] rounded-2xl p-6 sm:p-8 shadow-2xl">
        {/* Top Stepper */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-teal-600/10 border border-teal-500/25 text-slate-100 flex items-center justify-center">
              {step === 1 ? (
                <CoreFeedMark className="w-5 h-5" />
              ) : (
                <GraduationCap className="w-4 h-4 text-emerald-400" />
              )}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Step {step} of 2
              </p>
              <p className="text-xs font-medium text-slate-300">
                {step === 1 ? "Current Industry (Stay Sharp)" : "Next Skills (AI-Era Resilience)"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 rounded-full">
              {coreTags.length} Core
            </span>
            <span className="text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
              {learningTags.length} Learning
            </span>
          </div>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          {step === 1
            ? "What is your current industry or core focus?"
            : "What new fields do you want to learn next?"}
        </h1>
        <p className="text-sm text-slate-400 mt-1.5 mb-5">
          {step === 1
            ? "Select topics you work in today so CoreFeed keeps you effortlessly up to date."
            : "Pick skills and fields you want to grow into next (e.g. AI Hosting, VLSI, Energy Grid, Dairy/BioTech, Neuroscience). CoreFeed shapes your daily briefing around helping you master them."}
        </p>

        {/* Pillar Filters + Search */}
        <div className="space-y-3 mb-5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search across all 20 domains (e.g. VLSI, RecSys, Petrochemical, Dairy, Neuro, Math)..."
              className="w-full bg-[#0B0E14] border border-[#1E2430] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["All", ...PILLARS].map((pillar) => (
              <button
                key={pillar}
                type="button"
                onClick={() => setActivePillar(pillar)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                  activePillar === pillar
                    ? "bg-indigo-600 border-indigo-500 text-white"
                    : "bg-[#0B0E14] border-[#1E2430] text-slate-400 hover:text-white"
                }`}
              >
                {pillar}
              </button>
            ))}
          </div>
        </div>

        {/* Grouped Domain Topic Picker */}
        <div className="space-y-5 max-h-[42vh] overflow-y-auto pr-1">
          {filteredGrouped.map(([domainName, domainTags]) => (
            <div key={domainName}>
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                {domainName}
              </h2>
              <div className="flex flex-wrap gap-2">
                {domainTags.map((tag) => {
                  const isSelected = activeSelection.includes(tag.id);
                  const isCoreInStep2 = step === 2 && coreTags.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleActive(tag.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                        isSelected
                          ? step === 1
                            ? "bg-indigo-500/15 border-indigo-500/50 text-indigo-200"
                            : "bg-emerald-500/15 border-emerald-500/50 text-emerald-200"
                          : "bg-[#0B0E14] border-[#1E2430] text-slate-300 hover:border-slate-600 hover:text-white"
                      }`}
                    >
                      {isSelected && (
                        <Check
                          className={`w-3.5 h-3.5 ${
                            step === 1 ? "text-indigo-400" : "text-emerald-400"
                          }`}
                        />
                      )}
                      <span>{tag.label}</span>
                      {isCoreInStep2 && !isSelected && (
                        <span className="text-[9px] text-indigo-400 ml-0.5">(Core)</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Daily Goal selector on Step 2 */}
        {step === 2 && (
          <div className="mt-5 pt-4 border-t border-[#1E2430] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <span>Daily learning goal (anti-doomscroll target):</span>
            </div>
            <div className="inline-flex gap-1.5">
              {[3, 5, 8].map((goal) => (
                <button
                  key={goal}
                  type="button"
                  onClick={() => setDailyGoal(goal)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    dailyGoal === goal
                      ? "bg-indigo-600 border-indigo-500 text-white"
                      : "bg-[#0B0E14] border-[#1E2430] text-slate-400 hover:text-white"
                  }`}
                >
                  {goal} / day
                </button>
              ))}
            </div>
          </div>
        )}

        {error && <p className="text-xs text-rose-400 mt-4">{error}</p>}

        {/* Footer Controls */}
        <div className="mt-6 pt-5 border-t border-[#1E2430] flex items-center justify-between gap-4">
          {step === 1 ? (
            <span className="text-xs text-slate-500">
              Pick at least 1 core topic to continue
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setQuery("");
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Core Industry
            </button>
          )}

          {step === 1 ? (
            <button
              type="button"
              onClick={() => {
                setStep(2);
                setQuery("");
                setActivePillar("All");
              }}
              disabled={coreTags.length === 0}
              className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                coreTags.length > 0
                  ? "bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20"
                  : "bg-[#181D29] text-slate-500 cursor-not-allowed"
              }`}
            >
              Next: Skills to Learn
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={(coreTags.length === 0 && learningTags.length === 0) || submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20 transition-all disabled:opacity-50"
            >
              {submitting ? "Building your feed..." : "Enter CoreFeed"}
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
