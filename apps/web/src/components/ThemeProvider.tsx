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
  theme: "dark",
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
  const [theme, setThemeState] = useState<EditorialTheme>("dark");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        setThemeState(saved);
        applyThemeToDom(saved);
      } else {
        const isLight = !document.documentElement.classList.contains("dark");
        setThemeState(isLight ? "light" : "dark");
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
        aria-label={theme === "dark" ? "Switch to Studio Light mode" : "Switch to Obsidian Dark mode"}
        title={theme === "dark" ? "Switch to Studio Light" : "Switch to Obsidian Glass"}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] text-slate-700 dark:text-slate-300 hover:border-sky-500/50 text-xs font-medium backdrop-blur-md transition-colors"
      >
        {theme === "dark" ? (
          <Sun className="w-3.5 h-3.5 text-amber-400" />
        ) : (
          <Moon className="w-3.5 h-3.5 text-sky-600" />
        )}
        <span className="hidden sm:inline">{theme === "dark" ? "Studio" : "Obsidian"}</span>
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Theme selector"
      className="inline-flex items-center rounded-full border border-slate-200 dark:border-white/10 bg-slate-100/90 dark:bg-white/[0.04] p-0.5 text-[11px] font-semibold backdrop-blur-md"
    >
      <button
        type="button"
        onClick={() => setTheme("dark")}
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full transition-colors ${
          theme === "dark"
            ? "bg-white/12 text-white shadow-sm"
            : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        }`}
      >
        <Moon className="w-3 h-3 text-sky-400" />
        Obsidian
      </button>
      <button
        type="button"
        onClick={() => setTheme("light")}
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full transition-colors ${
          theme === "light"
            ? "bg-white text-slate-900 shadow-sm"
            : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        }`}
      >
        <Sun className="w-3 h-3 text-amber-500" />
        Studio
      </button>
    </div>
  );
}
