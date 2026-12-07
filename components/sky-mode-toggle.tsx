"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { getSkyView, subscribeSkyView, toggleSky, type SkyView } from "@/lib/sky-time";
import { cn } from "@/lib/utils";

/**
 * The sky's sun/moon button, styled like Sign in. It shows what the sky shows
 * (Stanford time by default) and switches between day and night for the rest
 * of the visit (lib/sky-time.ts).
 */
export function SkyModeToggle({ className }: { className?: string }) {
  const view = useSyncExternalStore(subscribeSkyView, getSkyView, () => "night" as SkyView);
  const next = view === "day" ? "night" : "day";
  const Icon = view === "day" ? Sun : Moon;
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={toggleSky}
      aria-label={`Switch to ${next}`}
      title={`Switch to ${next}`}
      className={cn("w-8 shrink-0 px-0", className)}
    >
      <Icon aria-hidden="true" />
    </Button>
  );
}
