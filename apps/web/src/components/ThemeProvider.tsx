"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export type EditorialTheme = "light" | "dark";

interface ThemeContextValue {
  theme: EditorialTheme;
  setTheme: (next: EditorialTheme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  setTheme: () => {},
  toggleTheme: () => {},
});

const STORAGE_KEY = "corefeed-editorial-theme";

function applyThemeToDom(next: EditorialTheme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (next === "dark") {
    root.classList.add("dark");
    root.style.colorScheme = "dark";
  } else {
    root.classList.remove("dark");
    root.style.colorScheme = "light";
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<EditorialTheme>("light");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        setThemeState(saved);
        applyThemeToDom(saved);
      } else {
        // Default to crisp Editorial Paper (light) so users can compare Paper vs Obsidian cleanly
        const isDark = document.documentElement.classList.contains("dark");
        setThemeState(isDark ? "dark" : "light");
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const setTheme = (next: EditorialTheme) => {
    setThemeState(next);
    applyThemeToDom(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage restrictions
    }
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useEditorialTheme() {
  return useContext(ThemeContext);
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useEditorialTheme();

  if (compact) {
    return (
      <button
        type="button"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        aria-label={theme === "dark" ? "Switch to Paper Light mode" : "Switch to Obsidian Dark mode"}
        title={theme === "dark" ? "Switch to Editorial Paper (Light)" : "Switch to Editorial Obsidian (Dark)"}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-[#242A36] bg-white dark:bg-[#151A22] text-stone-700 dark:text-slate-300 hover:border-teal-600/50 text-xs font-medium transition-colors"
      >
        {theme === "dark" ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-teal-700" />}
        <span className="hidden sm:inline">{theme === "dark" ? "Paper" : "Obsidian"}</span>
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Theme selector"
      className="inline-flex items-center rounded-lg border border-stone-200 dark:border-[#242A36] bg-stone-100/80 dark:bg-[#151A22] p-0.5 text-[11px] font-semibold"
    >
      <button
        type="button"
        onClick={() => setTheme("light")}
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
          theme === "light"
            ? "bg-white text-stone-900 shadow-sm"
            : "text-stone-500 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white"
        }`}
      >
        <Sun className="w-3 h-3 text-amber-600" />
        Paper
      </button>
      <button
        type="button"
        onClick={() => setTheme("dark")}
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
          theme === "dark"
            ? "bg-[#222936] text-slate-100 shadow-sm"
            : "text-stone-500 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white"
        }`}
      >
        <Moon className="w-3 h-3 text-teal-400" />
        Obsidian
      </button>
    </div>
  );
}
