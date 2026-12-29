import { useEffect, useLayoutEffect, useRef } from "react";
import { lockScroll } from "./scroll-lock";

// The overlays (the phone menu, the About panel) are native <dialog>s opened
// with showModal(): the browser puts them in the top layer and makes the rest
// of the page inert. This hook adds what the browser doesn't: Tab wraps
// inside, Esc closes with the exit animation, page scrolling is locked while
// open, and focus goes back to the trigger afterwards.

type Options = {
  open: boolean;
  /** Ask the owner to close (Esc, a close button, a click outside). */
  onClose: () => void;
  /** Where focus goes once the dialog has closed: its trigger. */
  returnFocus?: () => HTMLElement | null;
  /** Right after showModal(), before the browser paints: place the panel, start the entry animation, move focus. */
  onOpen?: (dialog: HTMLDialogElement) => void;
  /** The exit animation to finish before closing, or null to close at once. */
  exit?: (dialog: HTMLDialogElement) => Animation | null;
};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Keeps Tab and Shift+Tab inside the dialog, wrapping at either end. */
function wrapTab(dialog: HTMLDialogElement, event: KeyboardEvent) {
  const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.getClientRects().length > 0);
  if (items.length === 0) {
    event.preventDefault();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  const inside = active instanceof Node && dialog.contains(active);
  if (event.shiftKey && (active === first || !inside || !items.includes(active as HTMLElement))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !inside)) {
    event.preventDefault();
    first.focus();
  }
}

/** Whether the visitor asked for reduced motion. */
export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** The site's easing (DESIGN.md §6.13). */
export const EASE_OUT = "cubic-bezier(0.2, 0.7, 0.2, 1)";
export const EASE_IN = "cubic-bezier(0.4, 0, 1, 1)";

/**
 * A controlled modal <dialog>: render `<dialog ref={ref}>` and drive it with
 * `open`. Returns the ref.
 */
export function useModalDialog({ open, onClose, returnFocus, onOpen, exit }: Options) {
  const ref = useRef<HTMLDialogElement>(null);
  const latest = useRef({ open, onClose, returnFocus, onOpen, exit });
  // Before the effects below, so they always see this render's callbacks.
  useLayoutEffect(() => {
    latest.current = { open, onClose, returnFocus, onOpen, exit };
  });

  // Open: show it as a modal and lock scrolling. A layout effect, so the panel
  // is placed and animating before the first frame shows it.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    if (!dialog.open) {
      try {
        dialog.showModal();
      } catch (error) {
        console.error("Opening the dialog failed", error);
        latest.current.onClose();
        return;
      }
    }
    latest.current.onOpen?.(dialog);
    return lockScroll();
  }, [open]);

  // Unmounted or hidden (the previous route is kept in a hidden <Activity>
  // after a navigation): close for real. A modal <dialog> left open inside a
  // display:none subtree stays in the top layer and makes the whole new page
  // inert, which is what happened after following a link from the phone menu
  // mid-exit-animation.
  useLayoutEffect(() => {
    const dialog = ref.current;
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  // Close: play the exit animation, then close (the close event returns focus).
  useEffect(() => {
    const dialog = ref.current;
    if (open || !dialog?.open) return;
    let settled = false;
    const animation = latest.current.exit?.(dialog) ?? null;
    const finish = () => {
      if (settled) return;
      settled = true;
      dialog.close();
      animation?.cancel();
    };
    if (animation) animation.finished.then(finish, finish);
    else finish();
    // Reopened mid-exit: stop the exit and leave the dialog open.
    return () => {
      if (settled) return;
      settled = true;
      animation?.cancel();
    };
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // Esc: close with the exit animation instead of at once.
    const onCancel = (event: Event) => {
      event.preventDefault();
      latest.current.onClose();
    };
    const onClosed = () => {
      // The event arrives late: ignore it when the dialog is open again.
      if (dialog.open) return;
      // The browser closed it itself (a repeated Esc): catch the owner up.
      if (latest.current.open) latest.current.onClose();
      const target = latest.current.returnFocus?.();
      if (target?.isConnected) target.focus({ preventScroll: true });
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Tab") wrapTab(dialog, event);
    };
    dialog.addEventListener("cancel", onCancel);
    dialog.addEventListener("close", onClosed);
    dialog.addEventListener("keydown", onKeyDown);
    return () => {
      dialog.removeEventListener("cancel", onCancel);
      dialog.removeEventListener("close", onClosed);
      dialog.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return ref;
}
