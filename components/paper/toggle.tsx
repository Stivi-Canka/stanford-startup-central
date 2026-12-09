"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { FOCUS } from "./tokens";

// Toggles (DESIGN.md §6.7).

/** The catalogue's Raising filter: outlined when off, the gold Raising label when on. */
export function RaisingToggle({
  pressed,
  onPressedChange,
  className,
}: {
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={() => onPressedChange(!pressed)}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md border px-3 text-[15px] font-semibold transition-colors duration-120 ease-out [@media(pointer:coarse)]:h-11",
        pressed
          ? "border-gold bg-gold text-ink hover:border-gold-ink"
          : "border-field bg-paper-sheet text-ink-2 hover:border-ink-2 hover:text-ink",
        FOCUS,
        className,
      )}
    >
      {pressed && <Check aria-hidden="true" className="-ml-0.5 h-3.5 w-3.5" strokeWidth={2} />}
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
  id,
  className,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** The accessible name, e.g. "Listed in the catalogue". */
  label: string;
  onText: string;
  offText: string;
  id?: string;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-120 ease-out after:absolute after:-inset-x-1 after:-inset-y-3 after:content-['']",
          checked ? "bg-ink" : "bg-field",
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
      <span aria-hidden="true" className="text-sm font-semibold text-ink">
        {checked ? onText : offText}
      </span>
    </span>
  );
}
