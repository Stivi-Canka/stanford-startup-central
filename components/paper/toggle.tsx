"use client";

import { cn } from "@/lib/utils";
import { FOCUS } from "./tokens";

/** A switch with its state spelled out beside it ("Listed" / "Unlisted"). */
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
        disabled={disabled}
        // Not `disabled` while saving: that would drop keyboard focus to the page.
        aria-disabled={loading || undefined}
        onClick={() => {
          if (!loading) onCheckedChange(!checked);
        }}
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-120 ease-out after:absolute after:-inset-x-1 after:-inset-y-3 after:content-[''] disabled:cursor-not-allowed aria-disabled:cursor-wait",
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
