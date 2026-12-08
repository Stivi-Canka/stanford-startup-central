"use client";

import { rememberOpener } from "@/components/catalogue/opener";

/**
 * Wraps the server-rendered folder grid and notes which folder a plain click
 * (or Enter) opened, for the dossier overlay's close and focus return. Clicks
 * that open a new tab or window are ignored.
 */
export function FolderGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={className}
      onClickCapture={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const target = event.target;
        const link = target instanceof Element ? target.closest("[data-folder-link]") : null;
        if (link instanceof HTMLElement) rememberOpener(link);
      }}
    >
      {children}
    </div>
  );
}
