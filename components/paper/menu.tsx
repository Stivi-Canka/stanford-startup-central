"use client";

import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { FOCUS } from "./tokens";

// Menus (DESIGN.md): Radix dropdowns drawn as a white sheet laid on the page.
// Triggers look like inputs ("Sector: All"); the sort control is quiet.

export const Menu = Dropdown.Root;
export const MenuTrigger = Dropdown.Trigger;
export const MenuRadioGroup = Dropdown.RadioGroup;
export const MenuGroup = Dropdown.Group;

/** An input-like menu button, or a quiet one (no border) for the sort control. */
export function menuButtonClass({ quiet = false, className }: { quiet?: boolean; className?: string } = {}) {
  return cn(
    "inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-control text-sm leading-5 transition-colors duration-120 ease-out disabled:pointer-events-none disabled:border disabled:border-dashed disabled:border-rule-strong disabled:bg-paper-wash disabled:text-ink-3 [@media(pointer:coarse)]:h-11 [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0 [&>svg]:text-ink-2 [&>svg]:transition-transform data-[state=open]:[&>svg]:rotate-180 motion-reduce:[&>svg]:transition-none",
    quiet
      ? "px-2.5 text-ink hover:bg-paper-wash active:bg-paper-back data-[state=open]:bg-paper-wash"
      : "border border-field bg-paper-sheet px-3 text-ink hover:border-ink-2 active:border-ink active:bg-paper-wash aria-[invalid=true]:border-danger data-[state=open]:border-ink",
    FOCUS,
    className,
  );
}

/** "Sector: All": the name in ink-2, the value in ink, then a chevron. */
export const MenuButton = forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    name?: string;
    value: React.ReactNode;
    quiet?: boolean;
    /** Show only this part on narrow screens. The accessible name always includes both. */
    compact?: "name" | "value";
    loading?: boolean;
  }
>(function MenuButton({ name, value, compact, quiet, loading = false, disabled, className, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={menuButtonClass({ quiet, className })}
      {...props}
    >
      {name && (
        <span className={cn("text-ink-2", compact === "value" && "max-sm:sr-only", compact === "name" && "max-sm:font-semibold max-sm:text-ink")}>
          {name}<span className={compact === "name" ? "max-sm:sr-only" : undefined}>:</span>
        </span>
      )}
      <span className={cn("font-semibold", compact === "name" && "max-sm:sr-only", compact === "value" && "truncate")}>
        {value}
      </span>
      {loading ? (
        <Loader2 aria-hidden="true" className="motion-safe:animate-spin" strokeWidth={1.5} />
      ) : (
        <ChevronDown aria-hidden="true" strokeWidth={1.5} />
      )}
    </button>
  );
});

/**
 * The menu sheet. Menus render in a portal on <body>, so they explicitly force
 * light paper & ink ([color-scheme:light]). Below 640px it sits on the bottom
 * edge as a full-width sheet over an ink scrim (app/globals.css, [data-paper-menu]).
 */
export const MENU_SHEET =
  "z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-[200px] overflow-y-auto overscroll-contain rounded-control border border-rule-strong bg-paper-sheet p-1 text-ink shadow-menu [color-scheme:light]";

/**
 * A press outside an open menu only closes it. Radix gives the page back as
 * soon as the finger goes down, and touch browsers aim the click afterwards,
 * so it would open whatever link is underneath: drop that one click. The next
 * press or key ends the wait if no click came (the finger scrolled instead).
 */
function dropClickOfThisPress() {
  const stop = () => {
    window.removeEventListener("click", drop, true);
    window.removeEventListener("pointerdown", stop, true);
    window.removeEventListener("keydown", stop, true);
  };
  const drop = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    stop();
  };
  window.addEventListener("click", drop, true);
  window.addEventListener("pointerdown", stop, true);
  window.addEventListener("keydown", stop, true);
}

export const MenuContent = forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof Dropdown.Content>>(
  function MenuContent(
    { className, sideOffset = 6, collisionPadding = 12, align = "start", onPointerDownOutside, ...props },
    ref,
  ) {
    return (
      <Dropdown.Portal>
        <Dropdown.Content
          ref={ref}
          onPointerDownOutside={(event) => {
            onPointerDownOutside?.(event);
            if (!event.defaultPrevented) dropClickOfThisPress();
          }}
          // Phones restyle every paper menu as a bottom sheet (app/globals.css).
          data-paper-menu=""
          sideOffset={sideOffset}
          collisionPadding={collisionPadding}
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
  "relative flex h-9 cursor-default select-none items-center gap-2.5 rounded-paper px-2.5 text-sm text-ink outline-none transition-colors duration-120 ease-out focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold-ink focus-visible:[outline-style:solid] active:bg-paper-back data-[disabled]:pointer-events-none data-[highlighted]:bg-paper-wash data-[disabled]:text-ink-3 [@media(pointer:coarse)]:h-11 [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0 [&>svg]:text-ink-2";

export const MenuItem = forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof Dropdown.Item>>(
  function MenuItem({ className, ...props }, ref) {
    return <Dropdown.Item ref={ref} className={cn(MENU_ITEM, className)} {...props} />;
  },
);

/** A radio item: the chosen one carries a check at the right. */
export const MenuRadioItem = forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof Dropdown.RadioItem>>(
  function MenuRadioItem({ className, children, ...props }, ref) {
    return (
      <Dropdown.RadioItem
        ref={ref}
        className={cn(MENU_ITEM, "pr-8 data-[state=checked]:font-semibold", className)}
        {...props}
      >
        {children}
        <Dropdown.ItemIndicator className="absolute right-2.5 inline-flex">
          <Check aria-hidden="true" className="h-4 w-4 text-ink" strokeWidth={1.5} />
        </Dropdown.ItemIndicator>
      </Dropdown.RadioItem>
    );
  },
);

export function MenuSeparator({ className }: { className?: string }) {
  return <Dropdown.Separator className={cn("-mx-1 my-1 h-px bg-rule", className)} />;
}
