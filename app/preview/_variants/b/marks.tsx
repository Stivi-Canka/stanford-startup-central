import { emblemDots } from "@/components/startups/emblem";
import { STAGES, stageLabel, type Stage } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { MONO } from "./tokens";

// TEMPORARY (design-pass preview, direction B). The archive's small marks:
// the emblem printed straight onto pressboard, the four-dot stage meter, the
// gold Raising stamp and the stone label strip.

const VIEW = 110; // emblemDots draws on an 11 x 11 grid of 10-unit cells

/** The startup's halftone emblem printed directly on a surface: dots only, no tile. Decorative. */
export function EmblemPrint({ id, size, className }: { id: string; size: number; className?: string }) {
  const { dots, palette } = emblemDots(id);
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox={`-4 -4 ${VIEW + 8} ${VIEW + 8}`}
      className={cn("block shrink-0", className)}
    >
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={d.accent ? palette.accent : palette.main} opacity={d.accent ? 0.95 : 0.8} />
      ))}
    </svg>
  );
}

/** Four dots, filled up to the stage, then the stage's name. The dots are decorative; the word carries the meaning. */
export function StageMeter({
  stage,
  tone = "dark",
  className,
}: {
  stage: Stage | null;
  tone?: "dark" | "paper";
  className?: string;
}) {
  const label = stageLabel(stage);
  if (!label) return null;
  const level = STAGES.findIndex((s) => s.value === stage);
  const on = tone === "dark" ? "bg-[#d9c3a0]" : "bg-[#1a1c22]";
  const off = tone === "dark" ? "bg-white/[0.16]" : "bg-[#1a1c22]/20";
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span aria-hidden="true" className="flex items-center gap-[3px]">
        {STAGES.map((s, i) => (
          <span key={s.value} className={cn("h-[5px] w-[5px] rounded-full", i <= level ? on : off)} />
        ))}
      </span>
      {label}
    </span>
  );
}

/**
 * The Raising stamp: a small rubber stamp, a double border and the word,
 * set a little crooked. Gold on pressboard, ochre ink on paper.
 */
export function RaisingStamp({
  tone = "dark",
  label = "Raising",
  className,
}: {
  tone?: "dark" | "paper";
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        MONO,
        "inline-flex -rotate-[4deg] items-center rounded-[3px] border-[3px] border-double px-1.5 py-px text-[11px] font-medium leading-4",
        tone === "dark" ? "border-[#e8c062] text-[#e8c062]" : "border-[#7a4a10] text-[#7a4a10]",
        className,
      )}
    >
      {label}
    </span>
  );
}

/** A stone paper label stuck onto pressboard, with ink text. */
export function LabelStrip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex min-w-0 items-center rounded-[2px] bg-[#efe6d2] px-2 text-[13px] font-semibold leading-[18px] tracking-tight text-[#1a1c22] shadow-[0_1px_0_rgb(0_0_0/0.45),inset_0_-1px_0_rgb(26_28_34/0.08)]",
        className,
      )}
    >
      <span className="min-w-0 truncate">{children}</span>
    </span>
  );
}
