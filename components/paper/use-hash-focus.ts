"use client";

import { useEffect } from "react";

const PRIMARY_FOCUSABLE = [
  "input:not([type='hidden']):not(:disabled):not([tabindex='-1'])",
  "select:not(:disabled):not([tabindex='-1'])",
  "textarea:not(:disabled):not([tabindex='-1'])",
  "button[role='switch']:not(:disabled):not([tabindex='-1'])",
].join(", ");

const FALLBACK_FOCUSABLE = "button:not(:disabled):not([tabindex='-1'])";

function decodeHash(hash: string): string {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!raw) return "";
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function focusElementById(id: string) {
  if (!id) return;
  const target = document.getElementById(id);
  if (!target) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });

  const focusTarget =
    target.matches(PRIMARY_FOCUSABLE) || target.matches(FALLBACK_FOCUSABLE)
      ? target
      : (target.querySelector<HTMLElement>(PRIMARY_FOCUSABLE) ??
        target.querySelector<HTMLElement>(FALLBACK_FOCUSABLE));

  focusTarget?.focus({ preventScroll: true });
}

/**
 * On mount, `hashchange`, and same-page hash-link clicks, scrolls the target
 * `#id` cleanly into view (respecting `prefers-reduced-motion`) and focuses the
 * first focusable control inside it so completeness-meter links jump straight
 * to the right field.
 */
export function useHashFocus() {
  useEffect(() => {
    let frame = 0;

    const scheduleFocus = (hash: string) => {
      const id = decodeHash(hash);
      if (!id) return;
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        focusElementById(id);
      });
    };

    scheduleFocus(window.location.hash);

    const onHashChange = () => {
      scheduleFocus(window.location.hash);
    };

    const onDocumentClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest<HTMLAnchorElement>("a[href*='#']");
      if (!anchor) return;
      if (anchor.origin !== window.location.origin || anchor.pathname !== window.location.pathname) return;
      if (!anchor.hash || anchor.hash.length <= 1) return;
      scheduleFocus(anchor.hash);
    };

    window.addEventListener("hashchange", onHashChange);
    document.addEventListener("click", onDocumentClick);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", onHashChange);
      document.removeEventListener("click", onDocumentClick);
    };
  }, []);
}
