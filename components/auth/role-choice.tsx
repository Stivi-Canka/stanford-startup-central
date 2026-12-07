"use client";

import { useId } from "react";
import { ROLES, type Role } from "@/lib/profiles";
import { cn } from "@/lib/utils";

// General / Founder / Investor as three segments in one row. They're native
// radios (arrow keys move between them), hidden inside their labels, so
// keyboards and screen readers get a plain radio group.

const STYLES = {
  // On the dark sky cards (auth pages): gold for the chosen one and for focus.
  sky: {
    legend: "text-sm font-medium text-white",
    track: "border-white/15 bg-white/[0.03]",
    segment:
      "text-zinc-300 hover:bg-white/[0.06] hover:text-white has-[:checked]:bg-amber-200/15 has-[:checked]:text-amber-50 has-[:checked]:shadow-[inset_0_0_0_1px_rgba(253,230,138,0.55)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-amber-200",
    description: "text-sm text-zinc-300",
  },
  // On pages that follow the visitor's light or dark theme (the account page).
  theme: {
    legend: "text-sm font-medium text-foreground",
    track: "border-input bg-muted",
    segment:
      "text-muted-foreground hover:text-foreground has-[:checked]:bg-background has-[:checked]:text-foreground has-[:checked]:shadow-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
    description: "text-sm text-muted-foreground",
  },
} as const;

export function RoleChoice({
  legend,
  value,
  onChange,
  showDescription = false,
  variant = "sky",
  disabled,
  className,
}: {
  legend: string;
  value: Role;
  onChange: (role: Role) => void;
  /** Show the chosen type's short description under the segments. */
  showDescription?: boolean;
  variant?: keyof typeof STYLES;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  const s = STYLES[variant];
  const chosen = ROLES.find((r) => r.value === value) ?? ROLES[0];

  return (
    <fieldset className={cn("min-w-0", className)} disabled={disabled}>
      <legend className={cn("mb-2", s.legend)}>{legend}</legend>
      <div className={cn("grid grid-cols-3 gap-1 rounded-xl border p-1", s.track)}>
        {ROLES.map((role) => (
          <label
            key={role.value}
            className={cn(
              "relative flex h-10 cursor-pointer select-none items-center justify-center rounded-lg px-1 text-sm font-medium transition-colors",
              "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50",
              s.segment,
            )}
          >
            <input
              type="radio"
              name={`${id}-role`}
              value={role.value}
              checked={value === role.value}
              onChange={() => onChange(role.value)}
              aria-describedby={showDescription ? `${id}-${role.value}` : undefined}
              className="absolute inset-0 cursor-[inherit] appearance-none rounded-lg opacity-0"
            />
            {role.label}
          </label>
        ))}
      </div>
      {showDescription && (
        <>
          {/* Each radio is described by its own line; the visible one is the chosen type's. */}
          {ROLES.map((role) => (
            <span key={role.value} id={`${id}-${role.value}`} className="sr-only">
              {role.description}
            </span>
          ))}
          <p aria-hidden="true" className={cn("mt-2", s.description)}>
            {chosen.description}
          </p>
        </>
      )}
    </fieldset>
  );
}
