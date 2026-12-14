import { Check } from "lucide-react";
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
  /** Alias for savedMessage. */
  success?: string | null;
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
  success,
  error,
  onRetry,
  secondaryAction,
  disabled = false,
  size = "md",
  className,
}: SaveRowProps) {
  const saved = savedMessage ?? success ?? null;
  const isDirty = Boolean(dirty);
  const buttonVariant = dirty === undefined || isDirty ? "primary" : "secondary";
  const showError = Boolean(error && !pending);
  const showDirty = Boolean(isDirty && !pending && !error);
  const showSaved = Boolean(!isDirty && !pending && !error && saved);

  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2", className)}>
      <div className="flex flex-wrap items-center gap-2.5">
        <Button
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
            <Button type="button" variant="secondary" size="xs" onClick={onRetry}>
              Retry
            </Button>
          ) : (
            <Button type="submit" variant="secondary" size="xs">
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
            <span>{saved}</span>
          </span>
        )}
      </div>
    </div>
  );
}
