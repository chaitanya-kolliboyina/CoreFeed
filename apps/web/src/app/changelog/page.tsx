import Link from "next/link";
import { ArrowLeft, Sparkles, Terminal } from "lucide-react";
import { PUBLIC_RELEASES, ChangeCategory } from "@/lib/releases";

function badgeStyle(category: ChangeCategory): string {
  if (category === "New") {
    return "bg-indigo-500/15 text-indigo-300 border-indigo-500/30";
  }
  if (category === "Improved") {
    return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
  }
  return "bg-amber-500/15 text-amber-300 border-amber-500/30";
}

export default function ChangelogPage() {
  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-[#1E2430] bg-[#0B0E14]/90 backdrop-blur-md px-6 py-3.5 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center">
              <Terminal className="w-4 h-4 text-indigo-400" />
            </div>
            <span className="text-sm font-bold tracking-wider uppercase text-white">
              CoreFeed
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Home
            </Link>
            <Link
              href="/feed"
              className="text-xs font-semibold text-white px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 transition-colors"
            >
              Open Feed
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl w-full mx-auto px-6 py-14 space-y-12 flex-1">
        <div className="space-y-3 border-b border-[#1E2430] pb-8">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" />
            Release Notes
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            CoreFeed Changelog
          </h1>
          <p className="text-sm text-slate-400 max-w-xl">
            New capabilities, improvements, and fixes shipped across CoreFeed versions.
          </p>
        </div>

        {/* Releases Timeline */}
        <div className="space-y-10">
          {PUBLIC_RELEASES.map((release) => (
            <article
              key={release.version}
              className="grid grid-cols-1 md:grid-cols-12 gap-6 pb-10 border-b border-[#1E2430]/70 last:border-b-0"
            >
              {/* Left version rail */}
              <div className="md:col-span-3 space-y-1.5">
                <span className="inline-block text-xs font-bold text-indigo-300 bg-indigo-500/10 border border-indigo-500/25 px-2.5 py-1 rounded-lg">
                  {release.version}
                </span>
                <p className="text-xs text-slate-500">{release.date}</p>
              </div>

              {/* Right release body */}
              <div className="md:col-span-9 bg-[#12161F] border border-[#1E2430] rounded-2xl p-6 space-y-4">
                <div className="space-y-1.5">
                  <h2 className="text-lg font-bold text-white">{release.title}</h2>
                  <p className="text-xs text-slate-400 leading-relaxed">{release.summary}</p>
                </div>

                <ul className="space-y-3 pt-2 border-t border-[#1E2430]/80">
                  {release.changes.map((change, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-xs leading-relaxed">
                      <span
                        className={`inline-flex items-center justify-center px-2 py-0.5 rounded-md border text-[10px] font-semibold flex-shrink-0 mt-0.5 w-16 ${badgeStyle(
                          change.category
                        )}`}
                      >
                        {change.category}
                      </span>
                      <span className="text-slate-300">{change.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </main>

      <footer className="border-t border-[#1E2430] py-8 px-6 text-center text-xs text-slate-500">
        <p>© 2026 CoreFeed. All rights reserved.</p>
      </footer>
    </div>
  );
}
