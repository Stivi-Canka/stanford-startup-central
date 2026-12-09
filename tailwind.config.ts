import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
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
        scene: "0 24px 64px -24px rgb(0 0 0 / 0.6)",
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
          DEFAULT: "#E9E7E2",
          board: "#F3F1EC",
          back: "#E6E2DA",
          sheet: "#FFFFFF",
          wash: "#F1EFEA",
        },
        rule: {
          DEFAULT: "#D3CFC7",
          strong: "#B7B2A9",
        },
        field: "#827D74",
        ink: {
          DEFAULT: "#1C1B19",
          2: "#56524B",
          3: "#6B665E",
        },
        gold: {
          DEFAULT: "#D6AF4D",
          ink: "#7A5A12",
        },
        danger: "#A3301E",
        ok: "#3D6B3A",
        // Marketing system (DESIGN.md §1): the halftone scenes' palette.
        site: {
          ink: "#04060b",
          "ink-day": "#05060c",
          navy: "#121729",
          card: "#070a12",
          stone: "#efe6d2",
          sand: "#d9c3a0",
          gold: "#fde68a",
          mosaic: "#e8c062",
          slate: "#8a93a6",
          amber: "#f2a65a",
        },
        // App system (DESIGN.md §2): graphite ASCII, the same by day and night.
        app: {
          // The Archive palette (components/archive/tokens.ts). Pressboard
          // surfaces; muted and faint pass AA on the panels and on the
          // background (faint #a7aebe: 6.9:1 on surface, 5.1:1 on the background).
          bg: "#151b2b",
          surface: "#1c2438",
          raised: "#232c44",
          line: "#2c3550",
          "line-strong": "#4a5470",
          field: "#7d869b",
          text: "#efe6d2",
          muted: "#c9c3b6",
          faint: "#a7aebe",
          gold: "#e8c062",
          "gold-ink": "#1a1c22",
          danger: "#f0958a",
          ok: "#a9c7a4",
        },
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        chart: {
          "1": "hsl(var(--chart-1))",
          "2": "hsl(var(--chart-2))",
          "3": "hsl(var(--chart-3))",
          "4": "hsl(var(--chart-4))",
          "5": "hsl(var(--chart-5))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [tailwindcssAnimate],
} satisfies Config;
