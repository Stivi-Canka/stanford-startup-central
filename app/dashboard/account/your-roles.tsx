"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { addAccountRole, removeAccountRole, switchActiveRole } from "@/app/actions/account";
import { Button, buttonClass } from "@/components/paper/button";
import { StatusTag } from "@/components/paper/marks";
import { SMALL } from "@/components/paper/tokens";
import type { Reapply, RoleState } from "@/lib/access";
import { formatAbsoluteDate } from "@/lib/dates";
import { ROLES, roleLabel, type Role } from "@/lib/profiles";
import { cn } from "@/lib/utils";

// Roles in Settings (DESIGN.md §6.8): Student, Founder and Investor as cards,
// each saying where it stands and offering its one next step: add it, verify a
// Stanford email, apply (investors), switch to it, or remove it. Removing hides
// a role's profile without deleting its answers.

type RoleAction = "switch" | "add" | "remove";
const ACTIONS = { switch: switchActiveRole, add: addAccountRole, remove: removeAccountRole };
const FAILED: Record<RoleAction, string> = {
  switch: "Couldn't switch mode. Please try again.",
  add: "Couldn't add that role. Please try again.",
  remove: "Couldn't remove that role. Please try again.",
};

export type RolesManagerProps = {
  activeRole: Role | null;
  states: Record<Role, RoleState>;
  /** Roles whose profile has been filled in. */
  savedRoles: Record<Role, boolean>;
  /** On a startup's team, which keeps the Founder role. */
  onTeam: boolean;
  /** Why the investor application was declined, and when they may apply again. */
  declined: { reason: string | null; reapply: Reapply } | null;
};

export function YourRolesManager({ activeRole, states, savedRoles, onTeam, declined }: RolesManagerProps) {
  const router = useRouter();
  const [busy, startAction] = useTransition();
  const [running, setRunning] = useState<{ role: Role; action: RoleAction } | null>(null);
  const [outcome, setOutcome] = useState<{ ok: boolean; message: string } | null>(null);

  const outcomeRef = useRef<HTMLParagraphElement>(null);

  // The button that ran is replaced by the role's next step: the outcome takes its focus.
  useEffect(() => {
    if (outcome && document.activeElement === document.body) outcomeRef.current?.focus();
  }, [outcome]);

  function run(role: Role, action: RoleAction) {
    if (busy) return;
    setRunning({ role, action });
    setOutcome(null);
    startAction(async () => {
      try {
        // The action refreshes this page's data, so the cards follow it.
        const result = await ACTIONS[action](role);
        if (result.status === "ok" && action === "add" && result.needsOnboarding) {
          router.push(`/onboarding?role=${role}`);
          return;
        }
        setOutcome({ ok: result.status === "ok", message: result.message });
      } catch {
        setOutcome({ ok: false, message: FAILED[action] });
      }
    });
  }

  const button = (role: Role, action: RoleAction, label: string, loadingLabel: string) => {
    const mine = busy && running?.role === role && running.action === action;
    return (
      <Button
        variant={action === "remove" ? "quiet" : "secondary"}
        size="sm"
        loading={mine}
        loadingLabel={loadingLabel}
        aria-disabled={(busy && !mine) || undefined}
        onClick={() => run(role, action)}
      >
        {label}
        {action === "remove" && <span className="sr-only"> {roleLabel(role)} role</span>}
      </Button>
    );
  };

  const link = (href: string, label: string, role: Role, primary = false) => (
    <Link href={href} className={buttonClass({ variant: primary ? "primary" : "secondary", size: "sm" })}>
      {label}
      <span className="sr-only"> ({roleLabel(role)})</span>
    </Link>
  );

  function actionsFor(role: Role) {
    const onboarding = `/onboarding?role=${role}`;
    switch (states[role]) {
      case "held":
        return (
          <>
            {activeRole !== role && button(role, "switch", `Switch to ${roleLabel(role)}`, "Switching…")}
            {savedRoles[role] || role === "investor"
              ? link(`/dashboard/profile?role=${role}`, "Edit profile", role)
              : link(onboarding, "Finish profile", role, activeRole === role)}
            {!(role === "founder" && onTeam) && button(role, "remove", "Remove", "Removing…")}
          </>
        );
      case "verify":
        return (
          <>
            {link(onboarding, "Verify", role, true)}
            {button(role, "remove", "Remove", "Removing…")}
          </>
        );
      case "pending":
        return null;
      case "declined":
        return declined?.reapply.can ? link(onboarding, "Apply again", role) : null;
      default:
        return role === "investor"
          ? link(onboarding, "Apply", role)
          : button(role, "add", `Add ${roleLabel(role)}`, "Adding…");
    }
  }

  function noteFor(role: Role): string | null {
    switch (states[role]) {
      case "held":
        return role === "founder" && onTeam ? "Your place on a startup's team keeps this role." : null;
      case "verify":
        return "Opens once you verify your Stanford email.";
      case "pending":
        return "An admin is reviewing your application.";
      case "declined": {
        const again = declined?.reapply;
        const when = again && !again.can && again.from ? `You can apply again on ${formatAbsoluteDate(again.from)}.` : null;
        return [declined?.reason, when].filter(Boolean).join(" ") || null;
      }
      default:
        return role !== "investor" && savedRoles[role] ? "Your saved profile comes back with it." : null;
    }
  }

  return (
    <div>
      <ul className="space-y-2">
        {ROLES.map(({ value: role, label, description }) => {
          const state = states[role];
          const note = noteFor(role);
          return (
            // One light card per role: name and line on the left, its actions at
            // the right while they fit, else on their own line below.
            <li
              key={role}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-paper border border-rule bg-paper-board px-4 py-3.5 text-ink"
            >
              <div className="min-w-0 flex-1 basis-56">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className={cn(SMALL, "font-semibold text-ink")}>{label}</h3>
                  {state === "held" && activeRole === role && <StatusTag tone="ok">Active</StatusTag>}
                  {state === "verify" && <StatusTag tone="muted">Locked</StatusTag>}
                  {state === "pending" && <StatusTag tone="muted">Pending</StatusTag>}
                  {state === "declined" && <StatusTag tone="muted">Declined</StatusTag>}
                </div>
                <p className={cn(SMALL, "mt-0.5 text-ink-2")}>{description}</p>
                {note && <p className={cn(SMALL, "mt-1 break-words text-ink-3")}>{note}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">{actionsFor(role)}</div>
            </li>
          );
        })}
      </ul>
      <p
        ref={outcomeRef}
        tabIndex={-1}
        aria-live="polite"
        className={outcome ? cn("mt-3 text-sm leading-5 outline-none", outcome.ok ? "text-ok" : "text-danger") : "sr-only"}
      >
        {outcome?.message}
      </p>
    </div>
  );
}
