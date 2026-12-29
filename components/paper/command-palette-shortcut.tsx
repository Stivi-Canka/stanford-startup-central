"use client";

import { type ComponentType, useEffect, useState } from "react";

/** Cmd+K or Ctrl+K, and nothing else (the catalogue owns a bare `/`). */
export function isPaletteShortcut(event: KeyboardEvent) {
  return (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "k";
}

/**
 * Listens for the palette's shortcut on every page and downloads the palette
 * on its first use; from then on the palette listens for itself.
 */
export function CommandPaletteShortcut() {
  const [Palette, setPalette] = useState<ComponentType | null>(null);

  useEffect(() => {
    if (Palette) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isPaletteShortcut(event)) return;
      event.preventDefault();
      import("./command-palette").then(
        (module) => setPalette(() => module.CommandPalette),
        (error: unknown) => console.warn("Loading the command palette failed:", error),
      );
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [Palette]);

  return Palette && <Palette />;
}
