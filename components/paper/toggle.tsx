"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { FOCUS } from "./tokens";

// Toggles (DESIGN.md).

/** The catalogue's Raising filter: outlined when off, the gold Raising label when on. */
export function RaisingToggle({
  pressed,
  onPressedChange,
  disabled = false,
  className,
}: {
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={() => onPressedChange(!pressed)}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-control border px-3 text-[15px] font-semibold transition-colors duration-120 ease-out disabled:pointer-events-none disabled:border-dashed disabled:border-rule-strong disabled:bg-paper-wash disabled:text-ink-3 [@media(pointer:coarse)]:h-11",
        pressed
          ? "border-gold bg-gold text-ink hover:border-gold-ink active:bg-[#c59f3f]"
          : "border-field bg-paper-sheet text-ink-2 hover:border-ink-2 hover:bg-paper-wash hover:text-ink active:bg-paper-back",
        FOCUS,
        className,
      )}
    >
      {pressed && <Check aria-hidden="true" className="-ml-0.5 h-3.5 w-3.5" strokeWidth={1.5} />}
      Raising
    </button>
  );
}

/** A switch with its state spelled out beside it ("Listed" / "Hidden"). */
export function Switch({
  checked,
  onCheckedChange,
  label,
  onText,
  offText,
  disabled = false,
  loading = false,
  id,
  className,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** The accessible name, e.g. "Listed in the catalogue". */
  label: string;
  onText: string;
  offText: string;
  disabled?: boolean;
  loading?: boolean;
  id?: string;
  className?: string;
}) {
  const isDisabled = disabled || loading;
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        aria-busy={loading || undefined}
        disabled={isDisabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-120 ease-out after:absolute after:-inset-x-1 after:-inset-y-3 after:content-[''] disabled:cursor-not-allowed",
          isDisabled
            ? "bg-rule-strong"
            : checked
              ? "bg-ink hover:bg-ink-hover active:bg-ink-pressed"
              : "bg-field hover:bg-ink-2 active:bg-ink",
          FOCUS,
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "absolute left-0.5 h-4 w-4 rounded-full bg-paper-sheet shadow-[0_1px_1px_rgb(28_27_25/0.25)] transition-transform duration-200 ease-paper motion-reduce:transition-none",
            checked && "translate-x-4",
          )}
        />
      </button>
      <span aria-hidden="true" className={cn("text-sm font-semibold", isDisabled ? "text-ink-3" : "text-ink")}>
        {checked ? onText : offText}
      </span>
    </span>
  );
}
