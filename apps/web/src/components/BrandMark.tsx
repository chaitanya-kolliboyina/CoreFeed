import React from "react";

interface BrandMarkProps {
  className?: string;
}

/**
 * CoreFeed universal scientific & engineering geometric mark:
 * precision aperture arcs representing signal convergence across disciplines.
 * Replaces the generic software terminal (>_) icon.
 */
export function CoreFeedMark({ className = "w-5 h-5" }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Outer precision open ring (C-form orbital) */}
      <path
        d="M24.2 10.4A10 10 0 1 0 24.2 21.6"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Inner converging signal arc */}
      <path
        d="M20.4 12.9A5.4 5.4 0 1 0 20.4 19.1"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Focal core node (amber/teal signal) */}
      <circle cx="16.5" cy="16" r="2.4" fill="#0D9488" />
      <circle cx="25.5" cy="16" r="1.7" fill="#D97706" />
    </svg>
  );
}

export function CoreFeedWordmark({
  size = "md",
  showText = true,
}: {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
}) {
  const boxSize =
    size === "lg" ? "w-11 h-11 rounded-xl" : size === "sm" ? "w-7 h-7 rounded-lg" : "w-8 h-8 rounded-lg";
  const iconSize = size === "lg" ? "w-6 h-6" : size === "sm" ? "w-4 h-4" : "w-5 h-5";

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`${boxSize} bg-teal-600/10 dark:bg-teal-400/10 border border-teal-700/20 dark:border-teal-400/25 text-slate-900 dark:text-slate-100 flex items-center justify-center flex-shrink-0`}
      >
        <CoreFeedMark className={iconSize} />
      </span>
      {showText && (
        <span className="font-bold text-[15px] tracking-tight text-slate-900 dark:text-slate-100">
          CoreFeed
        </span>
      )}
    </span>
  );
}
