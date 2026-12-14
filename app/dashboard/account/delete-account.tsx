"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { deleteAccount, type DeleteAccountState } from "@/app/actions/account";
import { Button } from "@/components/paper/button";
import { PaperDialog } from "@/components/paper/dialog";
import { Field, Input } from "@/components/paper/field";
import { useToast } from "@/components/paper/toast";
import { H3 } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// Settings' danger section: "Delete account" opens a small paper dialog where
// the viewer types their account email to confirm. The button stays off until
// it matches (the server checks again, case-insensitively), then
// deleteAccount removes their files and account, signs out and goes home.

const IDLE: DeleteAccountState = { status: "idle" };

const normalize = (value: string) => value.trim().toLowerCase();

export function DeleteAccount({ email, hasStartup }: { email: string; hasStartup: boolean }) {
  const { toast } = useToast();
  const [state, formAction, pending] = useActionState(deleteAccount, IDLE);
  const ids = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const headingId = `${ids}-title`;
  const matches = normalize(typed) === normalize(email);

  const lastStateRef = useRef(state);
  useEffect(() => {
    if (lastStateRef.current === state) return;
    lastStateRef.current = state;
    if (state.status === "error") {
      const msg = state.message ?? "Couldn't delete your account. Please try again.";
      setError(msg);
      toast({ message: msg, tone: "danger" });
      inputRef.current?.focus();
    }
  }, [state, toast]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function openDialog() {
    setError(null);
    setTyped("");
    setOpen(true);
  }

  // Esc, the close button and a click outside always close (the dialog has
  // already played its exit); Cancel is off while the deletion runs.
  function close() {
    setOpen(false);
    setTyped("");
    setError(null);
  }

  function submitDelete() {
    if (pending || !matches) return;
    setError(null);
    const formData = new FormData();
    formData.set("confirm_email", typed);
    startTransition(() => formAction(formData));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitDelete();
  }

  return (
    <>
      <Button variant="danger" onClick={openDialog} aria-haspopup="dialog">
        Delete account
      </Button>

      <PaperDialog open={open} onClose={close} labelledBy={headingId} size="sm">
        <div className="rounded-paper bg-paper-sheet p-5 shadow-sheet sm:p-6">
          <h2 id={headingId} className={cn(H3, "pr-10")}>
            Delete your account?
          </h2>
          <p className="mt-2 text-[15px] leading-[22px] text-ink-2">
            This permanently deletes your account, your profiles and follows, and any resume you uploaded
            {hasStartup ? ", plus your startup with its updates and logo" : ""}. It can&apos;t be undone.
          </p>
          <form action={formAction} onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
            <Field
              id={`${ids}-email`}
              label={
                <>
                  Type <span className="break-all text-ink">{email}</span> to confirm
                </>
              }
              error={error}
            >
              {(control) => (
                <Input
                  {...control}
                  ref={inputRef}
                  name="confirm_email"
                  type="email"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={typed}
                  onChange={(e) => {
                    setTyped(e.target.value);
                    if (error) setError(null);
                  }}
                />
              )}
            </Field>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" variant="danger" loading={pending} loadingLabel="Deleting…" disabled={!matches}>
                Delete account
              </Button>
              {error && matches && !pending && (
                <Button type="button" variant="secondary" size="sm" onClick={submitDelete}>
                  Retry
                </Button>
              )}
              <Button variant="quiet" disabled={pending} onClick={close}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      </PaperDialog>
    </>
  );
}
