import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-geist-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      colors: {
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
