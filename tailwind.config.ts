import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

export default {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    // Class strings shared from lib/ (lib/fonts.ts, lib/layout.ts).
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // The faces by role (DESIGN.md §4). Schibsted Grotesk carries all titles,
      // headings, body, UI, and tabular numbers; IBM Plex Mono is strictly <= 13px
      // labels and metadata; Doto (`font-dots`) is strictly for the homepage hero
      // wordmark and the landing-page $2.7T readout (Schibsted on phones).
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
        dots: ["var(--font-doto)", "ui-monospace", "monospace"],
      },
      // Radii by material (DESIGN.md §5): paper surfaces are 2px, interactive controls are 6px.
      borderRadius: {
        paper: "2px",
        control: "6px",
      },
      boxShadow: {
        // Paper lifts only when laid over another surface (DESIGN.md §5).
        // Compact paper card on the muted sky backdrop (auth, onboarding, confirmation).
        card: "0 1px 1px rgb(2 3 8 / 0.28), 0 4px 12px -4px rgb(2 3 8 / 0.36), 0 28px 64px -24px rgb(2 3 8 / 0.72)",
        // Dossier record and modal dialogs laid over paper.
        sheet: "0 1px 2px rgb(28 27 25 / 0.06), 0 16px 40px -20px rgb(28 27 25 / 0.26)",
        // Dropdown menus, popovers, and toasts.
        menu: "0 1px 2px rgb(28 27 25 / 0.08), 0 12px 28px -12px rgb(28 27 25 / 0.30)",
        // Paper on the homepage's full scene (About panel, sign caption).
        scene: "0 24px 64px -24px rgb(0 0 0 / 0.6)",
      },
      transitionTimingFunction: {
        paper: "cubic-bezier(0.2, 0.7, 0.2, 1)",
        "paper-in": "cubic-bezier(0.4, 0, 1, 1)",
      },
      // Named step, because tailwindcss-animate's `duration-*` makes arbitrary
      // values like duration-[120ms] ambiguous (no rule is emitted).
      transitionDuration: {
        120: "120ms",
      },
      colors: {
        // Two surfaces: Scene & Paper (DESIGN.md §3). Paper tokens use RGB channels
        // in app/globals.css so Tailwind alpha modifiers work and day/night tints swap cleanly.
        paper: {
          DEFAULT: "rgb(var(--c-paper) / <alpha-value>)",
          board: "rgb(var(--c-paper-board) / <alpha-value>)",
          back: "rgb(var(--c-paper-back) / <alpha-value>)",
          sheet: "rgb(var(--c-paper-sheet) / <alpha-value>)",
          wash: "rgb(var(--c-paper-wash) / <alpha-value>)",
        },
        rule: {
          DEFAULT: "#CFCBC2",
          strong: "#B2ADA2",
        },
        field: "#767167",
        ink: {
          DEFAULT: "#1C1B19",
          hover: "#33312D",
          pressed: "#0E0D0C",
          2: "#48453F",
          3: "#605B53",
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
