"use client";

import { Check } from "lucide-react";
import { useRef } from "react";
import { Button, type ButtonSize } from "./button";
import { cn } from "@/lib/utils";

export type SaveRowProps = {
  label: string;
  pending: boolean;
  /** Replacement button label while saving. Default: "Saving…". */
  pendingLabel?: string;
  /**
   * When provided: clean forms show a secondary save button and any saved
   * message; dirty forms promote the button to primary, show "Unsaved changes",
   * and hide any stale saved message.
   */
  dirty?: boolean;
  /** Shown with a check icon in ok tone when !dirty && !pending && !error. */
  savedMessage?: string | null;
  /** Inline error shown in role="alert" alongside an explicit Retry button. */
  error?: string | null;
  /** Called by the Retry button on error. When omitted, Retry submits the form. */
  onRetry?: () => void;
  /** Optional secondary control (e.g. Cancel or Discard) placed next to Save. */
  secondaryAction?: React.ReactNode;
  disabled?: boolean;
  size?: ButtonSize;
  className?: string;
};

/**
 * Shared form save footer (DESIGN.md §6.4): submit button with busy state,
 * clear "Unsaved changes" indicator while dirty, Check + "Saved" confirmation
 * when clean, and inline error with an explicit Retry action on failure.
 */
export function SaveRow({
  label,
  pending,
  pendingLabel = "Saving…",
  dirty,
  savedMessage,
  error,
  onRetry,
  secondaryAction,
  disabled = false,
  size = "md",
  className,
}: SaveRowProps) {
  const saveRef = useRef<HTMLButtonElement>(null);
  // Retry goes away once pressed: Save, which shows the progress, takes the focus.
  const focusSave = () => saveRef.current?.focus();
  const isDirty = Boolean(dirty);
  const buttonVariant = dirty === undefined || isDirty ? "primary" : "secondary";
  const showError = Boolean(error && !pending);
  const showDirty = Boolean(isDirty && !pending && !error);
  const showSaved = Boolean(!isDirty && !pending && !error && savedMessage);

  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2", className)}>
      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          ref={saveRef}
          type="submit"
          variant={buttonVariant}
          size={size}
          disabled={disabled}
          loading={pending}
          loadingLabel={pendingLabel}
        >
          {label}
        </Button>
        {secondaryAction}
      </div>

      {showError && (
        <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <p className="text-sm leading-5 text-danger">{error}</p>
          {onRetry ? (
            <Button
              type="button"
              variant="secondary"
              size="xs"
              onClick={() => {
                focusSave();
                onRetry();
              }}
            >
              Retry
            </Button>
          ) : (
            <Button type="submit" variant="secondary" size="xs" onClick={focusSave}>
              Retry
            </Button>
          )}
        </div>
      )}

      <div aria-live="polite" className={cn("text-sm leading-5", !showDirty && !showSaved && "sr-only")}>
        {showDirty && (
          <span className="inline-flex items-center gap-1.5 text-gold-ink">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold-ink" />
            <span>Unsaved changes</span>
          </span>
        )}
        {showSaved && (
          <span className="inline-flex items-center gap-1.5 text-ok">
            <Check aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>{savedMessage}</span>
          </span>
        )}
      </div>
    </div>
  );
}
