"use client";

import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { FOCUS } from "./tokens";

// Menus (DESIGN.md §6.5): Radix dropdowns drawn as a white sheet laid on the
// page. Triggers look like inputs ("Sector: All"); the sort control is quiet.

export const Menu = Dropdown.Root;
export const MenuTrigger = Dropdown.Trigger;
export const MenuRadioGroup = Dropdown.RadioGroup;
export const MenuGroup = Dropdown.Group;

/** An input-like menu button, or a quiet one (no border) for the sort control. */
export function menuButtonClass({ quiet = false, className }: { quiet?: boolean; className?: string } = {}) {
  return cn(
    "inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md text-[15px] transition-colors duration-120 ease-out [@media(pointer:coarse)]:h-11 [&>svg]:h-3.5 [&>svg]:w-3.5 [&>svg]:shrink-0 [&>svg]:text-ink-2 [&>svg]:transition-transform data-[state=open]:[&>svg]:rotate-180 motion-reduce:[&>svg]:transition-none",
    quiet
      ? "px-2.5 text-ink hover:bg-paper-wash data-[state=open]:bg-paper-wash"
      : "border border-field bg-paper-sheet px-3 text-ink hover:border-ink-2 data-[state=open]:border-ink",
    FOCUS,
    className,
  );
}

/** "Sector: All": the name in ink-2, the value in ink, then a chevron. */
export const MenuButton = forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { name?: string; value: React.ReactNode; quiet?: boolean }
>(function MenuButton({ name, value, quiet, className, ...props }, ref) {
  return (
    <button ref={ref} type="button" className={menuButtonClass({ quiet, className })} {...props}>
      {name && <span className="text-ink-2">{name}:</span>}
      <span className="font-semibold">{value}</span>
      <ChevronDown aria-hidden="true" strokeWidth={1.5} />
    </button>
  );
});

/**
 * The menu sheet. Menus render in a portal on <body>, so they set the Print's
 * faces themselves (the font variables are defined on <html>).
 */
export const MENU_SHEET =
  "z-50 min-w-[200px] overflow-hidden rounded-md border border-rule-strong bg-paper-sheet p-1 text-ink shadow-menu [--font-mono:var(--font-plex-mono)] [--font-sans:var(--font-grotesk)] font-sans";

export const MenuContent = forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof Dropdown.Content>>(
  function MenuContent({ className, sideOffset = 6, align = "start", ...props }, ref) {
    return (
      <Dropdown.Portal>
        <Dropdown.Content
          ref={ref}
          sideOffset={sideOffset}
          align={align}
          className={cn(
            MENU_SHEET,
            "duration-120 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 motion-safe:data-[side=bottom]:slide-in-from-top-1 motion-safe:data-[side=top]:slide-in-from-bottom-1",
            className,
          )}
          {...props}
        />
      </Dropdown.Portal>
    );
  },
);

export const MENU_ITEM =
  "relative flex h-9 cursor-default select-none items-center gap-2.5 rounded px-2.5 text-sm text-ink outline-none transition-colors duration-120 ease-out data-[disabled]:pointer-events-none data-[highlighted]:bg-paper-wash data-[disabled]:opacity-45 [@media(pointer:coarse)]:h-11 [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0 [&>svg]:text-ink-2";

export const MenuItem = forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof Dropdown.Item>>(
  function MenuItem({ className, ...props }, ref) {
    return <Dropdown.Item ref={ref} className={cn(MENU_ITEM, className)} {...props} />;
  },
);

/** A radio item: the chosen one carries a check at the right. */
export const MenuRadioItem = forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof Dropdown.RadioItem>>(
  function MenuRadioItem({ className, children, ...props }, ref) {
    return (
      <Dropdown.RadioItem ref={ref} className={cn(MENU_ITEM, "pr-8 data-[state=checked]:font-semibold", className)} {...props}>
        {children}
        <Dropdown.ItemIndicator className="absolute right-2.5 inline-flex">
          <Check aria-hidden="true" className="h-3.5 w-3.5 text-ink" strokeWidth={2} />
        </Dropdown.ItemIndicator>
      </Dropdown.RadioItem>
    );
  },
);

export function MenuSeparator({ className }: { className?: string }) {
  return <Dropdown.Separator className={cn("-mx-1 my-1 h-px bg-rule", className)} />;
}
