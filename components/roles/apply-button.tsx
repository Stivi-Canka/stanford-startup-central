"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";
import { applyToRole } from "@/app/actions/applications";
import { Button, buttonClass } from "@/components/paper/button";
import { PaperDialog } from "@/components/paper/dialog";
import { Field, Textarea } from "@/components/paper/field";
import { useToast } from "@/components/paper/toast";
import { H3, META, SMALL } from "@/components/paper/tokens";
import { ShareFields } from "@/components/share-fields";
import { reach } from "@/lib/reach";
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
  /** The student profile editor, for whatever isn't there yet. */
  profileHref: string;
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
  profileHref,
}: ApplyButtonProps) {
  const { toast } = useToast();
  const [sent, setSent] = useState<{ status: string } | null>(existing);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [shareResume, setShareResume] = useState(false);
  const [shareWorkAuthorization, setShareWorkAuthorization] = useState(false);
  const [shareLinkedin, setShareLinkedin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const titleId = useId();
  const noteId = useId();
  // Replaces the Apply button once sent, and takes its focus.
  const appliedRef = useRef<HTMLAnchorElement>(null);

  // A reopened form starts without the last attempt's errors.
  const close = () => {
    setOpen(false);
    setNoteError(null);
    setError(null);
  };

  const noteLength = Array.from(note).length;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    if (Array.from(note.trim()).length > APPLICATION_NOTE_MAX) {
      setNoteError(`Keep the note to ${APPLICATION_NOTE_MAX} characters or fewer.`);
      document.getElementById(noteId)?.focus();
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await reach(() =>
        applyToRole({ roleId, note, shareResume, shareWorkAuthorization, shareLinkedin }),
      );
      if (!result.ok && !("applied" in result && result.applied)) return setError(result.error);
      if (!result.ok) {
        // Applied already (in another tab): show it as sent.
        setSent({ status: "new" });
        setOpen(false);
        toast({ message: result.error });
        return;
      }
      setSent({ status: "new" });
      setOpen(false);
      toast({ message: "Application sent", tone: "ok" });
    });
  };

  const details = [
    { has: hasResume, label: "Resume", name: "resume", anchor: "resume", checked: shareResume, set: setShareResume },
    {
      has: Boolean(workAuthorization),
      label: "Work authorization",
      detail: workAuthorization,
      name: "work authorization",
      anchor: "student-work-authorization",
      checked: shareWorkAuthorization,
      set: setShareWorkAuthorization,
    },
    { has: hasLinkedin, label: "LinkedIn", name: "LinkedIn", anchor: "linkedin", checked: shareLinkedin, set: setShareLinkedin },
  ];

  return (
    <>
      {sent ? (
        <Link ref={appliedRef} href={appliedHref} className={buttonClass({ variant: "secondary", size: "sm" })}>
          <Check aria-hidden="true" strokeWidth={1.5} />
          Applied
          <span className="sr-only"> to {roleTitle}</span>
          <span className={cn(META, "ml-0.5")}>{applicantStatusLabel(sent.status)}</span>
        </Link>
      ) : (
        <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
          Apply
          <span className="sr-only">
            {" "}
            to {roleTitle} at {startupName}
          </span>
        </Button>
      )}
      <PaperDialog open={open} onClose={close} busy={pending} returnFocus={appliedRef} labelledBy={titleId} size="md">
        <form onSubmit={submit} className="space-y-6 p-5 sm:p-8">
          <div>
            {/* Only the heading clears the close button; the line under it can use the full width. */}
            <h2 id={titleId} className={cn(H3, "pr-10 [overflow-wrap:anywhere]")}>
              Apply to {roleTitle} at {startupName}
            </h2>
            <p className={cn(SMALL, "mt-1 text-ink-2")}>
              Shares your profile. Email only if they reach out.
            </p>
          </div>

          <ShareFields items={details} profileHref={profileHref} />

          <Field id={noteId} label="Note" tag="Optional" count={noteLength} max={APPLICATION_NOTE_MAX} error={noteError}>
            {(control) => (
              <Textarea
                {...control}
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setNoteError(null);
                  setError(null);
                }}
                className="min-h-24"
                placeholder="Why this role, and what you'd bring."
              />
            )}
          </Field>

          <p role="alert" className={error ? "text-sm leading-5 text-danger" : "sr-only"}>
            {error}
          </p>
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="secondary" aria-disabled={pending || undefined} onClick={close}>
              Cancel
            </Button>
            <Button type="submit" loading={pending} loadingLabel="Sending…">
              Apply
            </Button>
          </div>
        </form>
      </PaperDialog>
    </>
  );
}
