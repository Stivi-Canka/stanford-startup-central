"use client";

import { X } from "lucide-react";
import { useCallback, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { buttonClass } from "./button";
import styles from "./dialog.module.css";

// A paper sheet laid over the blurred page (DESIGN.md §6.10): a native modal
// <dialog>, so everything behind is inert and focus stays inside. Esc, the
// close button and a click outside the sheet ask to close; the sheet plays its
// exit (180ms), then onClose runs. The dossier overlay uses the same styles
// (dialog.module.css) with its own history handling.

export { styles as dialogStyles };

/** The close button: a quiet 40px icon button at the sheet's top right (sticky on phones). */
export function SheetCloseButton({ onClick }: { onClick: () => void }) {
  return (
    <div className="sticky top-0 z-30 flex h-0 justify-end">
      <button
        type="button"
        onClick={onClick}
        className={buttonClass({ variant: "quiet", size: "icon", className: "mr-3 mt-3 bg-paper-sheet/90 sm:mr-4 sm:mt-4" })}
      >
        <X aria-hidden="true" strokeWidth={1.5} />
        <span className="sr-only">Close</span>
      </button>
    </div>
  );
}

export function PaperDialog({
  open,
  onClose,
  labelledBy,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** The id of the sheet's heading. */
  labelledBy: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pressedOutside = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const trigger = useRef<Element | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      trigger.current = document.activeElement;
      delete dialog.dataset.state;
      dialog.showModal();
      dialog.scrollTop = 0;
    } else if (!open && dialog.open) {
      dialog.close();
      if (trigger.current instanceof HTMLElement) trigger.current.focus();
    }
    if (!open) return;
    // The page behind stays put while the sheet is open (keeping the scrollbar's space).
    const root = document.documentElement;
    const saved = { overflow: root.style.overflow, paddingRight: root.style.paddingRight };
    const gap = window.innerWidth - root.clientWidth;
    root.style.overflow = "hidden";
    if (gap > 0) root.style.paddingRight = `${gap}px`;
    return () => {
      root.style.overflow = saved.overflow;
      root.style.paddingRight = saved.paddingRight;
    };
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    return () => {
      window.clearTimeout(timer.current);
      if (dialog?.open) dialog.close();
    };
  }, []);

  const requestClose = useCallback(() => {
    const dialog = ref.current;
    if (!dialog || dialog.dataset.state === "closing") return;
    dialog.dataset.state = "closing";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(onClose, reduced ? 120 : 160);
  }, [onClose]);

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
      <div ref={stageRef} className={styles.stage}>
        <div className={cn(styles.sheet)}>
          <SheetCloseButton onClick={requestClose} />
          {children}
        </div>
      </div>
    </dialog>
  );
}
