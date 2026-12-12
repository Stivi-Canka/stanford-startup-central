"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { deleteAccount, type DeleteAccountState } from "@/app/actions/account";
import { Button } from "@/components/paper/button";
import { PaperDialog } from "@/components/paper/dialog";
import { Field, Input } from "@/components/paper/field";
import { submitWithoutReset } from "@/components/paper/form";
import { H3 } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// Settings' danger section: "Delete account" opens a small paper dialog where
// the viewer types their account email to confirm. The button stays off until
// it matches (the server checks again, case-insensitively), then
// deleteAccount removes their files and account, signs out and goes home.

const IDLE: DeleteAccountState = { status: "idle" };

const normalize = (value: string) => value.trim().toLowerCase();

export function DeleteAccount({ email, hasStartup }: { email: string; hasStartup: boolean }) {
  const [state, formAction, pending] = useActionState(deleteAccount, IDLE);
  const ids = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const headingId = `${ids}-title`;
  const matches = normalize(typed) === normalize(email);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // Esc, the close button and a click outside always close (the dialog has
  // already played its exit); Cancel is off while the deletion runs.
  function close() {
    setOpen(false);
    setTyped("");
  }

  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)} aria-haspopup="dialog">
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
          <form action={formAction} onSubmit={submitWithoutReset(formAction)} noValidate className="mt-5 space-y-5">
            <Field
              id={`${ids}-email`}
              label={
                <>
                  Type <span className="break-all text-ink">{email}</span> to confirm
                </>
              }
              error={state.status === "error" ? state.message : null}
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
                  onChange={(e) => setTyped(e.target.value)}
                />
              )}
            </Field>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" variant="danger" loading={pending} loadingLabel="Deleting…" disabled={!matches}>
                Delete account
              </Button>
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
