import { cn } from "@/lib/utils";

// Paper skeleton primitives (DESIGN.md §6.12): halftone dot-matrix placeholders
// matching the exact geometry of what they replace, with a soft opacity pulse
// disabled under prefers-reduced-motion: reduce. Decorative by default; callers
// wrap in `role="status"` with a screen-reader label.

export type SkeletonRadius = "line" | "paper" | "control" | "full";
export type SkeletonTone = "rule" | "strong" | "back";

const RADII: Record<SkeletonRadius, string> = {
  line: "rounded-[1px]",
  paper: "rounded-paper",
  control: "rounded-control",
  full: "rounded-full",
};

const TONES: Record<SkeletonTone, string> = {
  rule: "skeleton-dots",
  strong: "skeleton-dots-strong",
  back: "skeleton-dots-back",
};

export function Skeleton({
  radius = "line",
  tone = "rule",
  className,
  style,
}: {
  radius?: SkeletonRadius;
  tone?: SkeletonTone;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      style={style}
      className={cn("skeleton-pulse block shrink-0", RADII[radius], TONES[tone], className)}
    />
  );
}

const LINE_HEIGHTS = {
  sm: "h-2.5",
  md: "h-3",
  lg: "h-4",
} as const;

const WIDTHS = ["100%", "94%", "86%", "92%", "78%"];

/** Multi-line text placeholder with natural line widths. */
export function SkeletonText({
  lines = 3,
  lastLineWidth = "65%",
  lineHeight = "md",
  className,
}: {
  lines?: number;
  lastLineWidth?: string;
  lineHeight?: keyof typeof LINE_HEIGHTS;
  className?: string;
}) {
  const count = Math.max(1, lines);
  return (
    <div aria-hidden="true" className={cn("space-y-2.5", className)}>
      {Array.from({ length: count }, (_, i) => {
        const isLast = i === count - 1 && count > 1;
        const width = isLast ? lastLineWidth : WIDTHS[i % WIDTHS.length];
        return <Skeleton key={i} style={{ width }} className={LINE_HEIGHTS[lineHeight]} />;
      })}
    </div>
  );
}

/** A Field placeholder: its label, then an empty input in the real border and height. */
export function SkeletonField({ className, controlClassName }: { className?: string; controlClassName?: string }) {
  return (
    <div aria-hidden="true" className={className}>
      <div className="mb-1.5 flex h-4 items-center">
        <Skeleton className="h-2.5 w-24" />
      </div>
      <div
        className={cn(
          "h-10 w-full rounded-control border border-field bg-paper-sheet opacity-60 [@media(pointer:coarse)]:min-h-11",
          controlClassName,
        )}
      />
    </div>
  );
}

/** A short CardPage body: a title, one or two lines and a full-width button. */
export function SkeletonCardBody({ lines = 1 }: { lines?: 1 | 2 }) {
  return (
    <div role="status">
      <span className="sr-only">Loading…</span>
      <div aria-hidden="true">
        <div className="flex h-[34px] items-center sm:h-10">
          <Skeleton tone="strong" className="h-6 w-3/5" />
        </div>
        {Array.from({ length: lines }, (_, i) => (
          <div key={i} className="mt-2 flex h-5 items-center">
            <Skeleton className={cn("h-3", i === 0 ? "w-4/5" : "w-3/5")} />
          </div>
        ))}
        <Skeleton radius="control" tone="strong" className="mt-6 h-10 w-full [@media(pointer:coarse)]:h-11" />
      </div>
    </div>
  );
}

/** Paper-board card placeholder matching ProfileCard / dashboard card framing. */
export function SkeletonCard({
  showMedia = true,
  lines = 3,
  showFooter = true,
  className,
}: {
  showMedia?: boolean;
  lines?: number;
  showFooter?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn("rounded-paper border border-rule-strong bg-paper-board p-5", className)}
    >
      <div className="flex items-start gap-3.5">
        {showMedia && <Skeleton radius="paper" tone="strong" className="h-11 w-11" />}
        <div className="min-w-0 flex-1 space-y-2 pt-0.5">
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-3 w-2/5" />
        </div>
      </div>
      {lines > 0 && (
        <div className="mt-4 border-t border-rule pt-4">
          <SkeletonText lines={lines} />
        </div>
      )}
      {showFooter && (
        <div className="mt-5 flex gap-3 border-t border-rule pt-4">
          <Skeleton radius="line" tone="strong" className="h-3.5 w-20" />
          <Skeleton radius="line" className="h-3.5 w-16" />
        </div>
      )}
    </div>
  );
}

/** Hairline-divided row placeholder: "record" (label/value) or "list" (feed/update item). */
export function SkeletonRow({
  variant = "list",
  showMedia = true,
  className,
}: {
  variant?: "record" | "list";
  showMedia?: boolean;
  className?: string;
}) {
  if (variant === "record") {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "grid grid-cols-[88px_minmax(0,1fr)] items-center gap-x-4 border-b border-rule py-3 sm:grid-cols-[112px_minmax(0,1fr)]",
          className,
        )}
      >
        <div className="flex h-[22px] items-center">
          <Skeleton className="h-2.5 w-14" />
        </div>
        <div className="flex h-[22px] items-center">
          <Skeleton className="h-3.5 w-2/3" />
        </div>
      </div>
    );
  }

  return (
    <div aria-hidden="true" className={cn("border-b border-rule py-6", className)}>
      {showMedia && (
        <div className="flex items-center gap-2.5 sm:ml-[128px]">
          <Skeleton radius="paper" tone="strong" className="h-6 w-6" />
          <Skeleton className="h-3.5 w-32" />
        </div>
      )}
      <div className={cn("grid gap-1.5 sm:grid-cols-[112px_minmax(0,1fr)] sm:gap-4", showMedia && "mt-4")}>
        <div className="flex h-5 items-center sm:pt-[5px]">
          <Skeleton className="h-3 w-20" />
        </div>
        <div className="min-w-0">
          <Skeleton className="h-4 w-3/5" />
          <SkeletonText lines={2} lastLineWidth="70%" className="mt-3 max-w-[66ch]" />
        </div>
      </div>
    </div>
  );
}
