"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { signOut } from "@/app/actions/auth";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/paper/menu";
import { ICON_BUTTON, TO_SHEET } from "./styles";

/**
 * The signed-in visitor's menu in the header: a 36px account button (in the
 * sky's tone) opening a paper menu with who's signed in, Dashboard, Settings
 * and Sign out. On the homepage (`home`) its links carry the "to-sheet"
 * transition. Radix handles focus (into the menu, Esc closes and returns focus to the
 * button). Sign out submits the signOut Server Action through a form outside
 * the menu, which stays mounted after the menu closes.
 */
export function AccountMenu({ name, email, home }: { name: string; email: string | null; home: boolean }) {
  const types = home ? TO_SHEET : undefined;
  const form = useRef<HTMLFormElement>(null);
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
          <MenuItem asChild>
            <Link href="/dashboard" transitionTypes={types}>
              Dashboard
            </Link>
          </MenuItem>
          <MenuItem asChild>
            <Link href="/dashboard/account" transitionTypes={types}>
              Settings
            </Link>
          </MenuItem>
          <MenuSeparator />
          <MenuItem onSelect={() => form.current?.requestSubmit()}>Sign out</MenuItem>
        </MenuContent>
      </Menu>
    </>
  );
}
