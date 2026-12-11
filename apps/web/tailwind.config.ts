import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: [
          '"Iowan Old Style"',
          '"Palatino Linotype"',
          "Palatino",
          "Georgia",
          "Cambria",
          '"Times New Roman"',
          "serif",
        ],
      },
      colors: {
        canvas: "var(--cf-canvas)",
        surface: "var(--cf-surface)",
        elevated: "var(--cf-elevated)",
        borderline: "var(--cf-border)",
        ink: "var(--cf-ink)",
        muted: "var(--cf-muted)",
      },
    },
  },
  plugins: [],
};
export default config;
