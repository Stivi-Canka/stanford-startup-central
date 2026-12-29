"use client";

import { Flag } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { createReport } from "@/app/actions/reports";
import { Button, buttonClass } from "@/components/paper/button";
import { ChoiceList } from "@/components/paper/choice-list";
import { Field, Textarea } from "@/components/paper/field";
import { PaperDialog } from "@/components/paper/dialog";
import { useToast } from "@/components/paper/toast";
import { H3, LINK } from "@/components/paper/tokens";
import { REPORT_NOTE_MAX, REPORT_REASONS, type ReportReason, type ReportTarget } from "@/lib/intros";
import { reach } from "@/lib/reach";
import { cn } from "@/lib/utils";

const NOUN: Record<ReportTarget, string> = {
  startup: "startup",
  update: "update",
  intro_request: "request",
};

/**
 * A quiet "Report" button that opens a short form: an allowlisted reason and an
 * optional note. Reports go to the moderators, never to whoever is reported.
 */
export function ReportButton({
  target,
  targetId,
  label,
  className,
  iconOnly = false,
}: {
  target: ReportTarget;
  targetId: string;
  /** What is being reported, for screen readers, e.g. the startup's name. */
  label: string;
  className?: string;
  iconOnly?: boolean;
}) {
  const { toast } = useToast();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [reasonError, setReasonError] = useState(false);
  const firstReason = useRef<HTMLInputElement>(null);
  const [signIn, setSignIn] = useState(false);
  const [pending, startTransition] = useTransition();
  const titleId = useId();
  const noteId = useId();

  const close = () => {
    setOpen(false);
    setError(null);
    setReasonError(false);
    setSignIn(false);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    if (!reason) {
      // The error sits under the group's legend, and focus moves to its first reason (DESIGN.md §6.3).
      setReasonError(true);
      firstReason.current?.focus();
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await reach(() => createReport({ target, targetId, reason, note }));
      if (!result.ok) {
        setError(result.error);
        setSignIn("signIn" in result && Boolean(result.signIn));
        return;
      }
      setOpen(false);
      setReason(null);
      setNote("");
      toast({ message: "Report sent", tone: "ok" });
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          iconOnly
            ? buttonClass({ variant: "quiet", size: "icon-sm", className: "group relative" })
            : buttonClass({ variant: "quiet", size: "xs" }),
          "print:hidden",
          className,
        )}
        title={iconOnly ? `Report this ${NOUN[target]}` : undefined}
        aria-label={iconOnly ? `Report ${label}` : undefined}
      >
        <Flag aria-hidden="true" strokeWidth={1.5} />
        {iconOnly ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-paper border border-rule-strong bg-paper-sheet px-2 py-0.5 font-mono text-xs font-medium leading-4 text-ink opacity-0 shadow-menu transition-opacity duration-120 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none [@media(pointer:coarse)]:hidden"
          >
            Report
          </span>
        ) : (
          <>
            Report<span className="sr-only"> {label}</span>
          </>
        )}
      </button>
      <PaperDialog open={open} onClose={close} busy={pending} labelledBy={titleId} size="sm">
        <form onSubmit={submit} className="space-y-5 p-5 sm:p-8">
          <div>
            {/* Only the heading clears the close button; the line under it can use the full width. */}
            <h2 id={titleId} className={cn(H3, "pr-10")}>
              Report this {NOUN[target]}
            </h2>
            <p className="mt-1 text-sm leading-5 text-ink-2">
              Only moderators see reports.
            </p>
          </div>
          <ChoiceList
            legend="Reason"
            options={REPORT_REASONS.map((r) => ({ value: r.value, title: r.title }))}
            value={reason}
            onChange={(v) => {
              setReason(v);
              setReasonError(false);
              setError(null);
              setSignIn(false);
            }}
            error={reasonError ? "Choose a reason" : null}
            firstInputRef={firstReason}
            columns={1}
          />
          <Field id={noteId} label="Details" tag="Optional" count={Array.from(note).length} max={REPORT_NOTE_MAX}>
            {(control) => (
              <Textarea
                {...control}
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setError(null);
                  setSignIn(false);
                }}
                maxLength={REPORT_NOTE_MAX * 2}
                className="min-h-24"
              />
            )}
          </Field>
          <p role="alert" className={error ? "text-sm leading-5 text-danger" : "sr-only"}>
            {error}{" "}
            {signIn && (
              <Link href={`/auth/login?next=${encodeURIComponent(pathname)}`} className={LINK}>
                Sign in
              </Link>
            )}
          </p>
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="secondary" aria-disabled={pending || undefined} onClick={close}>
              Cancel
            </Button>
            <Button type="submit" loading={pending} loadingLabel="Sending…">
              Send report
            </Button>
          </div>
        </form>
      </PaperDialog>
    </>
  );
}
