"use client";

import { BookOpen, Check, FolderPlus, type LucideIcon } from "lucide-react";
import { useId, type Ref } from "react";
import { LABEL } from "@/components/paper/tokens";
import { ROLES, type Role } from "@/lib/profiles";
import { cn } from "@/lib/utils";

// Founder / Investor as a native radio group (arrow keys move between them),
// drawn as two paper choice cards: a line icon, the title and one short line;
// the chosen card is inked, with a check. Used by sign-up, the dashboard's
// role picker and Settings. Works without JavaScript inside a plain <form>:
// the radios submit `name`.

const ICONS: Record<Role, LucideIcon> = { founder: FolderPlus, investor: BookOpen };

/** One short line per card (the longer descriptions in lib/profiles.ts wrap too far at this width). */
const LINES: Record<Role, string> = {
  founder: "List your startup and post updates.",
  investor: "Follow startups and read their updates.",
};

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
  /** Kept for callers from before the Print: both values draw the same paper cards. */
  variant?: "sky" | "app";
  className?: string;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const controlled = value !== undefined;

  return (
    <fieldset className={cn("min-w-0", className)} disabled={disabled}>
      <legend className={cn(LABEL, "mb-1.5", hideLegend && "sr-only")}>{legend}</legend>
      <p id={errorId} aria-live="polite" className={error ? "mb-2 text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {ROLES.map((role, i) => {
          const labelId = `${id}-${role.value}-label`;
          const descriptionId = `${id}-${role.value}-description`;
          const Icon = ICONS[role.value];
          return (
            <label
              key={role.value}
              className={cn(
                "group relative flex min-w-0 cursor-pointer select-none flex-col gap-1 rounded-[2px] border bg-paper-board p-4 pb-3.5",
                "transition-colors duration-120 ease-out hover:border-field",
                "has-[:checked]:border-ink has-[:checked]:bg-paper-sheet has-[:checked]:shadow-[inset_0_0_0_1px_#1c1b19]",
                "has-[:focus-visible]:[outline-style:solid] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold-ink",
                "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-45",
                error ? "border-danger" : "border-rule-strong",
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
              <span className="mb-2 flex items-start justify-between">
                <Icon aria-hidden="true" className="h-5 w-5 text-ink-2 group-has-[:checked]:text-ink" strokeWidth={1.5} />
                <Check
                  aria-hidden="true"
                  className="h-4 w-4 text-ink opacity-0 transition-opacity duration-120 group-has-[:checked]:opacity-100"
                  strokeWidth={2}
                />
              </span>
              <span id={labelId} className="text-[15px] font-semibold leading-[22px] text-ink">
                {role.label}
              </span>
              <span id={descriptionId} className="text-sm leading-5 text-ink-2">
                {LINES[role.value]}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
