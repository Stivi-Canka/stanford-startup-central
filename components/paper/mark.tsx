import Image from "next/image";
import { emblemDots } from "./emblem-dots";
import { logoUrl } from "@/lib/logos";
import { cn } from "@/lib/utils";

// A startup's mark (DESIGN.md §6.11): its uploaded logo, crisp in a plain
// white 2px tile with a hairline ring and shadow, or its emblem, a
// mirror-symmetric halftone drawn from its id in ink and gold. Square, `size`
// px. LogoWash lays a soft, decorative wash of the same mark behind it on a
// folder cover or the dossier's head. Pure markup, no client JS.

const VIEW = 110; // emblemDots draws on an 11 x 11 grid of 10-unit cells

export type StartupMarkProps = {
  /** The startup's id: the seed of its emblem. */
  id: string;
  /** For the logo's alt text. */
  name: string;
  /** Storage path of the uploaded logo (startups.logo_path), if any. */
  logoPath?: string | null;
  /** A direct image URL instead of a storage path (previews of a file being uploaded). */
  src?: string | null;
  /** Side length in CSS px: 72 on folders, 88 in the dossier, 40 in lists. */
  size?: number;
  /** Load the logo first (a known above-the-fold logo: the first row, the dossier). */
  preload?: boolean;
  /** The name is printed right beside the mark: give the logo an empty alt. */
  decorative?: boolean;
  className?: string;
};

/** The tile: plain white stock, 2px radius, a hairline shadow under it. */
const TILE =
  "relative inline-block shrink-0 overflow-hidden rounded-paper bg-white shadow-[0_1px_2px_rgb(28_27_25/0.08)]";
/** The tile's 1px rule edge, drawn over the content so a full-bleed logo can't cover it. */
const EDGE = (
  <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-paper ring-1 ring-inset ring-rule" />
);

/** Images from a file being uploaded skip the optimizer. */
const isLocal = (url: string) => url.startsWith("data:") || url.startsWith("blob:");

export function StartupMark({
  id,
  name,
  logoPath,
  src,
  size = 72,
  preload,
  decorative,
  className,
}: StartupMarkProps) {
  const url = src ?? logoUrl(logoPath);
  const first = preload;
  if (url) {
    return (
      <span aria-hidden={decorative || undefined} className={cn(TILE, className)} style={{ width: size, height: size }}>
        <Image
          src={url}
          alt={decorative ? "" : `${name} logo`}
          fill
          sizes={`${size}px`}
          {...(first ? { preload: true, loading: "eager" as const, fetchPriority: "high" as const } : {})}
          unoptimized={isLocal(url)}
          className="object-contain p-[14%]"
        />
        {EDGE}
      </span>
    );
  }

  // Small marks drop the finest dots (they'd render as specks), and no dot is
  // drawn under 0.75 CSS px radius.
  const unitsPerPx = (VIEW + 8) / size;
  const minR = 0.75 * unitsPerPx;
  const dots = emblemDots(id).dots.filter((d) => size >= 56 || d.r > 1.5);
  return (
    <span aria-hidden="true" className={cn(TILE, className)} style={{ width: size, height: size }}>
      <svg viewBox={`-4 -4 ${VIEW + 8} ${VIEW + 8}`} className="block h-full w-full" focusable="false">
        {dots.map((d, i) => (
          <circle
            key={i}
            cx={d.x}
            cy={d.y}
            r={Math.max(d.r, minR)}
            fill={d.accent ? "var(--gold)" : "var(--ink)"}
            fillOpacity={d.accent ? 1 : 0.88}
          />
        ))}
      </svg>
      {EDGE}
    </span>
  );
}

/**
 * The wash's mask: strong at the top left, half by 35% of the width and gone
 * by 70%, intersected with a fade downward, so it never reaches the text below
 * the mark.
 */
const WASH_MASK =
  "linear-gradient(90deg, #000 0%, rgb(0 0 0 / 0.55) 30%, transparent 78%), linear-gradient(180deg, #000 0%, rgb(0 0 0 / 0.7) 45%, transparent 100%)";
const WASH_STYLE: React.CSSProperties = {
  WebkitMaskImage: WASH_MASK,
  maskImage: WASH_MASK,
  WebkitMaskComposite: "source-in",
  maskComposite: "intersect",
};

export type LogoWashProps = Pick<StartupMarkProps, "logoPath" | "src"> & {
  /** The mark's `sizes` (`${size}px`), so the wash reuses the mark's image request. */
  markSize: number;
  /** "folder": a cover's top left; "dossier": a quieter wash for the record's head. */
  tone?: "folder" | "dossier";
  /** Position and size of the layer (default: the full width, the top 116px). */
  className?: string;
};

/**
 * A soft wash of the startup's logo across the top left of a surface: the logo
 * enlarged, blurred into colour and faded out left to right and downwards, so
 * the crisp tile seems to glow into the stock. Startups without a logo get no
 * wash (their halftone emblem stands on its own). Decorative and behind the
 * content: render it first inside a positioned parent that makes a stacking
 * context (it sits at z-index -1). Same src and sizes as the tile, so it costs
 * no extra request; CSS only.
 */
export function LogoWash({ logoPath, src, markSize, tone = "folder", className }: LogoWashProps) {
  const url = src ?? logoUrl(logoPath);
  if (!url) return null;
  const quiet = tone === "dossier";
  return (
    <span
      aria-hidden="true"
      data-logo-wash=""
      className={cn("pointer-events-none absolute inset-x-0 top-0 -z-10 h-[116px] overflow-hidden rounded-t-paper", className)}
      style={WASH_STYLE}
    >
      <Image
        src={url}
        alt=""
        fill
        sizes={`${markSize}px`}
        unoptimized={isLocal(url)}
        // Enlarged from the left edge and heavily blurred: colour, not shape.
        className={cn(
          "origin-left scale-x-[1.6] scale-y-[2.4] object-cover object-left blur-[22px] saturate-[1.6]",
          quiet ? "opacity-40" : "opacity-[0.62]",
        )}
      />
    </span>
  );
}
