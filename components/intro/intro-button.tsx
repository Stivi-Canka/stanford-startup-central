"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";
import { requestIntro } from "@/app/actions/intros";
import { Button, buttonClass } from "@/components/paper/button";
import { ChoiceList } from "@/components/paper/choice-list";
import { PaperDialog } from "@/components/paper/dialog";
import { Field, Textarea } from "@/components/paper/field";
import { useToast } from "@/components/paper/toast";
import { H3, META, SMALL } from "@/components/paper/tokens";
import { ShareFields } from "@/components/share-fields";
import { INTEREST_OPTIONS, INTRO_NOTE_MAX, introStatusLabel, type IntroInterest, type IntroKind } from "@/lib/intros";
import { reach } from "@/lib/reach";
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
  /** The student profile editor, for whatever isn't there yet. */
  profileHref?: string;
};

/**
 * "Request intro" (investors) or "I'm interested" (students) on a dossier.
 * Opens a short form: what they're interested in (students), an optional note
 * (300 characters) and, for students, whether to share their resume and
 * LinkedIn. Nothing about either side's contact details is shared until the
 * startup accepts.
 */
export function IntroButton({
  startupId,
  startupName,
  kind,
  existing,
  hasResume = false,
  hasLinkedin = false,
  profileHref = "/dashboard/profile",
}: IntroButtonProps) {
  const { toast } = useToast();
  const [sent, setSent] = useState<{ status: string } | null>(existing);
  const [open, setOpen] = useState(false);
  const [interest, setInterest] = useState<IntroInterest | null>(null);
  const [note, setNote] = useState("");
  const [shareResume, setShareResume] = useState(false);
  const [shareLinkedin, setShareLinkedin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [choiceError, setChoiceError] = useState(false);
  const firstChoice = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const titleId = useId();
  const noteId = useId();
  // Replaces the button once sent, and takes its focus.
  const sentRef = useRef<HTMLAnchorElement>(null);
  const student = kind === "interest";
  // "Request intro" (not "an intro") keeps Follow, this and the icon pair on one line on phones.
  const label = student ? "I'm interested" : "Request intro";

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    if (student && !interest) {
      // The error sits under the group's legend, and focus moves to its first choice (DESIGN.md §6.3).
      setChoiceError(true);
      firstChoice.current?.focus();
      return;
    }
    if (Array.from(note.trim()).length > INTRO_NOTE_MAX) {
      setNoteError(`Keep the note to ${INTRO_NOTE_MAX} characters or fewer.`);
      document.getElementById(noteId)?.focus();
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await reach(() =>
        requestIntro({ startupId, kind, interest, note, shareResume, shareLinkedin }),
      );
      if (!result.ok) return setError(result.error);
      setSent({ status: "pending" });
      setOpen(false);
      toast({ message: student ? "Interest sent" : "Intro requested", tone: "ok" });
    });
  };

  // A reopened form starts without the last attempt's errors.
  const close = () => {
    setOpen(false);
    setChoiceError(false);
    setNoteError(null);
    setError(null);
  };

  return (
    <>
      {sent ? (
        <Link ref={sentRef} href="/dashboard/intros" className={buttonClass({ variant: "secondary", size: "sm" })}>
          <Check aria-hidden="true" strokeWidth={1.5} />
          {student ? "Interest sent" : "Intro requested"}
          <span className={cn(META, "ml-0.5")}>{introStatusLabel(sent.status)}</span>
        </Link>
      ) : (
        <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
          {label}
          <span className="sr-only"> to {startupName}</span>
        </Button>
      )}
      <PaperDialog open={open} onClose={close} busy={pending} returnFocus={sentRef} labelledBy={titleId} size="md">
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

          <Field id={noteId} label="Note" tag="Optional" count={Array.from(note).length} max={INTRO_NOTE_MAX} error={noteError}>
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
                placeholder={student ? "What draws you to the team?" : "Why you'd like to talk."}
              />
            )}
          </Field>

          {student && (
            <ShareFields
              items={[
                { has: hasResume, label: "Resume", name: "resume", anchor: "resume", checked: shareResume, set: setShareResume },
                { has: hasLinkedin, label: "LinkedIn", name: "LinkedIn", anchor: "linkedin", checked: shareLinkedin, set: setShareLinkedin },
              ]}
              profileHref={profileHref}
            />
          )}

          <p role="alert" className={error ? "text-sm leading-5 text-danger" : "sr-only"}>
            {error}
          </p>
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="secondary" aria-disabled={pending || undefined} onClick={close}>
              Cancel
            </Button>
            <Button type="submit" loading={pending} loadingLabel="Sending…">
              Send
            </Button>
          </div>
        </form>
      </PaperDialog>
    </>
  );
}
