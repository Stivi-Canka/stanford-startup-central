"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { signOut } from "@/app/actions/auth";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/paper/menu";
import { ICON_BUTTON } from "./styles";

/**
 * The signed-in visitor's menu in the header: a 36px account button (in the
 * sky's tone) opening a paper menu with who's signed in, Dashboard, Profile,
 * Settings, and Sign out. Active links are marked with ink colour and semibold
 * weight (no underline). Radix handles focus (into the menu, Esc closes and
 * returns focus to the button). Sign out submits the signOut Server Action
 * through a form outside the menu, which stays mounted after the menu closes.
 */
export function AccountMenu({ name, email }: { name: string; email: string | null }) {
  const form = useRef<HTMLFormElement>(null);
  const pathname = usePathname();

  const isProfile = pathname === "/dashboard/profile" || pathname.startsWith("/dashboard/profile/");
  const isSettings = pathname === "/dashboard/account" || pathname.startsWith("/dashboard/account/");
  const isDashboard = !isProfile && !isSettings && (pathname === "/dashboard" || pathname.startsWith("/dashboard/"));

  return (
    <>
      <form ref={form} action={signOut} hidden />
      <Menu>
        <MenuTrigger className={ICON_BUTTON.scene}>
          <UserRound aria-hidden="true" strokeWidth={1.5} />
          <span className="sr-only">Account menu, signed in as {name}</span>
        </MenuTrigger>
        <MenuContent align="end" className="w-64">
          <div className="px-2.5 pb-2 pt-1.5">
            <p className="font-mono text-xs leading-4 text-ink-3">Signed in as</p>
            <p className="mt-0.5 truncate text-sm font-semibold text-ink">{name}</p>
            {email && email !== name && <p className="truncate text-[13px] text-ink-2">{email}</p>}
          </div>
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
          <MenuSeparator />
          <MenuItem onSelect={() => form.current?.requestSubmit()} className="text-ink-2 hover:text-ink">
            Sign out
          </MenuItem>
        </MenuContent>
      </Menu>
    </>
  );
}
