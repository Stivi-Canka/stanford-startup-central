"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { applyToRole } from "@/app/actions/applications";
import { buttonClass } from "@/components/paper/button";
import { PaperDialog } from "@/components/paper/dialog";
import { Field, Textarea } from "@/components/paper/field";
import { useToast } from "@/components/paper/toast";
import { FOCUS, H3, META } from "@/components/paper/tokens";
import { APPLICATION_NOTE_MAX, applicantStatusLabel } from "@/lib/roles";
import { cn } from "@/lib/utils";

export type ApplyButtonProps = {
  roleId: string;
  roleTitle: string;
  startupName: string;
  /** The viewer's application to this role, if any. */
  existing: { status: string } | null;
  /** Where "Applied" leads: the student's Opportunities tab. */
  appliedHref: string;
  /** What the viewer's student profile has to share. */
  hasResume: boolean;
  /** The work authorization's label, or null when unset. */
  workAuthorization: string | null;
  hasLinkedin: boolean;
};

/**
 * "Apply" under an open role on a dossier, for students. Opens a short form:
 * which private details to share (resume, work authorization, LinkedIn, each
 * off by default and only when the profile has it) and an optional note (500
 * characters). The team sees the student profile summary; the email is shared
 * only once they reach out. Once sent, the button reads "Applied" with the
 * application's status and leads to Opportunities.
 */
export function ApplyButton({
  roleId,
  roleTitle,
  startupName,
  existing,
  appliedHref,
  hasResume,
  workAuthorization,
  hasLinkedin,
}: ApplyButtonProps) {
  const { toast } = useToast();
  const [sent, setSent] = useState<{ status: string } | null>(existing);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [shareResume, setShareResume] = useState(false);
  const [shareWorkAuthorization, setShareWorkAuthorization] = useState(false);
  const [shareLinkedin, setShareLinkedin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const titleId = useId();
  const noteId = useId();
  // After a successful send the Apply button (focus's home) is replaced by the
  // Applied link: move focus there once it renders, after the dialog has closed.
  const appliedRef = useRef<HTMLAnchorElement>(null);
  const [justSent, setJustSent] = useState(false);

  useEffect(() => {
    if (!justSent || open || !sent) return;
    appliedRef.current?.focus();
    setJustSent(false);
  }, [justSent, open, sent]);

  const noteLength = Array.from(note).length;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    if (Array.from(note.trim()).length > APPLICATION_NOTE_MAX) {
      return setError(`Keep the note under ${APPLICATION_NOTE_MAX} characters.`);
    }
    setError(null);
    startTransition(async () => {
      const result = await applyToRole({ roleId, note, shareResume, shareWorkAuthorization, shareLinkedin });
      if (!result.ok && !result.applied) return setError(result.error);
      if (!result.ok) {
        // Applied already (in another tab): show it as sent.
        setSent({ status: "new" });
        setJustSent(true);
        setOpen(false);
        toast({ message: result.error });
        return;
      }
      setSent({ status: "new" });
      setJustSent(true);
      setOpen(false);
      toast({ message: `Applied. ${startupName} will see your application.`, tone: "ok" });
    });
  };

  const checkbox = cn("mt-[3px] size-4 shrink-0 accent-[var(--ink)]", FOCUS);
  const option = (enabled: boolean) => cn("flex items-start gap-3 text-[15px] leading-[22px]", !enabled && "text-ink-3");

  return (
    <>
      {sent ? (
        <Link ref={appliedRef} href={appliedHref} className={buttonClass({ variant: "secondary", size: "sm" })}>
          <Check aria-hidden="true" strokeWidth={1.5} />
          Applied
          <span className={cn(META, "ml-0.5")}>{applicantStatusLabel(sent.status)}</span>
          <span className="sr-only"> to {roleTitle}</span>
        </Link>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className={buttonClass({ variant: "secondary", size: "sm" })}>
          Apply
          <span className="sr-only">
            {" "}
            to {roleTitle} at {startupName}
          </span>
        </button>
      )}
      {/* Stays mounted after sending so the dialog closes cleanly (it closes in the same render the link appears). */}
      <PaperDialog open={open} onClose={() => setOpen(false)} labelledBy={titleId} size="md">
        {open && (
          <form onSubmit={submit} className="space-y-6 p-5 sm:p-8">
            <div className="pr-10">
              <h2 id={titleId} className={cn(H3, "[overflow-wrap:anywhere]")}>
                Apply to {roleTitle} at {startupName}
              </h2>
              <p className="mt-1 text-[15px] leading-[22px] text-ink-2">
                The team sees your student profile summary. Your email is shared only if they contact you.
              </p>
            </div>

            <fieldset className="space-y-3">
              <legend className="mb-2 font-mono text-xs font-medium leading-4 text-ink-2">Share with the team</legend>
              <label className={option(hasResume)}>
                <input
                  type="checkbox"
                  className={checkbox}
                  checked={shareResume}
                  disabled={!hasResume}
                  onChange={(e) => setShareResume(e.target.checked)}
                />
                <span>
                  Share my resume
                  {!hasResume && <span className={cn(META, "block")}>Upload one in your profile to share it.</span>}
                </span>
              </label>
              <label className={option(Boolean(workAuthorization))}>
                <input
                  type="checkbox"
                  className={checkbox}
                  checked={shareWorkAuthorization}
                  disabled={!workAuthorization}
                  onChange={(e) => setShareWorkAuthorization(e.target.checked)}
                />
                <span>
                  Share my work authorization
                  <span className={cn(META, "block")}>
                    {workAuthorization ?? "Add it to your profile to share it."}
                  </span>
                </span>
              </label>
              <label className={option(hasLinkedin)}>
                <input
                  type="checkbox"
                  className={checkbox}
                  checked={shareLinkedin}
                  disabled={!hasLinkedin}
                  onChange={(e) => setShareLinkedin(e.target.checked)}
                />
                <span>
                  Share my LinkedIn
                  {!hasLinkedin && <span className={cn(META, "block")}>Add it to your profile to share it.</span>}
                </span>
              </label>
            </fieldset>

            <Field id={noteId} label="A short note" tag="Optional" count={noteLength} max={APPLICATION_NOTE_MAX}>
              {(control) => (
                <Textarea
                  {...control}
                  value={note}
                  onChange={(e) => {
                    setNote(e.target.value);
                    if (error) setError(null);
                  }}
                  className="min-h-24"
                  placeholder="Why this role, and what you'd bring."
                />
              )}
            </Field>

            <p aria-live="polite" className={error ? "text-sm leading-5 text-danger" : "sr-only"}>
              {error}
            </p>
            <div className="flex flex-wrap justify-end gap-3">
              <button type="button" onClick={() => setOpen(false)} className={buttonClass({ variant: "secondary" })}>
                Cancel
              </button>
              <button type="submit" aria-disabled={pending || undefined} className={buttonClass({ loading: pending })}>
                Apply with my profile
              </button>
            </div>
          </form>
        )}
      </PaperDialog>
    </>
  );
}
