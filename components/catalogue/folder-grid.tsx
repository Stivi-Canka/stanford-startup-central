"use client";

import { useEffect, useRef } from "react";
import { takeFocusIntent } from "@/components/catalogue/focus-intent";
import { rememberOpener } from "@/components/catalogue/opener";

/**
 * Wraps the server-rendered folder grid and notes which folder a plain click
 * (or Enter) opened, for the dossier overlay's close and focus return. Clicks
 * that open a new tab or window are ignored. After "Show more" (whose link may
 * be gone on the last page), it moves focus to the first new folder. `href`
 * is the catalogue URL these folders are for.
 */
export function FolderGrid({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const target = takeFocusIntent(href, "folder");
    if (!target) return;
    ref.current?.querySelectorAll<HTMLElement>("[data-folder-link]")[target.index]?.focus();
  }, [href]);

  return (
    <div
      ref={ref}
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
