"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { ICON_BUTTON_QUIET, MENU_ROW } from "@/components/nav/styles";
import { getSkyView, subscribeSkyView, toggleSky, type SkyView } from "@/lib/sky-time";
import { cn } from "@/lib/utils";

/**
 * The icon follows html[data-sky], which lib/paper-tint.ts sets before first
 * paint, so a day visitor never sees the moon flip to the sun at hydration.
 * Without that attribute (no JavaScript) the moon shows, as before.
 */
function SkyIcon() {
  return (
    <>
      <Sun aria-hidden="true" strokeWidth={1.5} className="hidden [html[data-sky=day]_&]:block" />
      <Moon aria-hidden="true" strokeWidth={1.5} className="[html[data-sky=day]_&]:hidden" />
    </>
  );
}

/**
 * The sky's sun/moon button, in the header on every page (DESIGN.md §6.1). It
 * shows what the sky shows (Stanford time by default) and switches between day
 * and night for the rest of the visit (lib/sky-time.ts); the paper's tint follows.
 * `"icon"` (default) is the 36px header button; `"menu"` is a row for the
 * phone menu, with its label.
 */
export function SkyModeToggle({ variant = "icon", className }: { variant?: "icon" | "menu"; className?: string }) {
  const view = useSyncExternalStore(subscribeSkyView, getSkyView, () => "night" as SkyView);
  const next = view === "day" ? "night" : "day";
  const label = `Switch to ${next}`;

  if (variant === "menu") {
    return (
      <button type="button" onClick={toggleSky} className={cn(MENU_ROW.base, className)}>
        <SkyIcon />
        {label}
      </button>
    );
  }
  return (
    <button type="button" onClick={toggleSky} aria-label={label} title={label} className={cn(ICON_BUTTON_QUIET.scene, className)}>
      <SkyIcon />
    </button>
  );
}
