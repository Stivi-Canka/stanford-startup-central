"use client";

import { BookOpen, FolderPlus, GraduationCap, Newspaper } from "lucide-react";
import type { Ref } from "react";
import type { JoinChoice } from "@/components/auth/landing";
import { ChoiceList, type ChoiceIcon, type ChoiceOption } from "@/components/paper/choice-list";
import { ROLES, type Role } from "@/lib/profiles";

// How someone joins: Student, Founder, Investor, or just following along (a
// plain member), built on the shared ChoiceList primitive (DESIGN.md §6.3).

const ICONS: Record<Role, ChoiceIcon> = {
  student: GraduationCap,
  founder: FolderPlus,
  investor: BookOpen,
};

const ROLE_OPTIONS: readonly ChoiceOption<JoinChoice>[] = [
  ...ROLES.map((role) => ({
    value: role.value,
    title: role.label,
    description: role.description,
    icon: ICONS[role.value],
  })),
  { value: "member", title: "Just following", description: "Follow startups and read their updates.", icon: Newspaper },
];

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
  value?: JoinChoice | null;
  /** Uncontrolled (plain forms): the type checked at first render. */
  defaultValue?: JoinChoice | null;
  onChange?: (choice: JoinChoice) => void;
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
      columns={2}
      error={error}
      disabled={disabled}
      firstInputRef={firstInputRef}
      className={className}
    />
  );
}
