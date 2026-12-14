"use client";

import { useEffect } from "react";

/**
 * Attaches a `beforeunload` confirmation while a form has unsaved changes so
 * refreshing or closing the tab doesn't silently drop edits.
 */
export function useUnsavedChangesWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Setting returnValue keeps the native prompt working across Chromium and Safari.
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);
}
