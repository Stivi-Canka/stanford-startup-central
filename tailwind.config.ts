import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

export default {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    // Class strings shared from lib/ (lib/fonts.ts: the Doto and font-role classes).
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // The faces by role (DESIGN.md §3). Each page sets --font-sans and
      // --font-mono (app/globals.css): Schibsted Grotesk and IBM Plex Mono.
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
        dots: ["var(--font-doto)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        // Paper lifts only when it's laid on something (DESIGN.md §5).
        sheet: "0 1px 2px rgb(28 27 25 / 0.06), 0 24px 56px -24px rgb(28 27 25 / 0.35)",
        menu: "0 1px 2px rgb(28 27 25 / 0.08), 0 12px 28px -12px rgb(28 27 25 / 0.30)",
        // Paper on the homepage's scene (the About panel, the sign's caption).
        scene: "0 24px 64px -24px rgb(0 0 0 / 0.6)",
        // The page's sheet on the sky (DESIGN.md §5): a soft contact edge and a long, low falloff.
        page: "0 1px 1px rgb(2 3 8 / 0.28), 0 2px 6px -2px rgb(2 3 8 / 0.3), 0 24px 56px -24px rgb(2 3 8 / 0.7)",
      },
      transitionTimingFunction: {
        paper: "cubic-bezier(0.2, 0.7, 0.2, 1)",
        "paper-in": "cubic-bezier(0.4, 0, 1, 1)",
      },
      // A named step, because tailwindcss-animate's own `duration-*` makes
      // arbitrary values like duration-[120ms] ambiguous (no rule is emitted).
      // It also sets the menus' animation duration.
      transitionDuration: {
        120: "120ms",
      },
      colors: {
        // The Print (DESIGN.md §2): paper and ink, and gold as the one accent.
        paper: {
          DEFAULT: "rgb(var(--c-paper) / <alpha-value>)",
          board: "rgb(var(--c-paper-board) / <alpha-value>)",
          back: "rgb(var(--c-paper-back) / <alpha-value>)",
          sheet: "rgb(var(--c-paper-sheet) / <alpha-value>)",
          wash: "rgb(var(--c-paper-wash) / <alpha-value>)",
        },
        rule: {
          DEFAULT: "#D3CFC7",
          strong: "#B7B2A9",
        },
        field: "#7A756C",
        ink: {
          DEFAULT: "#1C1B19",
          2: "#56524B",
          3: "#625D55",
        },
        gold: {
          DEFAULT: "#D6AF4D",
          ink: "#7A5A12",
        },
        danger: "#A3301E",
        ok: "#3D6B3A",
      },
    },
  },
  plugins: [tailwindcssAnimate],
} satisfies Config;
