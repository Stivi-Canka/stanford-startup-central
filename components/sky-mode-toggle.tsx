"use client";

import { Moon, Sun, SunMoon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { getSkyMode, setSkyMode, subscribeSkyMode, type SkyMode } from "@/lib/sky-time";
import { cn } from "@/lib/utils";

const OPTIONS: { mode: SkyMode; name: string; label: string; Icon: typeof Sun }[] = [
  { mode: "auto", name: "Auto", label: "Auto: day and night follow the time at Stanford", Icon: SunMoon },
  { mode: "day", name: "Day", label: "Day", Icon: Sun },
  { mode: "night", name: "Night", label: "Night", Icon: Moon },
];

const FRAME = "h-8 shrink-0 items-center rounded-md border border-input bg-background shadow-sm";

/**
 * Auto, Day or Night for the sky, sized and styled like the header's small
 * outline buttons. Three buttons on wider screens; on phones one button that
 * shows the current choice and moves to the next on each tap. The choice is
 * remembered (lib/sky-time.ts).
 */
export function SkyModeToggle({ className }: { className?: string }) {
  const mode = useSyncExternalStore(subscribeSkyMode, getSkyMode, () => "auto" as SkyMode);
  const index = OPTIONS.findIndex((o) => o.mode === mode);
  const current = OPTIONS[index], next = OPTIONS[(index + 1) % OPTIONS.length];
  return (
    <>
      <button
        type="button"
        onClick={() => setSkyMode(next.mode)}
        aria-label={`Sky: ${current.name}. Switch to ${next.name}`}
        title={`Sky: ${current.label}`}
        className={cn(FRAME, "inline-flex w-8 justify-center text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring sm:hidden", className)}
      >
        <current.Icon className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <div role="group" aria-label="Sky" className={cn(FRAME, "hidden gap-0.5 p-0.5 sm:inline-flex", className)}>
        {OPTIONS.map(({ mode: option, label, Icon }) => (
          <button
            key={option}
            type="button"
            aria-pressed={mode === option}
            aria-label={label}
            title={label}
            onClick={() => setSkyMode(option)}
            className={cn(
              "inline-flex h-full w-7 items-center justify-center rounded-[5px] text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
              mode === option && "bg-accent text-foreground",
            )}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ))}
      </div>
    </>
  );
}
