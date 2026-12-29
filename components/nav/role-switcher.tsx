"use client";

import { Check, Loader2, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { switchActiveRole } from "@/app/actions/account";
import { useToast } from "@/components/paper/toast";
import { EASE, FOCUS, LINK, TOUCH } from "@/components/paper/tokens";
import { MEMBER_LABEL, PENDING_INVESTOR_LABEL, ROLES_HREF } from "@/lib/access";
import { roleLabel, type Role } from "@/lib/profiles";
import { cn } from "@/lib/utils";
import { MENU_CAPTION } from "./styles";

// Shared client helper and mobile-menu control for 1-tap dashboard mode
// switching (DESIGN.md §6.1). Used by AccountMenu (desktop dropdown) and
// MenuSignedIn (phone full-screen paper menu).

/** Dashboard sub-routes that `role` has no tab for, or that show another role's view of it. */
function leavesDashboardPath(pathname: string, role: Role): boolean {
  if (pathname === "/dashboard/opportunities" || pathname === "/dashboard/matches") return role !== "student";
  if (pathname === "/dashboard/discover") return role !== "investor";
  return (
    pathname === "/dashboard/startup" ||
    pathname.startsWith("/dashboard/startup/") ||
    pathname === "/dashboard/following" ||
    pathname.startsWith("/dashboard/following/") ||
    pathname === "/dashboard/feed" ||
    pathname.startsWith("/dashboard/feed/")
  );
}

export function useRoleSwitch(activeRole: Role | null) {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();

  const [currentRole, setCurrentRole] = useState<Role | null>(activeRole);
  const [switchingTo, setSwitchingTo] = useState<Role | null>(null);
  const switchingRef = useRef(false);

  useEffect(() => {
    setCurrentRole(activeRole);
  }, [activeRole]);

  const switchTo = useCallback(
    async (role: Role, options?: { onDone?: () => void }) => {
      if (switchingRef.current || role === currentRole) return;
      switchingRef.current = true;
      const previous = currentRole;
      setSwitchingTo(role);
      setCurrentRole(role);

      try {
        const res = await switchActiveRole(role);
        if (res.status === "ok") {
          setCurrentRole(res.activeRole ?? role);
          toast({ message: res.message, tone: "ok" });
          options?.onDone?.();

          if (res.needsOnboarding) {
            router.push(`/onboarding?role=${role}`);
          } else if (leavesDashboardPath(pathname, role)) {
            router.push("/dashboard");
            router.refresh();
          } else if (
            pathname === "/dashboard/profile" &&
            typeof window !== "undefined" &&
            new URLSearchParams(window.location.search).has("role")
          ) {
            router.push("/dashboard/profile");
            router.refresh();
          } else {
            router.refresh();
          }
          return;
        }

        setCurrentRole(previous);
        options?.onDone?.();
        toast({
          message: res.message,
          tone: "danger",
          action: { label: "Retry", onClick: () => void switchTo(role) },
        });
      } catch {
        setCurrentRole(previous);
        options?.onDone?.();
        toast({
          message: "Couldn't switch dashboard mode.",
          tone: "danger",
          action: { label: "Retry", onClick: () => void switchTo(role) },
        });
      } finally {
        switchingRef.current = false;
        setSwitchingTo(null);
      }
    },
    [currentRole, pathname, router, toast],
  );

  return { currentRole, switchingTo, switchTo };
}

/** Compact 1-tap dashboard mode switcher for the phone paper menu. */
export function MobileRoleSwitcher({
  activeRole,
  roles,
  investorPending,
}: {
  activeRole: Role | null;
  roles: Role[];
  investorPending: boolean;
}) {
  const { currentRole, switchingTo, switchTo } = useRoleSwitch(activeRole);

  return (
    <div>
      <p className={MENU_CAPTION}>Dashboard mode</p>
      <div role="group" aria-label="Dashboard mode" className="mt-3 flex flex-wrap items-center gap-2">
        {roles.length === 0 && (
          <span className="inline-flex h-10 items-center gap-1.5 rounded-control border border-ink bg-paper-board px-3 text-sm font-semibold text-ink [@media(pointer:coarse)]:h-11">
            <Check aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            {MEMBER_LABEL}
          </span>
        )}
        {roles.map((role) => {
          const isActive = currentRole === role;
          const isPending = switchingTo === role;
          return (
            <button
              key={role}
              type="button"
              aria-pressed={isActive}
              aria-busy={isPending || undefined}
              aria-disabled={switchingTo !== null || undefined}
              onClick={() => void switchTo(role)}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-control border px-3 text-sm aria-disabled:pointer-events-none",
                TOUCH,
                EASE,
                FOCUS,
                isActive
                  ? "border-ink bg-paper-board font-semibold text-ink"
                  : "border-rule-strong bg-paper-sheet font-normal text-ink-2 hover:border-ink-2 hover:text-ink active:bg-paper-wash",
                switchingTo !== null && !isPending && "opacity-60",
              )}
            >
              {isPending ? (
                <Loader2 aria-hidden="true" className="h-4 w-4 shrink-0 motion-safe:animate-spin" strokeWidth={1.5} />
              ) : isActive ? (
                <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-ink" strokeWidth={1.5} />
              ) : null}
              <span>{roleLabel(role)}</span>
            </button>
          );
        })}
        {investorPending && (
          <Link
            href={ROLES_HREF}
            className={cn(
              "inline-flex h-10 items-center rounded-control border border-dashed border-rule-strong px-3 text-sm text-ink-2 hover:text-ink",
              TOUCH,
              EASE,
              FOCUS,
            )}
          >
            {PENDING_INVESTOR_LABEL}
          </Link>
        )}
        {roles.length + (investorPending ? 1 : 0) < 3 && (
          <Link
            href={ROLES_HREF}
            className={cn(
              LINK,
              "inline-flex min-h-10 items-center gap-1 px-1 text-sm text-ink-2 hover:text-ink [@media(pointer:coarse)]:min-h-11",
            )}
          >
            <Plus aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>Add a role</span>
          </Link>
        )}
      </div>
    </div>
  );
}
