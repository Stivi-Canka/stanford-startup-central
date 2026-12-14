"use client";

import { Check, Handshake, Sparkles } from "lucide-react";
import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { requestIntro } from "@/app/actions/intros";
import { buttonClass } from "@/components/paper/button";
import { ChoiceList } from "@/components/paper/choice-list";
import { PaperDialog } from "@/components/paper/dialog";
import { Field, Textarea } from "@/components/paper/field";
import { useToast } from "@/components/paper/toast";
import { FOCUS, H3, META } from "@/components/paper/tokens";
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
 * "Request an intro" (investors) or "I'm interested" (students) on a dossier.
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
  const [pending, startTransition] = useTransition();
  const titleId = useId();
  const noteId = useId();
  const student = kind === "interest";
  const label = student ? "I'm interested" : "Request an intro";
  const Icon = student ? Sparkles : Handshake;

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
    if (student && !interest) return setError("Choose what you're interested in.");
    if (Array.from(note.trim()).length > INTRO_NOTE_MAX) return setError(`Keep the note under ${INTRO_NOTE_MAX} characters.`);
    setError(null);
    startTransition(async () => {
      const result = await requestIntro({ startupId, kind, interest, note, shareResume, shareLinkedin });
      if (!result.ok) return setError(result.error);
      setSent({ status: "pending" });
      setOpen(false);
      toast({
        message: student ? `Sent. ${startupName} will see your interest.` : `Sent. ${startupName} will see your request.`,
        tone: "ok",
      });
    });
  };

  const checkbox = "size-4 shrink-0 accent-[var(--ink)]";

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonClass({ variant: "secondary", size: "sm" })}>
        <Icon aria-hidden="true" strokeWidth={1.5} />
        {label}
        <span className="sr-only"> to {startupName}</span>
      </button>
      <PaperDialog open={open} onClose={() => setOpen(false)} labelledBy={titleId} size="md">
        {open && (
          <form onSubmit={submit} className="space-y-6 p-5 sm:p-8">
            <div className="pr-10">
              <h2 id={titleId} className={H3}>
                {student ? `Interested in ${startupName}?` : `Request an intro to ${startupName}`}
              </h2>
              <p className="mt-1 text-[15px] leading-[22px] text-ink-2">
                {student
                  ? "The team sees your student profile summary. Your email is shared only if they accept."
                  : "The team sees your investor profile. Your email is shared only if they accept."}
              </p>
            </div>

            {student && (
              <ChoiceList
                legend="What are you interested in?"
                options={INTEREST_OPTIONS}
                value={interest}
                onChange={(v) => setInterest(v)}
                columns={1}
              />
          )}

          <Field id={noteId} label="A short note" tag="Optional" count={Array.from(note).length} max={INTRO_NOTE_MAX}>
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
              <legend className="mb-2 font-mono text-xs font-medium leading-4 text-ink-2">Share with the team</legend>
              <label className={cn("flex items-start gap-3 text-[15px] leading-[22px]", !hasResume && "text-ink-3")}>
                <input
                  type="checkbox"
                  className={cn(checkbox, FOCUS, "mt-[3px]")}
                  checked={shareResume}
                  disabled={!hasResume}
                  onChange={(e) => setShareResume(e.target.checked)}
                />
                <span>
                  My resume
                  {!hasResume && <span className={cn(META, "block")}>Upload one in your profile to share it.</span>}
                </span>
              </label>
              <label className={cn("flex items-start gap-3 text-[15px] leading-[22px]", !hasLinkedin && "text-ink-3")}>
                <input
                  type="checkbox"
                  className={cn(checkbox, FOCUS, "mt-[3px]")}
                  checked={shareLinkedin}
                  disabled={!hasLinkedin}
                  onChange={(e) => setShareLinkedin(e.target.checked)}
                />
                <span>
                  My LinkedIn
                  {!hasLinkedin && <span className={cn(META, "block")}>Add it to your profile to share it.</span>}
                </span>
              </label>
            </fieldset>
          )}

          <p aria-live="polite" className={error ? "text-sm leading-5 text-danger" : "sr-only"}>
            {error}
          </p>
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" onClick={() => setOpen(false)} className={buttonClass({ variant: "secondary" })}>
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
