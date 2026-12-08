import { APP_FOCUS } from "@/components/app/ui";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Shared classes for the site header, the phone menu and the account menu, in
// both systems: "marketing" over the scenes (DESIGN.md §1) and "app", the
// graphite dashboards (§2). Plain strings, so server and client code share them.

export type NavVariant = "marketing" | "app";

/** The marketing focus ring: 2px gold, offset 2px, in place of shadcn's grey ring. */
export const SITE_FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 focus-visible:ring-0";

export const FOCUS: Record<NavVariant, string> = { marketing: SITE_FOCUS, app: APP_FOCUS };

/**
 * On touch screens, stretches a 32px header item's hit area to 44px tall
 * (DESIGN.md §3.2) without changing how it looks. Only vertically, so
 * neighbouring items never overlap; mouse hover areas stay as they were.
 */
export const HIT_44 =
  "relative [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:inset-x-0 [@media(pointer:coarse)]:after:-inset-y-1.5 [@media(pointer:coarse)]:after:content-['']";

/** Text links in the header row (Browse startups, Dashboard), with the current one marked. */
export const HEADER_LINK: Record<NavVariant, { base: string; current: string }> = {
  marketing: {
    base: cn(
      "inline-flex h-8 items-center whitespace-nowrap rounded-md px-2.5 text-sm text-zinc-200 underline-offset-[6px] transition-colors hover:bg-white/5 hover:text-white",
      HIT_44,
      SITE_FOCUS,
    ),
    current: "text-white underline decoration-amber-200/80 decoration-2",
  },
  app: {
    base: cn(
      "inline-flex h-8 items-center whitespace-nowrap rounded-sm px-2.5 font-mono text-[13px] text-app-muted underline-offset-[6px] transition-colors duration-[120ms] hover:bg-app-raised hover:text-app-text",
      HIT_44,
      APP_FOCUS,
    ),
    current: "text-app-text underline decoration-app-gold",
  },
};

/** The header's bordered buttons: Sign in and the account menu's trigger. */
export const HEADER_BUTTON: Record<NavVariant, string> = {
  marketing: cn(buttonVariants({ variant: "outline", size: "sm" }), "text-sm text-zinc-100", HIT_44, SITE_FOCUS),
  app: cn(
    "inline-flex h-8 items-center justify-center gap-2 whitespace-nowrap rounded-sm border border-app-line-strong bg-app-surface px-3 font-mono text-[13px] text-app-text transition-colors duration-[120ms] hover:bg-app-raised [&_svg]:size-4 [&_svg]:shrink-0",
    HIT_44,
    APP_FOCUS,
  ),
};

/** The 32px square icon buttons in the header row (menu, sun/moon), with a 44px hit area. */
export const ICON_BUTTON: Record<NavVariant, string> = {
  marketing: cn(
    buttonVariants({ variant: "outline", size: "sm" }),
    "relative w-8 shrink-0 px-0 after:absolute after:-inset-1.5 after:content-['']",
    SITE_FOCUS,
  ),
  app: cn(
    "relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-app-line-strong bg-app-surface text-app-text transition-colors duration-[120ms] hover:bg-app-raised after:absolute after:-inset-1.5 after:content-[''] [&_svg]:size-4",
    APP_FOCUS,
  ),
};

/** The phone menu's main items: large, at least 56px tall, the current one marked with a bar. */
export const MENU_ITEM: Record<NavVariant, { base: string; current: string }> = {
  marketing: {
    base: cn(
      "flex min-h-14 w-full items-center rounded-md border-l-2 border-transparent px-4 text-2xl font-semibold tracking-tight text-white transition-colors hover:bg-white/5",
      SITE_FOCUS,
    ),
    current: "border-amber-200 bg-white/[0.04]",
  },
  app: {
    base: cn(
      "flex min-h-14 w-full items-center rounded-sm border-l-2 border-transparent px-4 text-xl font-medium text-app-text transition-colors duration-[120ms] hover:bg-app-raised",
      APP_FOCUS,
    ),
    current: "border-app-gold bg-app-surface",
  },
};

/** The phone menu's smaller rows (Settings, Sign out, About, the sun/moon switch): 48px tall. */
export const MENU_ROW: Record<NavVariant, { base: string; current: string }> = {
  marketing: {
    base: cn(
      "flex min-h-12 w-full items-center gap-3 rounded-md border-l-2 border-transparent px-4 text-left text-base text-zinc-200 transition-colors hover:bg-white/5 hover:text-white [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-zinc-400",
      SITE_FOCUS,
    ),
    current: "border-amber-200 text-white",
  },
  app: {
    base: cn(
      "flex min-h-12 w-full items-center gap-3 rounded-sm border-l-2 border-transparent px-4 text-left text-base text-app-muted transition-colors duration-[120ms] hover:bg-app-raised hover:text-app-text [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-app-faint",
      APP_FOCUS,
    ),
    current: "border-app-gold text-app-text",
  },
};

/** A small caption in the phone menu ("Signed in as ..."). */
export const MENU_CAPTION: Record<NavVariant, string> = {
  marketing: "truncate px-4 text-sm text-zinc-400",
  app: "truncate px-4 font-mono text-xs text-app-faint",
};
