"use client";

import { passwordStrength, type PasswordStrengthLevel } from "@/components/auth/passwords";
import { cn } from "@/lib/utils";

const FILLED_SEGMENTS: Record<PasswordStrengthLevel, number> = {
  short: 0,
  weak: 1,
  fair: 2,
  strong: 3,
};

const SEGMENT_FILL: Record<PasswordStrengthLevel, string> = {
  short: "bg-rule",
  weak: "bg-danger",
  fair: "bg-gold-ink",
  strong: "bg-ok",
};

const LABEL_TONE: Record<PasswordStrengthLevel, string> = {
  short: "text-danger",
  weak: "text-danger",
  fair: "text-gold-ink",
  strong: "text-ok",
};

/**
 * Subtle 3-segment password strength meter + mono label and short hint.
 * WCAG AA contrast in both day and night paper stocks; pairs colour with
 * segment count and plain words (DESIGN.md §3.3). Stays visually empty below
 * the minimum length: the field's hint and error already say so, and a third
 * message there only repeats them. Screen readers still hear "Too short" and
 * how many characters to add through the live region, as before.
 */
export function PasswordStrength({
  password,
  id,
  className,
}: {
  password: string;
  id?: string;
  className?: string;
}) {
  const measured = password.length === 0 ? null : passwordStrength(password);
  const result = measured && measured.level !== "short" ? measured : null;
  const empty = result === null;
  const filled = result ? FILLED_SEGMENTS[result.level] : 0;

  return (
    <div id={id} aria-live="polite" aria-atomic="true" className={cn(empty ? "sr-only" : "space-y-1.5", className)}>
      {empty && measured && <p>{measured.label} {measured.hint}</p>}
      {result && (
        <>
          <div aria-hidden="true" className="grid grid-cols-3 gap-1.5">
            {[0, 1, 2].map((index) => (
              <span
                key={index}
                className={cn(
                  "h-1 rounded-[1px] transition-colors duration-120 ease-out",
                  index < filled ? SEGMENT_FILL[result.level] : "bg-rule",
                )}
              />
            ))}
          </div>
          <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs leading-4">
            <span className={cn("font-mono font-medium", LABEL_TONE[result.level])}>{result.label}</span>
            {result.hint && <span className="text-ink-3">{result.hint}</span>}
          </p>
        </>
      )}
    </div>
  );
}
