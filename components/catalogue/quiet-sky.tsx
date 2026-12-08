"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getSkyView, subscribeSkyView, type SkyView } from "@/lib/sky-time";
import { cn } from "@/lib/utils";

// The catalogue's "quiet sky" (DESIGN.md §1.6): a static CSS dot grid that
// follows the site's day and night (lib/sky-time.ts) without a canvas, so the
// folders stay the focus. Night: faint navy dots on night paper, strongest at
// the top like the sky. Golden hour: warm amber dots on a warmer near-black,
// strongest low on the right where the sun sets on the other pages. Switching
// crossfades over a second (instantly with reduced motion). The grid itself
// never moves; only the layers' opacity changes.

type Layer = { paper: string; dots: React.CSSProperties };

const LAYERS: Record<SkyView, Layer> = {
  night: {
    paper: "#04060b",
    dots: {
      backgroundImage: "radial-gradient(circle at 1px 1px, rgb(104 122 182 / 0.2) 0.9px, transparent 1.4px)",
      backgroundSize: "8px 8px",
      maskImage: "radial-gradient(ellipse 120% 80% at 50% 0%, #000 30%, rgb(0 0 0 / 0.4) 70%, rgb(0 0 0 / 0.16) 100%)",
      WebkitMaskImage: "radial-gradient(ellipse 120% 80% at 50% 0%, #000 30%, rgb(0 0 0 / 0.4) 70%, rgb(0 0 0 / 0.16) 100%)",
    },
  },
  day: {
    paper: "#0a0806",
    dots: {
      backgroundImage: "radial-gradient(circle at 1px 1px, rgb(242 166 90 / 0.17) 0.9px, transparent 1.4px)",
      backgroundSize: "8px 8px",
      maskImage: "radial-gradient(ellipse 130% 80% at 72% 100%, #000 25%, rgb(0 0 0 / 0.4) 65%, rgb(0 0 0 / 0.14) 100%)",
      WebkitMaskImage: "radial-gradient(ellipse 130% 80% at 72% 100%, #000 25%, rgb(0 0 0 / 0.4) 65%, rgb(0 0 0 / 0.14) 100%)",
    },
  },
};

/**
 * A fixed layer behind the page (`fixed inset-0 -z-10`). Render it inside an
 * `isolate` wrapper (PageShell's). Decorative. The server renders night; the
 * browser switches to golden hour on its first frame if it's day at Stanford,
 * without a fade, then fades on later switches.
 */
export function QuietSky({ className }: { className?: string }) {
  const view = useSyncExternalStore(subscribeSkyView, getSkyView, () => "night" as SkyView);
  // Fade only after the first frame, so the first render doesn't animate.
  const [fades, setFades] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setFades(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div aria-hidden="true" data-sky={view} className={cn("pointer-events-none fixed inset-0 -z-10", className)}>
      {(Object.keys(LAYERS) as SkyView[]).map((key) => (
        <div
          key={key}
          className={cn(
            "absolute inset-0",
            fades && "transition-opacity duration-1000 ease-in-out motion-reduce:transition-none",
          )}
          style={{ backgroundColor: LAYERS[key].paper, opacity: view === key ? 1 : 0 }}
        >
          <div className="absolute inset-0" style={LAYERS[key].dots} />
        </div>
      ))}
    </div>
  );
}
