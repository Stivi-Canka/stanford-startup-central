"use client";

import { useId } from "react";
import { Button } from "@/components/paper/button";
import { PaperDialog } from "@/components/paper/dialog";
import { H3, SMALL } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// One small paper confirm for the founder dashboard's irreversible steps
// (delete a role, leave the team, block someone), in the shape of the
// ownership handover dialog: a question, one line, the action and Cancel.
// It replaces the browser's own confirm box; the action it runs is unchanged.

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  danger = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  /** Destructive actions take the danger button. */
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const titleId = useId();
  return (
    <PaperDialog open={open} onClose={onClose} labelledBy={titleId} size="sm">
      <div className="p-5 text-left sm:p-6">
        <h2 id={titleId} className={cn(H3, "pr-10 [overflow-wrap:anywhere] [text-wrap:balance]")}>
          {title}
        </h2>
        {message && <p className={cn(SMALL, "mt-2 text-ink-2")}>{message}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm}>
            {confirmLabel}
          </Button>
          <Button variant="quiet" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </PaperDialog>
  );
}
