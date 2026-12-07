import { cn } from "@/lib/utils";

// A quiet, static backdrop: near-black with a fine, regular grid of faint dots,
// like a halftone with nothing drawn on it. Pure CSS (no canvas, no JS, no
// animation) and the same by day and night, so the content stays the focus.

/** The page colour behind the dots: a neutral near-black, not navy. */
export const DOT_BACKGROUND_COLOR = "#060607";

const DOTS: React.CSSProperties = {
  // One soft ~1px dot per 7px cell, anchored at a whole pixel so it stays crisp.
  backgroundImage: "radial-gradient(circle at 1px 1px, rgb(255 255 255 / 0.085) 0.9px, transparent 1.4px)",
  backgroundSize: "7px 7px",
  // Full strength near the top, easing off toward the sides and the bottom.
  maskImage: "radial-gradient(ellipse 120% 85% at 50% 0%, #000 35%, rgb(0 0 0 / 0.3) 75%, rgb(0 0 0 / 0.12) 100%)",
  WebkitMaskImage: "radial-gradient(ellipse 120% 85% at 50% 0%, #000 35%, rgb(0 0 0 / 0.3) 75%, rgb(0 0 0 / 0.12) 100%)",
};

/**
 * A fixed layer behind the page (`fixed inset-0 -z-10`), so it never scrolls or
 * repaints on phones. Place it inside an `isolate` wrapper, like PageShell's.
 */
export function DotBackground({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none fixed inset-0 -z-10", className)}
      style={{ backgroundColor: DOT_BACKGROUND_COLOR }}
    >
      <div className="absolute inset-0" style={DOTS} />
    </div>
  );
}
