import { cn } from "@/lib/utils";

// Calm tints drawn from the scenes: navy, dusk violet, stone gold, terracotta,
// palm green. Each startup gets one from its name, so its tile never changes.
const TINTS = [
  { bg: "#152040", ink: "#e8dcc0" },
  { bg: "#2a2347", ink: "#f0dcae" },
  { bg: "#3a2f1c", ink: "#f5d58a" },
  { bg: "#3d221b", ink: "#f2c9a6" },
  { bg: "#1a2a26", ink: "#d9e6cf" },
  { bg: "#1f2b3f", ink: "#f3e3bd" },
];

/** Up to two letters: the first letters of the first two words, else the first two characters. */
export function initialsOf(name: string) {
  const words = name.trim().split(/[\s\-_.]+/u).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[1]].map((w) => [...w][0]) : [...(words[0] ?? "?")].slice(0, 2);
  return letters.join("").toUpperCase() || "?";
}

function tintOf(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return TINTS[h % TINTS.length];
}

/**
 * A square tile with the startup's initials, on a tint picked from its name
 * and a faint halftone dot texture that echoes the site's scenes. Decorative
 * (the name is always shown next to it), so it's hidden from assistive tech.
 */
export function Monogram({ name, size = "md", className }: { name: string; size?: "md" | "lg"; className?: string }) {
  const tint = tintOf(name);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-xl font-semibold tracking-tight ring-1 ring-inset ring-white/10",
        size === "lg" ? "h-16 w-16 text-2xl" : "h-11 w-11 text-base",
        className,
      )}
      style={{
        backgroundColor: tint.bg,
        color: tint.ink,
        backgroundImage: "radial-gradient(rgba(255,255,255,0.07) 0.9px, transparent 1.1px)",
        backgroundSize: "5px 5px",
      }}
    >
      {initialsOf(name)}
    </span>
  );
}
