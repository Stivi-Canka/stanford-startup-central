import { Loader2 } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { FOCUS, FOCUS_SCENE } from "./tokens";

// Buttons (DESIGN.md §6.2): one clean button scale across the product:
// - md (40px default), sm (36px), xs (32px compact), icon (40px), icon-sm (36px)
// - 44px minimum target on coarse pointers
// - 6px control radius (rounded-control), Schibsted Grotesk 600, Lucide 16px icons at stroke 1.5
// `buttonClass()` styles links identically: <Link className={buttonClass({ variant: "secondary" })}>.

export type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";
export type ButtonSize = "md" | "sm" | "xs" | "icon" | "icon-sm";

const BASE =
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-control font-semibold transition-colors duration-120 ease-out disabled:pointer-events-none aria-disabled:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:stroke-[1.5]";

const SIZES: Record<ButtonSize, string> = {
  md: "h-10 px-4 text-sm leading-5 [@media(pointer:coarse)]:h-11",
  sm: "h-9 px-3.5 text-sm leading-5 [@media(pointer:coarse)]:h-11",
  // Compact controls inside a record, table, or list row (Edit, Delete, Clear filters).
  xs: "h-8 px-2.5 text-sm leading-5 [@media(pointer:coarse)]:h-11",
  icon: "h-10 w-10 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11",
  "icon-sm": "h-9 w-9 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11",
};

const PAPER: Record<ButtonVariant, string> = {
  primary: "bg-ink text-paper-board hover:bg-ink-hover active:bg-ink-pressed",
  secondary: "border border-ink text-ink hover:bg-ink/[0.05] active:bg-ink/[0.10]",
  quiet: "text-ink-2 hover:bg-paper-wash hover:text-ink active:bg-paper-back active:text-ink",
  danger: "border border-danger text-danger hover:bg-danger/[0.06] active:bg-danger/[0.12]",
};

const SCENE: Record<ButtonVariant, string> = {
  primary: "bg-paper-sheet text-ink hover:bg-paper-board active:bg-paper-back",
  secondary:
    "border border-paper-board/70 text-paper-board hover:border-paper-board hover:bg-paper-board/[0.08] active:bg-paper-board/[0.16]",
  quiet:
    "text-paper-board/80 hover:bg-paper-board/[0.08] hover:text-paper-board active:bg-paper-board/[0.15]",
  danger: "border border-[#f0958a] text-[#f0958a] hover:bg-[#f0958a]/10 active:bg-[#f0958a]/20",
};

/** Disabled loses its fill and gains a dashed edge (WCAG AA on all paper). */
const DISABLED =
  "disabled:border disabled:border-dashed disabled:border-rule-strong disabled:bg-transparent disabled:text-ink-3 aria-disabled:border aria-disabled:border-dashed aria-disabled:border-rule-strong aria-disabled:bg-transparent aria-disabled:text-ink-3";

const DISABLED_SCENE =
  "disabled:border disabled:border-dashed disabled:border-paper-board/40 disabled:bg-transparent disabled:text-paper-board/60 aria-disabled:border aria-disabled:border-dashed aria-disabled:border-paper-board/40 aria-disabled:bg-transparent aria-disabled:text-paper-board/60";

/** Loading keeps the button surface calm instead of collapsing to a dashed outline. */
const LOADING = "cursor-wait opacity-80";

export function buttonClass({
  variant = "primary",
  size = "md",
  scene = false,
  loading = false,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  scene?: boolean;
  loading?: boolean;
  className?: string;
} = {}) {
  return cn(
    BASE,
    SIZES[size],
    (scene ? SCENE : PAPER)[variant],
    loading ? LOADING : scene ? DISABLED_SCENE : DISABLED,
    scene ? FOCUS_SCENE : FOCUS,
    className,
  );
}

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** On the Scene (the sky): the inverted look. */
  scene?: boolean;
  /**
   * Busy/submitting state: ignores clicks, sets aria-busy, shows a spinner. Never
   * the `disabled` attribute, which would drop keyboard focus to the page. A
   * button waiting for another one's action takes `aria-disabled` the same way.
   */
  loading?: boolean;
  /** Optional replacement text while loading, e.g. "Saving…". */
  loadingLabel?: React.ReactNode;
};

const ignoreClick = (event: React.MouseEvent) => event.preventDefault();

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, scene, loading = false, loadingLabel, disabled, className, type = "button", "aria-disabled": ariaDisabled, onClick, children, ...props },
  ref,
) {
  const waiting = loading || ariaDisabled === true;
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-disabled={waiting || undefined}
      aria-busy={loading || undefined}
      data-loading={loading ? "true" : undefined}
      className={buttonClass({ variant, size, scene, loading, className })}
      {...props}
      onClick={waiting ? ignoreClick : onClick}
    >
      {loading && <Loader2 aria-hidden="true" className="motion-safe:animate-spin" strokeWidth={1.5} />}
      {loading && loadingLabel !== undefined ? loadingLabel : children}
    </button>
  );
});
