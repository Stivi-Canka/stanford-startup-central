"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";
import { requestIntro } from "@/app/actions/intros";
import { buttonClass } from "@/components/paper/button";
import { ChoiceList } from "@/components/paper/choice-list";
import { PaperDialog } from "@/components/paper/dialog";
import { Field, Textarea } from "@/components/paper/field";
import { useToast } from "@/components/paper/toast";
import { FOCUS, H3, LABEL, META, SMALL } from "@/components/paper/tokens";
import { INTEREST_OPTIONS, INTRO_NOTE_MAX, introStatusLabel, type IntroInterest, type IntroKind } from "@/lib/intros";
import { cn } from "@/lib/utils";

export type IntroButtonProps = {
  startupId: string;
  startupName: string;
  kind: IntroKind;
  /** The viewer's open request with this startup, if any. */
  existing: { status: string } | null;
  /** Students: whether there's a resume / LinkedIn on their profile to share. */
  hasResume?: boolean;
  hasLinkedin?: boolean;
};

/**
 * "Request intro" (investors) or "I'm interested" (students) on a dossier.
 * Opens a short form: what they're interested in (students), an optional note
 * (300 characters) and, for students, whether to share their resume and
 * LinkedIn. Nothing about either side's contact details is shared until the
 * startup accepts.
 */
export function IntroButton({ startupId, startupName, kind, existing, hasResume = false, hasLinkedin = false }: IntroButtonProps) {
  const { toast } = useToast();
  const [sent, setSent] = useState<{ status: string } | null>(existing);
  const [open, setOpen] = useState(false);
  const [interest, setInterest] = useState<IntroInterest | null>(null);
  const [note, setNote] = useState("");
  const [shareResume, setShareResume] = useState(false);
  const [shareLinkedin, setShareLinkedin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [choiceError, setChoiceError] = useState(false);
  const firstChoice = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const titleId = useId();
  const noteId = useId();
  const student = kind === "interest";
  // "Request intro" (not "an intro") keeps Follow, this and the icon pair on one line on phones.
  const label = student ? "I'm interested" : "Request intro";

  if (sent) {
    return (
      <Link href="/dashboard/intros" className={buttonClass({ variant: "secondary", size: "sm" })}>
        <Check aria-hidden="true" strokeWidth={1.5} />
        {student ? "Interest sent" : "Intro requested"}
        <span className={cn(META, "ml-0.5")}>{introStatusLabel(sent.status)}</span>
      </Link>
    );
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (student && !interest) {
      // The error sits under the group's legend, and focus moves to its first choice (DESIGN.md §6.3).
      setChoiceError(true);
      firstChoice.current?.focus();
      return;
    }
    if (Array.from(note.trim()).length > INTRO_NOTE_MAX) return setError(`Keep the note under ${INTRO_NOTE_MAX} characters.`);
    setError(null);
    startTransition(async () => {
      const result = await requestIntro({ startupId, kind, interest, note, shareResume, shareLinkedin });
      if (!result.ok) return setError(result.error);
      setSent({ status: "pending" });
      setOpen(false);
      toast({ message: student ? "Interest sent" : "Intro requested", tone: "ok" });
    });
  };

  const checkbox = "size-4 shrink-0 accent-[var(--ink)]";

  // A reopened form starts without the last attempt's errors.
  const close = () => {
    setOpen(false);
    setChoiceError(false);
    setError(null);
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonClass({ variant: "secondary", size: "sm" })}>
        {label}
        <span className="sr-only"> to {startupName}</span>
      </button>
      <PaperDialog open={open} onClose={close} labelledBy={titleId} size="md">
        {open && (
          <form onSubmit={submit} className="space-y-6 p-5 sm:p-8">
            <div>
              {/* Only the heading clears the close button; the line under it can use the full width. */}
              <h2 id={titleId} className={cn(H3, "pr-10")}>
                {student ? `Interested in ${startupName}?` : `Request an intro to ${startupName}`}
              </h2>
              <p className={cn(SMALL, "mt-1 text-ink-2")}>
                Shares your profile. Email only if they accept.
              </p>
            </div>

            {student && (
              <ChoiceList
                legend="What are you interested in?"
                options={INTEREST_OPTIONS}
                value={interest}
                onChange={(v) => {
                  setInterest(v);
                  setChoiceError(false);
                }}
                error={choiceError ? "Choose one" : null}
                firstInputRef={firstChoice}
                columns={1}
              />
          )}

          <Field id={noteId} label="Note" tag="Optional" count={Array.from(note).length} max={INTRO_NOTE_MAX}>
            {(control) => (
              <Textarea
                {...control}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="min-h-24"
                placeholder={student ? "What draws you to the team?" : "Why you'd like to talk."}
              />
            )}
          </Field>

          {student && (
            <fieldset className="space-y-3">
              <legend className={cn(LABEL, "mb-2")}>Share with the team</legend>
              <label className={cn("flex items-start gap-3 text-sm leading-5", !hasResume && "text-ink-3")}>
                <input
                  type="checkbox"
                  className={cn(checkbox, FOCUS, "mt-0.5")}
                  checked={shareResume}
                  disabled={!hasResume}
                  onChange={(e) => setShareResume(e.target.checked)}
                />
                <span>
                  Resume
                  {!hasResume && <span className={cn(SMALL, "block text-ink-3")}>Add a resume in your profile first.</span>}
                </span>
              </label>
              <label className={cn("flex items-start gap-3 text-sm leading-5", !hasLinkedin && "text-ink-3")}>
                <input
                  type="checkbox"
                  className={cn(checkbox, FOCUS, "mt-0.5")}
                  checked={shareLinkedin}
                  disabled={!hasLinkedin}
                  onChange={(e) => setShareLinkedin(e.target.checked)}
                />
                <span>
                  LinkedIn
                  {!hasLinkedin && <span className={cn(SMALL, "block text-ink-3")}>Add LinkedIn in your profile first.</span>}
                </span>
              </label>
            </fieldset>
          )}

          <p aria-live="polite" className={error ? "text-sm leading-5 text-danger" : "sr-only"}>
            {error}
          </p>
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" onClick={close} className={buttonClass({ variant: "secondary" })}>
              Cancel
            </button>
            <button type="submit" aria-disabled={pending || undefined} className={buttonClass({ loading: pending })}>
              Send
            </button>
          </div>
        </form>
        )}
      </PaperDialog>
    </>
  );
}
