"use client";

import { Check, Loader2, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { switchActiveRole } from "@/app/actions/account";
import { useToast } from "@/components/paper/toast";
import { EASE, FOCUS, LINK, TOUCH } from "@/components/paper/tokens";
import { roleLabel, type Role } from "@/lib/profiles";
import { cn } from "@/lib/utils";
import { MENU_CAPTION } from "./styles";

// Shared client helper and mobile-menu control for 1-tap dashboard mode
// switching (DESIGN.md §6.1). Used by AccountMenu (desktop dropdown) and
// MenuSignedIn (phone full-screen paper menu).

/** Dashboard sub-routes tied to a specific role's home view. */
function isRoleSpecificDashboardPath(pathname: string): boolean {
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
          } else if (isRoleSpecificDashboardPath(pathname)) {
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
          message: "Couldn't switch dashboard mode. Please try again.",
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
export function MobileRoleSwitcher({ activeRole, roles }: { activeRole: Role | null; roles: Role[] }) {
  const { currentRole, switchingTo, switchTo } = useRoleSwitch(activeRole);

  if (roles.length === 0) return null;

  return (
    <div>
      <p className={MENU_CAPTION}>Dashboard mode</p>
      <div role="group" aria-label="Dashboard mode" className="mt-2 flex flex-wrap items-center gap-2">
        {roles.map((role) => {
          const isActive = currentRole === role;
          const isPending = switchingTo === role;
          return (
            <button
              key={role}
              type="button"
              aria-pressed={isActive}
              aria-busy={isPending || undefined}
              disabled={switchingTo !== null}
              onClick={() => void switchTo(role)}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-control border px-3 text-sm disabled:pointer-events-none",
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
                <Loader2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0 motion-safe:animate-spin" strokeWidth={1.5} />
              ) : isActive ? (
                <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-ink" strokeWidth={1.5} />
              ) : null}
              <span>{roleLabel(role)}</span>
            </button>
          );
        })}
        {roles.length < 3 && (
          <Link
            href="/dashboard/account#your-roles"
            className={cn(
              LINK,
              "inline-flex min-h-10 items-center gap-1 px-1 text-sm text-ink-2 hover:text-ink [@media(pointer:coarse)]:min-h-11",
            )}
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
            <span>Add a role</span>
          </Link>
        )}
      </div>
    </div>
  );
}
