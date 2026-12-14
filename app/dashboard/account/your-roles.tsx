"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { addAccountRole, removeAccountRole, switchActiveRole } from "@/app/actions/account";
import { Button, buttonClass } from "@/components/paper/button";
import { PaperTag } from "@/components/paper/marks";
import { useToast } from "@/components/paper/toast";
import { META } from "@/components/paper/tokens";
import { ROLES, roleLabel, type Role } from "@/lib/profiles";
import { cn } from "@/lib/utils";

// Multi-role management in Settings (DESIGN.md §6.8): displays Student, Founder
// and Investor as individual paper-board cards. Users can hold multiple roles at
// once, switch active dashboard mode, add a role (running onboarding if no saved
// profile exists yet), or remove a role (hiding its profile without deleting
// saved answers).

type RoleAction = "switch" | "add" | "remove";

export function YourRolesManager({
  initialActiveRole,
  initialRoles,
  savedRoles,
  hasStartup,
}: {
  initialActiveRole: Role | null;
  initialRoles: Role[];
  savedRoles: Record<Role, boolean>;
  hasStartup: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [activeRole, setActiveRole] = useState<Role | null>(initialActiveRole);
  const [activeRoles, setActiveRoles] = useState<Role[]>(initialRoles);
  const [pending, setPending] = useState<{ role: Role; action: RoleAction } | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<{ message: string; role: Role; action: RoleAction } | null>(null);
  const busyRef = useRef(false);

  const initialRolesKey = initialRoles.join(",");
  useEffect(() => {
    setActiveRole(initialActiveRole);
    setActiveRoles(initialRoles);
    // Sync when server props refresh after mutations.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialActiveRole, initialRolesKey]);

  async function runAction(role: Role, action: RoleAction) {
    if (busyRef.current) return;
    busyRef.current = true;
    setPending({ role, action });
    setErrorState(null);
    setStatusMessage(null);

    const label = roleLabel(role);

    try {
      if (action === "switch") {
        const res = await switchActiveRole(role);
        if (res.status === "ok") {
          setActiveRole(res.activeRole ?? role);
          if (res.roles) setActiveRoles(res.roles);
          setStatusMessage(res.message);
          toast({ message: res.message, tone: "ok" });
          router.refresh();
          return;
        }
        setErrorState({ message: res.message, role, action });
        toast({ message: res.message, tone: "danger" });
        return;
      }

      if (action === "add") {
        const res = await addAccountRole(role);
        if (res.status === "ok") {
          if (res.activeRole !== undefined) setActiveRole(res.activeRole);
          if (res.roles) setActiveRoles(res.roles);
          if (res.needsOnboarding) {
            toast({ message: res.message, tone: "ok" });
            router.push(`/onboarding?role=${role}`);
            return;
          }
          setStatusMessage(res.message);
          toast({ message: res.message, tone: "ok" });
          router.refresh();
          return;
        }
        setErrorState({ message: res.message, role, action });
        toast({ message: res.message, tone: "danger" });
        return;
      }

      const res = await removeAccountRole(role);
      if (res.status === "ok") {
        if (res.activeRole !== undefined) setActiveRole(res.activeRole);
        if (res.roles) setActiveRoles(res.roles);
        const removedSummary = `${label} role removed. Your saved answers are kept.`;
        setStatusMessage(removedSummary);
        toast({ message: removedSummary, tone: "ok" });
        router.refresh();
        return;
      }
      setErrorState({ message: res.message, role, action });
      toast({ message: res.message, tone: "danger" });
    } catch {
      const fallback =
        action === "switch"
          ? `Couldn't switch to ${label} mode. Please try again.`
          : action === "add"
            ? `Couldn't add the ${label} role. Please try again.`
            : `Couldn't remove the ${label} role. Please try again.`;
      setErrorState({ message: fallback, role, action });
      toast({ message: fallback, tone: "danger" });
    } finally {
      busyRef.current = false;
      setPending(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {ROLES.map((item) => {
          const role = item.value;
          const held = activeRoles.includes(role);
          const isActive = held && activeRole === role;
          const hasSavedProfile = savedRoles[role];
          const isBusy = pending !== null;
          const isThisPending = pending?.role === role;

          return (
            <div
              key={role}
              className="rounded-paper border border-rule-strong bg-paper-board p-4 text-ink"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[15px] font-semibold leading-5 text-ink">{item.label}</h3>
                  {isActive && <PaperTag tone="ok">Active mode</PaperTag>}
                  {held && !hasSavedProfile && <PaperTag tone="muted">Needs onboarding</PaperTag>}
                </div>
                <p className="mt-1 text-sm leading-5 text-ink-2">{item.description}</p>
                {!held && hasSavedProfile && (
                  <p className={cn(META, "mt-1.5")}>Saved profile ready to restore</p>
                )}
                {role === "founder" && hasStartup && (
                  <p className={cn(META, "mt-1.5")}>
                    {held
                      ? "Your startup stays listed if you remove this role unless you hide or delete it from the founder dashboard."
                      : "Your startup stays listed unless you re-add Founder and hide or delete it from the founder dashboard."}
                  </p>
                )}
              </div>

              <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-rule pt-3">
                {held ? (
                  <>
                    {!isActive && (
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={isThisPending && pending.action === "switch"}
                        loadingLabel="Switching…"
                        disabled={isBusy && !isThisPending}
                        onClick={() => void runAction(role, "switch")}
                      >
                        Switch to {item.label}
                      </Button>
                    )}

                    {hasSavedProfile ? (
                      <Link
                        href={`/dashboard/profile?role=${role}`}
                        className={buttonClass({ variant: "secondary", size: "sm" })}
                      >
                        Edit profile
                        <span className="sr-only"> ({item.label})</span>
                      </Link>
                    ) : (
                      <Link
                        href={`/onboarding?role=${role}`}
                        className={buttonClass({ variant: isActive ? "primary" : "secondary", size: "sm" })}
                      >
                        Complete onboarding
                        <span className="sr-only"> ({item.label})</span>
                      </Link>
                    )}

                    <Button
                      variant="quiet"
                      size="sm"
                      loading={isThisPending && pending.action === "remove"}
                      loadingLabel="Removing…"
                      disabled={isBusy && !isThisPending}
                      onClick={() => void runAction(role, "remove")}
                      // Phones: its own row, text aligned with the buttons above (padding pulled back).
                      className="max-sm:-ml-3.5 max-sm:basis-full max-sm:justify-start sm:ml-auto"
                    >
                      Remove
                      <span className="sr-only"> {item.label} role</span>
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={isThisPending && pending.action === "add"}
                    loadingLabel="Adding…"
                    disabled={isBusy && !isThisPending}
                    onClick={() => void runAction(role, "add")}
                  >
                    Add {item.label}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {activeRoles.length === 0 && (
        <p className={META}>No active roles right now. Add any role above to open its dashboard.</p>
      )}

      {errorState && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-paper border border-danger/50 bg-paper-sheet px-3.5 py-2.5 text-sm text-danger"
        >
          <span className="min-w-0 flex-1">{errorState.message}</span>
          <Button
            variant="quiet"
            size="xs"
            disabled={pending !== null}
            onClick={() => void runAction(errorState.role, errorState.action)}
            className="text-danger hover:bg-danger/[0.06] hover:text-danger"
          >
            Retry
          </Button>
        </div>
      )}

      {!errorState && statusMessage && (
        <p role="status" aria-live="polite" className="text-sm leading-5 text-ok">
          {statusMessage}
        </p>
      )}
    </div>
  );
}
