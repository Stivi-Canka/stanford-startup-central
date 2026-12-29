"use client";

import { Check, Loader2, Plus, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { signOut } from "@/app/actions/auth";
import { VerifiedBadge } from "@/components/paper/marks";
import { Menu, MenuContent, MenuGroup, MenuItem, MenuSeparator, MenuTrigger } from "@/components/paper/menu";
import { MEMBER_LABEL, PENDING_INVESTOR_LABEL, ROLES_HREF } from "@/lib/access";
import { roleLabel, type Role } from "@/lib/profiles";
import { cn } from "@/lib/utils";
import { useRoleSwitch } from "./role-switcher";
import { ICON_BUTTON } from "./styles";

/**
 * The signed-in visitor's menu in the header: a 36px account button (in the
 * sky's tone) opening a paper menu with who's signed in (+ Stanford-verified
 * badge when verified), a 1-click Dashboard mode switcher for held roles (a
 * waiting investor application shows as "Investor (pending)"),
 * Dashboard, Profile, Settings, Admin (admins only), and Sign out. Active links and modes are marked
 * with ink colour and semibold weight (no underline). Radix handles focus
 * (into the menu, Esc closes and returns focus to the button). Sign out submits
 * the signOut Server Action through a form outside the menu, which stays
 * mounted after the menu closes.
 */
export function AccountMenu({
  name,
  email,
  activeRole,
  roles,
  investorPending,
  stanfordVerified,
  isAdmin = false,
}: {
  name: string;
  email: string | null;
  activeRole: Role | null;
  roles: Role[];
  investorPending: boolean;
  stanfordVerified: boolean;
  /** On the admin allowlist (checked on the server): show the Admin item. */
  isAdmin?: boolean;
}) {
  const form = useRef<HTMLFormElement>(null);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { currentRole, switchingTo, switchTo } = useRoleSwitch(activeRole);

  const isProfile = pathname === "/dashboard/profile" || pathname.startsWith("/dashboard/profile/");
  const isSettings = pathname === "/dashboard/account" || pathname.startsWith("/dashboard/account/");
  const isAdminArea = pathname === "/admin" || pathname.startsWith("/admin/");
  const isDashboard = !isProfile && !isSettings && (pathname === "/dashboard" || pathname.startsWith("/dashboard/"));

  return (
    <>
      <form ref={form} action={signOut} hidden />
      <Menu open={open} onOpenChange={(next) => { if (!switchingTo) setOpen(next); }}>
        <MenuTrigger title="Account menu" className={ICON_BUTTON.scene}>
          <UserRound aria-hidden="true" strokeWidth={1.5} />
          <span className="sr-only">Account menu, signed in as {name}</span>
        </MenuTrigger>
        <MenuContent align="end" sideOffset={8} collisionPadding={12} className="w-60">
          <div className="px-2.5 pb-2 pt-1.5">
            {/* The name and email lead; the label stays for screen readers. */}
            <p className="sr-only">Signed in as</p>
            <div className="flex items-center gap-1.5">
              <p className="min-w-0 truncate text-sm font-semibold leading-5 text-ink">{name}</p>
              {stanfordVerified && <VerifiedBadge compact />}
            </div>
            {email && email !== name && (
              // Wraps rather than truncates, so the whole address shows in the 240px menu;
              // the <wbr> lets it break before the @ rather than at a hyphen.
              <p className="mt-0.5 text-sm leading-5 text-ink-2 [overflow-wrap:anywhere]">
                {email.includes("@") ? (
                  <>
                    {email.slice(0, email.lastIndexOf("@"))}
                    <wbr />
                    {email.slice(email.lastIndexOf("@"))}
                  </>
                ) : (
                  email
                )}
              </p>
            )}
          </div>

          <MenuSeparator />
          <MenuGroup aria-label="Dashboard mode">
            <p className="px-2.5 pb-1 pt-1.5 font-mono text-xs leading-4 text-ink-3">Dashboard mode</p>
            {roles.length === 0 && (
              // Nothing to switch between yet: say which dashboard this is.
              <div className="flex items-center justify-between px-2.5 py-2 text-sm font-semibold leading-5 text-ink">
                {MEMBER_LABEL}
                <Check aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
              </div>
            )}
            {roles.map((role) => {
              const isActive = currentRole === role;
              const isPending = switchingTo === role;
              return (
                <MenuItem
                  key={role}
                  role="menuitemradio"
                  aria-checked={isActive}
                  disabled={switchingTo !== null}
                  onSelect={(event) => {
                    if (isActive) return;
                    event.preventDefault();
                    void switchTo(role, { onDone: () => setOpen(false) });
                  }}
                  className={cn(
                    "justify-between",
                    isActive ? "font-semibold text-ink [&>svg]:text-ink" : "text-ink-2 hover:text-ink",
                  )}
                >
                  <span>{roleLabel(role)}</span>
                  {isPending ? (
                    <Loader2 aria-hidden="true" className="h-4 w-4 motion-safe:animate-spin" strokeWidth={1.5} />
                  ) : isActive ? (
                    <Check aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
                  ) : null}
                </MenuItem>
              );
            })}
            {investorPending && (
              <MenuItem asChild className="text-ink-3 hover:text-ink">
                <Link href={ROLES_HREF}>{PENDING_INVESTOR_LABEL}</Link>
              </MenuItem>
            )}
            {roles.length + (investorPending ? 1 : 0) < 3 && (
              <MenuItem asChild className="text-ink-3 hover:text-ink">
                <Link href={ROLES_HREF}>
                  <Plus aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
                  Add a role
                </Link>
              </MenuItem>
            )}
          </MenuGroup>

          <MenuSeparator />
          <MenuItem asChild className={isDashboard ? "font-semibold text-ink" : "text-ink-2 hover:text-ink"}>
            <Link href="/dashboard" aria-current={pathname === "/dashboard" ? "page" : isDashboard ? "true" : undefined}>
              Dashboard
            </Link>
          </MenuItem>
          <MenuItem asChild className={isProfile ? "font-semibold text-ink" : "text-ink-2 hover:text-ink"}>
            <Link
              href="/dashboard/profile"
              aria-current={pathname === "/dashboard/profile" ? "page" : isProfile ? "true" : undefined}
            >
              Profile
            </Link>
          </MenuItem>
          <MenuItem asChild className={isSettings ? "font-semibold text-ink" : "text-ink-2 hover:text-ink"}>
            <Link
              href="/dashboard/account"
              aria-current={pathname === "/dashboard/account" ? "page" : isSettings ? "true" : undefined}
            >
              Settings
            </Link>
          </MenuItem>
          {isAdmin && (
            <MenuItem asChild className={isAdminArea ? "font-semibold text-ink" : "text-ink-2 hover:text-ink"}>
              <Link href="/admin" aria-current={pathname === "/admin" ? "page" : isAdminArea ? "true" : undefined}>
                Admin
              </Link>
            </MenuItem>
          )}
          <MenuSeparator />
          <MenuItem onSelect={() => form.current?.requestSubmit()} className="text-ink-2 hover:text-ink">
            Sign out
          </MenuItem>
        </MenuContent>
      </Menu>
    </>
  );
}
