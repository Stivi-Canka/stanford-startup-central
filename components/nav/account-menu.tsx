"use client";

import { ChevronDown, UserRound } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { signOut } from "@/app/actions/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { HEADER_BUTTON, type NavVariant } from "./styles";

const CONTENT: Record<NavVariant, string> = {
  marketing:
    "dark w-60 rounded-md border-white/10 bg-[#070a12]/95 p-1 text-white shadow-2xl shadow-black/50 backdrop-blur-md motion-reduce:data-[state=closed]:animate-none motion-reduce:data-[state=open]:animate-none",
  app: "w-60 rounded-sm border-app-line-strong bg-app-raised p-1 text-app-text shadow-none data-[state=open]:animate-none data-[state=closed]:animate-none",
};
// 44px rows, so they're easy to hit on tablets too; a gold ring on keyboard focus.
const ITEM: Record<NavVariant, string> = {
  marketing:
    "min-h-11 cursor-pointer rounded-md px-3 text-sm text-zinc-200 focus:bg-white/10 focus:text-white focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-200",
  app: "min-h-11 cursor-pointer rounded-sm px-3 text-sm text-app-text focus:bg-app-line focus:text-app-text focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-app-gold",
};
const SEPARATOR: Record<NavVariant, string> = { marketing: "bg-white/10", app: "bg-app-line" };

/**
 * The signed-in visitor's menu in the header: a neutral icon and their name
 * (or email), opening Dashboard, Settings and Sign out. Keyboard and focus
 * handling come from Radix (focus moves into the menu, Esc closes it and
 * returns focus to the button). Sign out submits the signOut Server Action
 * through a form outside the menu, which stays mounted after the menu closes.
 */
export function AccountMenu({ name, email, variant }: { name: string; email: string | null; variant: NavVariant }) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <>
      <form ref={form} action={signOut} hidden />
      <DropdownMenu>
        <DropdownMenuTrigger className={cn(HEADER_BUTTON[variant], "max-w-[13rem] gap-2 px-2.5")}>
          <UserRound aria-hidden="true" strokeWidth={1.5} />
          <span className="sr-only">Account menu, signed in as </span>
          {/* Below md only the icon shows; the name stays in the button's accessible name. */}
          <span className="min-w-0 truncate max-md:sr-only">{name}</span>
          <ChevronDown aria-hidden="true" strokeWidth={1.5} className={variant === "app" ? "text-app-faint" : "text-zinc-400"} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} className={CONTENT[variant]}>
          <DropdownMenuLabel className="px-3 py-2 font-normal">
            <span className={cn("block text-xs", variant === "app" ? "font-mono text-app-faint" : "text-zinc-400")}>Signed in as</span>
            <span className="block truncate text-sm font-medium">{name}</span>
            {email && email !== name && (
              <span className={cn("block truncate text-xs", variant === "app" ? "text-app-muted" : "text-zinc-400")}>{email}</span>
            )}
          </DropdownMenuLabel>
          <DropdownMenuSeparator className={SEPARATOR[variant]} />
          <DropdownMenuItem asChild className={ITEM[variant]}>
            <Link href="/dashboard">Dashboard</Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className={ITEM[variant]}>
            <Link href="/dashboard/account">Settings</Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator className={SEPARATOR[variant]} />
          <DropdownMenuItem className={ITEM[variant]} onSelect={() => form.current?.requestSubmit()}>
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
