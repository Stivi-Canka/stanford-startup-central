"use client";

import { startTransition, useActionState, useEffect, useSyncExternalStore, type RefObject } from "react";
import { reach } from "@/lib/reach";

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

/**
 * useActionState for a server action whose request may never arrive: `failed`
 * turns the message into the form's own error state. The server renders with the
 * action itself, so the form still posts before JavaScript loads.
 */
export function useServerForm<S>(
  action: (previous: Awaited<S>, formData: FormData) => Promise<S>,
  initial: Awaited<S>,
  failed: (message: string, previous: Awaited<S>) => S,
) {
  return useActionState<S, FormData>(
    typeof window === "undefined"
      ? action
      : async (previous, formData) => {
          const result = await reach(async () => ({ ok: true as const, state: await action(previous, formData) }));
          if (result.ok) return result.state;
          return failed(result.error, previous);
        },
    initial,
  );
}

/** Focus a heading by id, for when the control that had focus goes away. */
export function focusHeading(id: string) {
  const heading = document.getElementById(id);
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

/** Focus a form's submit button: for a Retry button that goes away once it's pressed. */
export function focusSubmit(form: HTMLFormElement | null) {
  form?.querySelector<HTMLButtonElement>("[type='submit']")?.focus();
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
