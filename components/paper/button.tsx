import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { FOCUS, FOCUS_SCENE } from "./tokens";

// Buttons (DESIGN.md §6.2). `buttonClass()` styles links as buttons too:
// <Link className={buttonClass({ variant: "secondary" })}>.

export type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";
export type ButtonSize = "md" | "sm" | "xs" | "icon";

const BASE =
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-md font-semibold transition-colors duration-120 ease-out disabled:pointer-events-none aria-disabled:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0";

const SIZES: Record<ButtonSize, string> = {
  md: "h-10 px-4 text-[15px] [@media(pointer:coarse)]:h-11",
  sm: "h-9 px-3.5 text-sm [@media(pointer:coarse)]:h-11",
  // Compact controls inside a record or a list row (Edit, Delete, Clear filters).
  xs: "h-8 px-2.5 text-sm [@media(pointer:coarse)]:h-11",
  icon: "h-10 w-10 [&_svg]:size-5 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11",
};

const PAPER: Record<ButtonVariant, string> = {
  primary: "bg-ink text-paper-board hover:bg-[#33312d]",
  secondary: "border border-ink text-ink hover:bg-ink/[0.05]",
  quiet: "text-ink-2 hover:bg-paper-wash hover:text-ink",
  danger: "border border-danger text-danger hover:bg-danger/[0.06]",
};

const SCENE: Record<ButtonVariant, string> = {
  primary: "bg-paper-sheet text-ink hover:bg-paper-board",
  secondary: "border border-paper-board/70 text-paper-board hover:border-paper-board hover:bg-paper-board/[0.08]",
  quiet: "text-paper-board/80 hover:bg-paper-board/[0.08] hover:text-paper-board",
  danger: "border border-[#f0958a] text-[#f0958a] hover:bg-[#f0958a]/10",
};

/** Disabled looks clearly off: no fill, a dashed hairline, faint type (DESIGN.md §6.2). */
const DISABLED =
  "disabled:border disabled:border-dashed disabled:border-rule-strong disabled:bg-transparent disabled:text-ink-3 aria-disabled:border aria-disabled:border-dashed aria-disabled:border-rule-strong aria-disabled:bg-transparent aria-disabled:text-ink-3";
const DISABLED_SCENE =
  "disabled:border disabled:border-dashed disabled:border-paper-board/40 disabled:bg-transparent disabled:text-paper-board/60";

export function buttonClass({
  variant = "primary",
  size = "md",
  scene = false,
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; scene?: boolean; className?: string } = {}) {
  return cn(BASE, SIZES[size], (scene ? SCENE : PAPER)[variant], scene ? DISABLED_SCENE : DISABLED, scene ? FOCUS_SCENE : FOCUS, className);
}

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** On the Scene (the sky): the inverted look. */
  scene?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, scene, className, type = "button", ...props },
  ref,
) {
  return <button ref={ref} type={type} className={buttonClass({ variant, size, scene, className })} {...props} />;
});
