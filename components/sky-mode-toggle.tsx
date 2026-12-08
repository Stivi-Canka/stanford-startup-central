"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { ICON_BUTTON, MENU_ROW } from "@/components/nav/styles";
import { getSkyView, subscribeSkyView, toggleSky, type SkyView } from "@/lib/sky-time";
import { cn } from "@/lib/utils";

/**
 * The sky's sun/moon button. It shows what the sky shows (Stanford time by
 * default) and switches between day and night for the rest of the visit
 * (lib/sky-time.ts). `"icon"` (default) is the 32px header button with a 44px
 * hit area; `"menu"` is a full-width row for the phone menu, with its label.
 */
export function SkyModeToggle({ variant = "icon", className }: { variant?: "icon" | "menu"; className?: string }) {
  const view = useSyncExternalStore(subscribeSkyView, getSkyView, () => "night" as SkyView);
  const next = view === "day" ? "night" : "day";
  const Icon = view === "day" ? Sun : Moon;
  const label = `Switch to ${next}`;

  if (variant === "menu") {
    return (
      <button type="button" onClick={toggleSky} className={cn(MENU_ROW.marketing.base, className)}>
        <Icon aria-hidden="true" strokeWidth={1.5} />
        {label}
      </button>
    );
  }
  return (
    <button type="button" onClick={toggleSky} aria-label={label} title={label} className={cn(ICON_BUTTON.marketing, className)}>
      <Icon aria-hidden="true" />
    </button>
  );
}
