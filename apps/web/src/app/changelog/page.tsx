import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PUBLIC_RELEASES, ChangeCategory } from "@/lib/releases";
import { CoreFeedWordmark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeProvider";

function badgeStyle(category: ChangeCategory): string {
  if (category === "New") {
    return "bg-teal-600/10 text-teal-800 dark:text-teal-300 border-teal-700/20 dark:border-teal-400/30";
  }
  if (category === "Improved") {
    return "bg-emerald-600/10 text-emerald-800 dark:text-emerald-300 border-emerald-700/20 dark:border-emerald-400/30";
  }
  return "bg-amber-600/10 text-amber-800 dark:text-amber-300 border-amber-700/20 dark:border-amber-400/30";
}

export default function ChangelogPage() {
  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0E1116] text-stone-900 dark:text-slate-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-stone-200 dark:border-[#242B38] bg-[#FAF9F6]/95 dark:bg-[#0E1116]/95 backdrop-blur-md px-6 py-3.5 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <Link href="/">
            <CoreFeedWordmark />
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-slate-400 hover:text-stone-950 dark:hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Home
            </Link>
            <ThemeToggle compact />
            <Link
              href="/explore"
              className="text-xs font-semibold text-white px-3.5 py-1.5 rounded-lg bg-stone-900 dark:bg-teal-600 hover:bg-stone-800 dark:hover:bg-teal-500 transition-colors"
            >
              Live Feed
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl w-full mx-auto px-6 py-14 space-y-12 flex-1">
        <div className="space-y-3 border-b border-stone-200 dark:border-[#242B38] pb-8">
          <span className="inline-flex items-center text-[11px] font-bold uppercase tracking-widest text-teal-800 dark:text-teal-300 bg-teal-600/10 border border-teal-700/20 dark:border-teal-400/20 px-3 py-1 rounded-full">
            Release Notes
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-stone-950 dark:text-slate-50 tracking-tight">
            CoreFeed Changelog
          </h1>
          <p className="text-sm text-stone-600 dark:text-slate-400 max-w-xl">
            New capabilities, improvements, and fixes shipped across CoreFeed versions.
          </p>
        </div>

        {/* Releases Timeline */}
        <div className="space-y-10">
          {PUBLIC_RELEASES.map((release) => (
            <article
              key={release.version}
              className="grid grid-cols-1 md:grid-cols-12 gap-6 pb-10 border-b border-stone-200/80 dark:border-[#242B38]/70 last:border-b-0"
            >
              <div className="md:col-span-3 space-y-1.5">
                <span className="inline-block text-xs font-bold text-teal-800 dark:text-teal-300 bg-teal-600/10 border border-teal-700/20 dark:border-teal-400/25 px-2.5 py-1 rounded-lg">
                  {release.version}
                </span>
                <p className="text-xs text-stone-500 dark:text-slate-500">{release.date}</p>
              </div>

              <div className="md:col-span-9 bg-white dark:bg-[#151A22] border border-stone-200 dark:border-[#242B38] rounded-2xl p-6 space-y-4">
                <div className="space-y-1.5">
                  <h2 className="font-serif text-lg font-bold text-stone-950 dark:text-slate-100">
                    {release.title}
                  </h2>
                  <p className="text-xs text-stone-600 dark:text-slate-400 leading-relaxed">
                    {release.summary}
                  </p>
                </div>

                <ul className="space-y-3 pt-2 border-t border-stone-100 dark:border-[#1E2430]">
                  {release.changes.map((change, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-xs leading-relaxed">
                      <span
                        className={`inline-flex items-center justify-center px-2 py-0.5 rounded-md border text-[10px] font-semibold flex-shrink-0 mt-0.5 w-16 ${badgeStyle(
                          change.category
                        )}`}
                      >
                        {change.category}
                      </span>
                      <span className="text-stone-700 dark:text-slate-300">{change.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </main>

      <footer className="border-t border-stone-200 dark:border-[#242B38] py-8 px-6 text-center text-xs text-stone-500">
        <p>© 2026 CoreFeed. All rights reserved.</p>
      </footer>
    </div>
  );
}
