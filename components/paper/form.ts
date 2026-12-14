"use client";

import { startTransition, useEffect, useSyncExternalStore, type RefObject } from "react";

// Shared helpers for forms backed by server actions.

const noop = () => () => {};

/** False on the server and during hydration, true once React runs in the browser. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}

/**
 * A submit handler that runs a useActionState action without React's
 * automatic form reset, so fields keep what was typed whatever comes back.
 * The form still has `action={formAction}`, which posts normally before
 * JavaScript loads.
 */
export function submitWithoutReset(formAction: (payload: FormData) => void) {
  return (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  };
}

/** After a failed submit, move focus to the first field marked invalid. */
export function useFocusFirstError(formRef: RefObject<HTMLFormElement | null>, state: { status: string }) {
  useEffect(() => {
    if (state.status !== "error") return;
    // Defer one frame so server field errors synced into local state inside
    // sibling effects have committed their aria-invalid="true" attributes first.
    const frame = window.requestAnimationFrame(() => {
      const invalid = formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']:enabled");
      invalid?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [formRef, state]);
}

/** Joins ids for aria-describedby, skipping empty ones. */
export const describedBy = (...ids: (string | false | null | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;
