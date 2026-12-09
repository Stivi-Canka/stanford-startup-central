import Image from "next/image";
import { emblemDots } from "@/components/startups/emblem";
import { logoUrl } from "@/lib/logos";
import { cn } from "@/lib/utils";

// A startup's mark (DESIGN.md §6.13): its uploaded logo in a white frame over
// a soft, blurred copy of itself, or its emblem, a mirror-symmetric halftone
// drawn from its id in ink and gold. Square, `size` px. Pure markup: no client JS.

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
  /** Load the logo eagerly (above the fold). */
  priority?: boolean;
  className?: string;
};

const FRAME = "relative inline-block shrink-0 overflow-hidden rounded-[2px] bg-paper-sheet";
/** The frame's 1px rule border, drawn over the content so the blurred copy can't cover it. */
const EDGE = <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[2px] ring-1 ring-inset ring-rule" />;

export function StartupMark({ id, name, logoPath, src, size = 72, priority, className }: StartupMarkProps) {
  const url = src ?? logoUrl(logoPath);
  if (url) {
    const unoptimized = url.startsWith("data:") || url.startsWith("blob:");
    return (
      <span className={cn(FRAME, className)} style={{ width: size, height: size }}>
        <Image
          src={url}
          alt=""
          aria-hidden="true"
          fill
          sizes={`${size}px`}
          priority={priority}
          unoptimized={unoptimized}
          className="scale-[1.6] object-cover opacity-55 blur-[16px] saturate-[1.1]"
        />
        <Image
          src={url}
          alt={`${name} logo`}
          fill
          sizes={`${size}px`}
          priority={priority}
          unoptimized={unoptimized}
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
    <span aria-hidden="true" className={cn(FRAME, className)} style={{ width: size, height: size }}>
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
