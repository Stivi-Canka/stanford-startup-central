"use client";

import { X } from "lucide-react";
import { useCallback, useEffect, useRef } from "react";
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

export function PaperDialog({
  open,
  onClose,
  labelledBy,
  size = "dossier",
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** The id of the dialog's heading. */
  labelledBy: string;
  /** Width preset: "dossier" (880px, top-aligned), "md" (576px, centered), or "sm" (448px, centered). */
  size?: PaperDialogSize;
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
          {children}
        </div>
      </div>
    </dialog>
  );
}
