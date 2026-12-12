"use client";

import { BookOpen, FolderPlus, GraduationCap } from "lucide-react";
import type { Ref } from "react";
import { ChoiceList, type ChoiceIcon, type ChoiceOption } from "@/components/paper/choice-list";
import { ROLES, type Role } from "@/lib/profiles";

// Student / Founder / Investor account-type selector built on the shared M1
// ChoiceList primitive (DESIGN.md §6.3).

const ICONS: Record<Role, ChoiceIcon> = {
  student: GraduationCap,
  founder: FolderPlus,
  investor: BookOpen,
};

/** Concise one-line descriptions sized for 3-column sign-up cards. */
const LINES: Record<Role, string> = {
  student: "Explore startups and build your profile.",
  founder: "List your startup and post updates.",
  investor: "Follow startups and read updates.",
};

const ROLE_OPTIONS: readonly ChoiceOption<Role>[] = ROLES.map((role) => ({
  value: role.value,
  title: role.label,
  description: LINES[role.value],
  icon: ICONS[role.value],
}));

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
  /** @deprecated Kept for backwards compatibility. */
  variant?: "sky" | "app";
  className?: string;
}) {
  return (
    <ChoiceList
      name={name}
      legend={legend}
      hideLegend={hideLegend}
      options={ROLE_OPTIONS}
      value={value}
      defaultValue={defaultValue}
      onChange={onChange}
      columns={3}
      error={error}
      disabled={disabled}
      firstInputRef={firstInputRef}
      className={className}
    />
  );
}
