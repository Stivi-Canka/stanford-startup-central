"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { ICON_BUTTON, MENU_ROW } from "@/components/nav/styles";
import { getSkyView, subscribeSkyView, toggleSky, type SkyView } from "@/lib/sky-time";
import { cn } from "@/lib/utils";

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
  const Icon = view === "day" ? Sun : Moon;
  const label = `Switch to ${next}`;

  if (variant === "menu") {
    return (
      <button type="button" onClick={toggleSky} className={cn(MENU_ROW.base, className)}>
        <Icon aria-hidden="true" strokeWidth={1.5} />
        {label}
      </button>
    );
  }
  return (
    <button type="button" onClick={toggleSky} aria-label={label} title={label} className={cn(ICON_BUTTON.scene, className)}>
      <Icon aria-hidden="true" strokeWidth={1.5} />
    </button>
  );
}
