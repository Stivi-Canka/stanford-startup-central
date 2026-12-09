import { cn } from "@/lib/utils";

// Static loading states for the dashboard (DESIGN.md §2.6: no shimmer), and
// the pieces they're drawn with. Each stands in for its page with the same
// geometry (frames, fields, buttons, lines of text at their line height), so
// nothing jumps when the page arrives. Founder pages: founder/skeletons.tsx;
// investor pages: investor/skeletons.tsx.

export const SKELETON_BLOCK = "rounded-sm bg-app-raised";

/**
 * One line of text at its line height (h-5 for 14px sans, h-4 for 12px mono),
 * as a 12px block of the given width. `soft` for body text.
 */
export function SkeletonLine({
  width,
  line = "h-5",
  soft,
  className,
}: {
  width: string;
  line?: string;
  soft?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center", line, className)}>
      <div className={cn("h-3 max-w-full rounded-sm", soft ? "bg-app-surface" : "bg-app-raised", width)} />
    </div>
  );
}

/** An AppSection's frame: the 1px border with a title block set into it, and the same body padding. */
export function SkeletonFrame({
  children,
  className,
  bodyClassName,
}: {
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <div className={cn("relative rounded-[4px] bg-app-surface shadow-[inset_0_1px_0_rgb(255_255_255/0.09)]", className)}>
      <div className="border-b border-app-line px-4 py-3 sm:px-5">
        <div className={cn(SKELETON_BLOCK, "h-3 w-28")} />
      </div>
      <div className={cn("px-4 pb-4 pt-4 sm:px-5 sm:pb-5", bodyClassName)}>{children}</div>
    </div>
  );
}

/** A 40px field box (an input), or `className` for another height. */
export function SkeletonInput({ className }: { className?: string }) {
  return <div className={cn("h-10 rounded-[3px] border border-app-line bg-[#0e1322]", className)} />;
}

/** A button: 40px, 44px on touch screens, like APP_BUTTON. */
export function SkeletonButton({ width, className }: { width: string; className?: string }) {
  return <div className={cn(SKELETON_BLOCK, "h-10 [@media(pointer:coarse)]:h-11", width, className)} />;
}

/** A labelled text field: the label row (with a counter), the input and a hint line. */
export function SkeletonField({
  label = "w-24",
  counter,
  hint,
  input,
  className,
}: {
  label?: string;
  counter?: boolean;
  /** The hint's width, when the field has one. */
  hint?: string;
  /** Classes for the input, e.g. its max width. */
  input?: string;
  className?: string;
}) {
  return (
    <div className={cn("grid content-start gap-2", className)}>
      <div className="flex items-center justify-between gap-3">
        <SkeletonLine width={label} />
        {counter && <SkeletonLine width="w-14" line="h-4" soft />}
      </div>
      <SkeletonInput className={input} />
      {hint && <SkeletonLine width={hint} line="h-4" soft />}
    </div>
  );
}

/**
 * A ChoiceGroup: the legend, an optional hint, and its option boxes, either a
 * wrapping row (`widths`: each box's width in px) or full-width stacked rows
 * (`stack`: each row's height in px).
 */
export function SkeletonChoices({ widths, stack, hint }: { widths?: number[]; stack?: number[]; hint?: boolean }) {
  return (
    <div>
      <SkeletonLine width="w-20" className="mb-2" />
      <div className="grid gap-2">
        {hint && <SkeletonLine width="w-56" line="h-4" soft className="-mt-1 mb-1" />}
        {stack ? (
          <div className="grid gap-2">
            {stack.map((height, i) => (
              <div key={i} className="rounded-sm border border-app-line bg-app-surface" style={{ height }} />
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {(widths ?? []).map((width, i) => (
              <div key={i} style={{ width }}>
                <SkeletonInput className="[@media(pointer:coarse)]:h-11" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** The dashboard home while the session loads. The account type isn't known yet, so only the page heading is drawn. */
export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <div aria-hidden="true">
        <SkeletonLine width="w-20" line="h-4" className="mb-3" />
        <div className="flex h-[35px] items-center">
          <div className={cn(SKELETON_BLOCK, "h-7 w-64 max-w-full")} />
        </div>
        <SkeletonLine width="w-80" soft className="mt-2" />
      </div>
    </div>
  );
}
