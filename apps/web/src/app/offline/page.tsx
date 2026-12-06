"use client";

import { RefreshCw, WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <main className="min-h-screen bg-[#0B0E14] text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-sm w-full bg-[#12161F] border border-[#1E2430] rounded-2xl p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto">
          <WifiOff className="w-6 h-6 text-indigo-400" />
        </div>
        <h1 className="text-lg font-bold text-white">You&apos;re offline</h1>
        <p className="text-xs text-slate-400 leading-relaxed">
          CoreFeed can&apos;t reach the server right now. Check your connection or make sure your host is online, then retry.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Try again
        </button>
      </div>
    </main>
  );
}
