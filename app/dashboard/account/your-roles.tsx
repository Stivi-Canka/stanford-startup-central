"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { addAccountRole, removeAccountRole, switchActiveRole } from "@/app/actions/account";
import { Button, buttonClass } from "@/components/paper/button";
import { StatusTag } from "@/components/paper/marks";
import { useToast } from "@/components/paper/toast";
import { META, SMALL } from "@/components/paper/tokens";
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
          // The status line under the cards answers in place, so no toast.
          setStatusMessage(res.message);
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
            // This one leaves the page, so it's the only success that toasts.
            toast({ message: res.message, tone: "ok" });
            router.push(`/onboarding?role=${role}`);
            return;
          }
          setStatusMessage(res.message);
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
        setStatusMessage(res.message);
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
      <div className="space-y-2">
        {ROLES.map((item) => {
          const role = item.value;
          const held = activeRoles.includes(role);
          const isActive = held && activeRole === role;
          const hasSavedProfile = savedRoles[role];
          const isBusy = pending !== null;
          const isThisPending = pending?.role === role;

          return (
            // One light card per role: name and line on the left, its actions at
            // the right while they fit, else on their own line below.
            <div
              key={role}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-paper border border-rule bg-paper-board px-4 py-3.5 text-ink"
            >
              <div className="min-w-0 flex-1 basis-56">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className={cn(SMALL, "font-semibold text-ink")}>{item.label}</h3>
                  {isActive && <StatusTag tone="ok">Active</StatusTag>}
                  {held && !hasSavedProfile && <StatusTag tone="muted">Needs onboarding</StatusTag>}
                </div>
                <p className={cn(SMALL, "mt-0.5 text-ink-2")}>{item.description}</p>
                {!held && hasSavedProfile && (
                  <p className={cn(META, "mt-1.5")}>Saved profile ready to restore</p>
                )}
                {role === "founder" && hasStartup && (
                  <p className={cn(SMALL, "mt-1 text-ink-3")}>Removing this role keeps your startup listed.</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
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
        <p className={cn(SMALL, "text-ink-2")}>Add a role to open its dashboard.</p>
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
