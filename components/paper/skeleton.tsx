import { cn } from "@/lib/utils";

// Paper skeleton primitives (DESIGN.md): static, calm rule bars matching the
// geometry of what they replace. No shimmer or pulse animation. Decorative by
// default; callers wrap in `role="status"` with a screen-reader label.

export type SkeletonRadius = "line" | "paper" | "control" | "full";
export type SkeletonTone = "rule" | "strong" | "back";

const RADII: Record<SkeletonRadius, string> = {
  line: "rounded-[1px]",
  paper: "rounded-paper",
  control: "rounded-control",
  full: "rounded-full",
};

const TONES: Record<SkeletonTone, string> = {
  rule: "bg-rule/70",
  strong: "bg-rule-strong/55",
  back: "bg-paper-back",
};

export function Skeleton({
  radius = "line",
  tone = "rule",
  className,
}: {
  radius?: SkeletonRadius;
  tone?: SkeletonTone;
  className?: string;
}) {
  return <span aria-hidden="true" className={cn("block shrink-0", RADII[radius], TONES[tone], className)} />;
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
        return (
          <span
            key={i}
            style={{ width }}
            className={cn("block rounded-[1px] bg-rule/70", LINE_HEIGHTS[lineHeight])}
          />
        );
      })}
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
        <div className="mt-5 flex gap-2 border-t border-rule pt-4">
          <Skeleton radius="control" tone="strong" className="h-8 w-24" />
          <Skeleton radius="control" className="h-8 w-20" />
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
          "grid grid-cols-[96px_minmax(0,1fr)] items-center gap-x-4 border-b border-rule py-3.5 sm:grid-cols-[112px_minmax(0,1fr)]",
          className,
        )}
      >
        <Skeleton className="h-2.5 w-16" />
        <Skeleton className="h-3.5 w-2/3" />
      </div>
    );
  }

  return (
    <div aria-hidden="true" className={cn("border-b border-rule py-5", className)}>
      <div className="flex items-center gap-3">
        {showMedia && <Skeleton radius="paper" tone="strong" className="h-10 w-10" />}
        <Skeleton className="h-3.5 w-36" />
        <Skeleton className="ml-auto h-3 w-20" />
      </div>
      <Skeleton className="mt-4 h-4 w-3/5" />
      <SkeletonText lines={2} lastLineWidth="70%" className="mt-3 max-w-[66ch]" />
    </div>
  );
}
