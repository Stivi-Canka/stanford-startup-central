"use client";

import { X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { lockScroll } from "@/components/nav/scroll-lock";
import { cn } from "@/lib/utils";
import { buttonClass } from "./button";
import styles from "./dialog.module.css";

// A paper sheet laid over the page, dimmed by a plain ink scrim (DESIGN.md): a native modal
// <dialog>, so everything behind is inert and focus stays inside. Esc, the
// close button and a click outside the sheet ask to close; the sheet plays its
// exit (160ms), then onClose runs. The dossier overlay reuses dialogStyles
// with its own route/history handling.

export { styles as dialogStyles };

export type PaperDialogSize = "dossier" | "md" | "sm";

/**
 * The close button: a quiet 40px icon button at the sheet's top right (sticky). `raised` adds a
 * ring and shadow on phones, for sheets whose text scrolls under it (the dossier); compact
 * sheets keep the quiet X.
 */
export function SheetCloseButton({ onClick, label = "Close", raised = false }: { onClick: () => void; label?: string; raised?: boolean }) {
  return (
    <div className="sticky top-0 z-30 flex h-0 justify-end">
      <button
        type="button"
        title={label}
        onClick={onClick}
        className={buttonClass({
          variant: "quiet",
          size: "icon",
          className: cn("mr-3 mt-3 bg-paper-sheet/90 sm:mr-4 sm:mt-4", raised && "max-sm:shadow-menu max-sm:ring-1 max-sm:ring-rule/70"),
        })}
      >
        <X aria-hidden="true" strokeWidth={1.5} />
        <span className="sr-only">{label}</span>
      </button>
    </div>
  );
}

/** How long the exit animations in dialog.module.css take. */
const exitMs = () => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 120 : 160);

export function PaperDialog({
  open,
  onClose,
  labelledBy,
  size = "dossier",
  busy = false,
  mayClose,
  returnFocus,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** The id of the dialog's heading. */
  labelledBy: string;
  /** Width preset: "dossier" (880px, top-aligned), "md" (576px, centered), or "sm" (448px, centered). */
  size?: PaperDialogSize;
  /** While its action runs, the sheet stays: Esc, the close button and outside clicks do nothing. */
  busy?: boolean;
  /** Asked before Esc, the close button or an outside click closes the sheet; false keeps it open. */
  mayClose?: () => boolean;
  /** Takes the focus once the sheet has gone, when set by then: for a trigger its action replaces. Default: the trigger. */
  returnFocus?: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pressedOutside = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const trigger = useRef<Element | null>(null);

  // Closed sheets hold nothing, so each opening starts fresh. One that is
  // leaving keeps what it last showed, or it would go blank as it fades.
  const [wasOpen, setWasOpen] = useState(open);
  const [leaving, setLeaving] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    setLeaving(!open);
  }
  const lastShown = useRef<React.ReactNode>(null);
  useLayoutEffect(() => {
    if (open) lastShown.current = children;
  }, [open, children]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      trigger.current = document.activeElement;
      delete dialog.dataset.state;
      dialog.showModal();
      dialog.scrollTop = 0;
    } else if (open) {
      // Reopened while it was leaving.
      window.clearTimeout(timer.current);
      delete dialog.dataset.state;
    } else if (dialog.open) {
      const finish = () => {
        dialog.close();
        setLeaving(false);
        const next = returnFocus?.current ?? trigger.current;
        if (next instanceof HTMLElement) next.focus();
      };
      // Closed by its own Cancel or a finished action: it leaves the same way as with Esc.
      if (dialog.dataset.state === "closing") finish();
      else {
        dialog.dataset.state = "closing";
        timer.current = window.setTimeout(finish, exitMs());
      }
    }
    // The page behind stays put while the sheet is open.
    if (open) return lockScroll();
  }, [open, returnFocus]);

  useEffect(() => {
    const dialog = ref.current;
    return () => {
      window.clearTimeout(timer.current);
      if (dialog?.open) dialog.close();
    };
  }, []);

  const requestClose = useCallback(() => {
    const dialog = ref.current;
    if (busy || !dialog || dialog.dataset.state === "closing") return;
    if (mayClose && !mayClose()) return;
    dialog.dataset.state = "closing";
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(onClose, exitMs());
  }, [busy, mayClose, onClose]);

  const compact = size !== "dossier";

  return (
    <dialog
      ref={ref}
      aria-modal="true"
      aria-labelledby={labelledBy}
      className={styles.dialog}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClose={(event) => {
        // The browser closed it without a cancel event (repeated Esc): sync the state.
        // A stale event from a dialog that is open again is ignored.
        if (open && !event.currentTarget.open) onClose();
      }}
      onPointerDown={(event) => {
        pressedOutside.current = event.target === stageRef.current || event.target === ref.current;
      }}
      onClick={(event) => {
        const outside = event.target === stageRef.current || event.target === ref.current;
        if (outside && pressedOutside.current) requestClose();
        pressedOutside.current = false;
      }}
    >
      <div ref={stageRef} className={cn(styles.stage, compact && styles.stageCentered)}>
        <div
          className={cn(
            styles.sheet,
            size === "sm" && styles.sheetSm,
            size === "md" && styles.sheetMd,
          )}
        >
          <SheetCloseButton onClick={requestClose} raised={!compact} />
          {open ? children : leaving ? lastShown.current : null}
        </div>
      </div>
    </dialog>
  );
}
