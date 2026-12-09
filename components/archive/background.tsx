"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getSkyView, subscribeSkyView, type SkyView } from "@/lib/sky-time";
import { cn } from "@/lib/utils";
import { AR } from "./tokens";

// The Archive background, shared by the catalogue, the dossier page and both
// dashboards: a muted, dusky slate-blue dot field with a hint of warm
// sandstone, a large, very faint Hoover Tower on the left and a few vague
// shapes (the Dish's ring, a run of arcade arches). Quiet and see-through, so
// the folders and panels are the focus. It follows Stanford's day and night
// (lib/sky-time.ts): a cooler night tint, a warmer dusk by day, crossfading
// over a second (instantly with reduced motion). Nothing moves.
//
// Text straight on it uses AR.onBg / AR.onBgMuted (AA on both tints).

type Tint = { base: string; dots: string; warm: string; shape: string };

const TINTS: Record<SkyView, Tint> = {
  night: {
    base: AR.bgNight,
    dots: "rgb(176 190 222 / 0.13)",
    warm: "rgb(217 195 160 / 0.07)",
    shape: "#c9d2e6",
  },
  day: {
    base: AR.bgDay,
    dots: "rgb(232 196 150 / 0.12)",
    warm: "rgb(236 186 120 / 0.11)",
    shape: "#e9d3b0",
  },
};

/** Hoover Tower, as a silhouette in a 200 x 1000 box: base, shaft, belfry, dome and lantern. */
const HOOVER =
  "M0 1000V860h20v-40h30V330h-6v-20h10v-24h-8v-16h12V196h-6v-14h10c4-42 26-74 38-84V70h-4V58h4V20l2-20 2 20v38h4v12h-4v28c12 10 34 42 38 84h10v14h-6v74h12v16h-8v24h10v20h-6v490h30v40h20v140Z" +
  // The belfry's three arched openings, cut out.
  "M70 286v-62a7 7 0 0 1 14 0v62Zm23 0v-62a7 7 0 0 1 14 0v62Zm23 0v-62a7 7 0 0 1 14 0v62Z";

/** A run of arcade arches, 6 bays, in a 600 x 140 box. */
const ARCADE = Array.from({ length: 6 }, (_, i) => {
  const x = i * 100;
  return `M${x} 140V60h10a40 40 0 0 1 80 0h10v80h-14V70a26 26 0 0 0-72 0v70Z`;
}).join("") + "M0 40h600v12H0Z";

function Layer({ tint, visible, fades }: { tint: Tint; visible: boolean; fades: boolean }) {
  const dotField: React.CSSProperties = {
    backgroundImage: `radial-gradient(circle at 1.5px 1.5px, ${tint.dots} 1px, transparent 1.6px)`,
    backgroundSize: "7px 7px",
    maskImage: "linear-gradient(to bottom, #000 0%, rgb(0 0 0 / 0.55) 60%, rgb(0 0 0 / 0.8) 100%)",
    WebkitMaskImage: "linear-gradient(to bottom, #000 0%, rgb(0 0 0 / 0.55) 60%, rgb(0 0 0 / 0.8) 100%)",
  };
  return (
    <div
      className={cn("absolute inset-0", fades && "transition-opacity duration-1000 ease-in-out motion-reduce:transition-none")}
      style={{ backgroundColor: tint.base, opacity: visible ? 1 : 0 }}
    >
      {/* The warm sandstone hint, low on the right, and a cool lift at the top. */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(ellipse 70% 55% at 85% 100%, ${tint.warm}, transparent 70%), radial-gradient(ellipse 90% 50% at 30% 0%, rgb(255 255 255 / 0.035), transparent 70%)`,
        }}
      />
      <div className="absolute inset-0" style={dotField} />
    </div>
  );
}

/**
 * A fixed layer behind the page (`fixed inset-0 -z-10`); render it inside an
 * `isolate` wrapper. Decorative. The server renders night; the browser
 * switches to day on its first frame if it's day at Stanford, without a fade.
 */
export function ArchiveBackground({ className }: { className?: string }) {
  const view = useSyncExternalStore(subscribeSkyView, getSkyView, () => "night" as SkyView);
  const [fades, setFades] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setFades(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const tint = TINTS[view];

  return (
    <div aria-hidden="true" data-sky={view} className={cn("pointer-events-none fixed inset-0 -z-10 overflow-hidden", className)}>
      {(Object.keys(TINTS) as SkyView[]).map((key) => (
        <Layer key={key} tint={TINTS[key]} visible={view === key} fades={fades} />
      ))}

      {/* The shapes: drawn in dots (an SVG pattern), very faint, softened. */}
      <svg className="absolute h-0 w-0" focusable="false">
        <defs>
          <pattern id="archive-dots" width="7" height="7" patternUnits="userSpaceOnUse">
            <circle cx="3.5" cy="3.5" r="1.7" fill={tint.shape} />
          </pattern>
        </defs>
      </svg>
      <svg
        viewBox="0 0 200 1000"
        preserveAspectRatio="xMidYMax meet"
        className="absolute bottom-0 left-[3vw] h-[88vh] w-auto opacity-[0.075] blur-[0.5px] max-sm:left-[-10vw] max-sm:opacity-[0.05]"
        focusable="false"
      >
        <path d={HOOVER} fill="url(#archive-dots)" fillRule="evenodd" />
      </svg>
      <svg viewBox="0 0 200 200" className="absolute -right-[8vw] top-[6vh] h-[46vh] w-auto opacity-[0.05] blur-[1px]" focusable="false">
        <circle cx="100" cy="100" r="86" fill="none" stroke="url(#archive-dots)" strokeWidth="18" />
      </svg>
      <svg
        viewBox="0 0 600 140"
        preserveAspectRatio="xMaxYMax meet"
        className="absolute bottom-0 right-0 h-[18vh] w-auto opacity-[0.05] blur-[1px] max-sm:hidden"
        focusable="false"
      >
        <path d={ARCADE} fill="url(#archive-dots)" fillRule="evenodd" />
      </svg>
    </div>
  );
}
