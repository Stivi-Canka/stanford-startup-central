"use client";

import { useId, type Ref } from "react";
import { ROLES, type Role } from "@/lib/profiles";
import { cn } from "@/lib/utils";

// Founder / Investor as a native radio group (arrow keys move between them),
// each option with its one-line description. Used by sign-up (on the sky
// cards), the dashboard's role picker and Settings (graphite app theme).
// Works without JavaScript inside a plain <form>: the radios submit `name`.

const STYLES = {
  // DESIGN.md §1: stacked rows on the dark card; the chosen one gets a gold dot.
  sky: {
    legend: "text-sm font-medium text-white",
    error: "mt-1.5 text-sm text-red-300",
    group: "mt-2.5 grid grid-cols-1 divide-y divide-white/10 overflow-hidden rounded-xl border border-white/15 bg-white/[0.02]",
    groupInvalid: "border-red-300/70",
    option:
      "px-4 py-3.5 hover:bg-white/[0.04] has-[:checked]:bg-amber-200/[0.07] has-[:focus-visible]:outline-amber-200",
    label: "text-sm font-medium text-white",
    description: "text-sm leading-snug text-zinc-300",
  },
  // DESIGN.md §2: two cells in one 1px frame; ○ / ● marks the chosen one.
  app: {
    legend: "text-sm font-medium text-app-text",
    error: "mt-1.5 text-sm text-app-danger",
    group: "mt-2.5 grid grid-cols-1 gap-px overflow-hidden rounded-sm border border-app-line bg-app-line sm:grid-cols-2",
    groupInvalid: "border-app-danger/70",
    option: "bg-app-surface p-4 hover:bg-app-raised has-[:checked]:bg-app-raised has-[:focus-visible]:outline-app-gold",
    label: "text-sm font-medium text-app-text",
    description: "text-sm leading-snug text-app-muted",
  },
} as const;

export function RoleChoice({
  name = "role",
  legend,
  hideLegend = false,
  value,
  defaultValue,
  onChange,
  error,
  disabled,
  firstInputRef,
  variant = "sky",
  className,
}: {
  name?: string;
  legend: string;
  /** Keep the legend for screen readers only (when a visible heading already names the group). */
  hideLegend?: boolean;
  /** Controlled: the chosen type, or null for none. Pass with `onChange`. */
  value?: Role | null;
  /** Uncontrolled (plain forms): the type checked at first render. */
  defaultValue?: Role | null;
  onChange?: (role: Role) => void;
  /** Shown under the legend and linked to every radio. */
  error?: string | null;
  disabled?: boolean;
  /** The first radio, so a form can move focus to the group when it's missing. */
  firstInputRef?: Ref<HTMLInputElement>;
  variant?: keyof typeof STYLES;
  className?: string;
}) {
  const id = useId();
  const s = STYLES[variant];
  const errorId = `${id}-error`;
  const controlled = value !== undefined;

  return (
    <fieldset className={cn("min-w-0", className)} disabled={disabled}>
      <legend className={cn(s.legend, hideLegend && "sr-only")}>{legend}</legend>
      <p id={errorId} aria-live="polite" className={error ? s.error : "sr-only"}>
        {error}
      </p>
      <div className={cn(s.group, error && s.groupInvalid)}>
        {ROLES.map((role, i) => {
          const labelId = `${id}-${role.value}-label`;
          const descriptionId = `${id}-${role.value}-description`;
          return (
            <label
              key={role.value}
              className={cn(
                "group relative flex cursor-pointer select-none items-start gap-3 transition-colors duration-150",
                "has-[:focus-visible]:z-10 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2",
                "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60",
                s.option,
              )}
            >
              <input
                ref={i === 0 ? firstInputRef : undefined}
                type="radio"
                name={name}
                value={role.value}
                {...(controlled
                  ? { checked: value === role.value, onChange: () => onChange?.(role.value) }
                  : { defaultChecked: defaultValue === role.value, onChange: () => onChange?.(role.value) })}
                aria-labelledby={labelId}
                // The error is read with each option (radios don't take aria-invalid).
                aria-describedby={error ? `${descriptionId} ${errorId}` : descriptionId}
                className="sr-only"
              />
              {variant === "sky" ? (
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border border-white/45 transition-colors duration-150 group-has-[:checked]:border-amber-200"
                >
                  <span className="h-2 w-2 rounded-full bg-amber-200 opacity-0 transition-opacity duration-150 group-has-[:checked]:opacity-100" />
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className="w-3 shrink-0 font-mono text-sm leading-5 text-app-faint group-has-[:checked]:text-app-gold"
                >
                  <span className="group-has-[:checked]:hidden">○</span>
                  <span className="hidden group-has-[:checked]:inline">●</span>
                </span>
              )}
              <span className="flex min-w-0 flex-col gap-1">
                <span id={labelId} className={s.label}>
                  {role.label}
                </span>
                <span id={descriptionId} className={s.description}>
                  {role.description}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
