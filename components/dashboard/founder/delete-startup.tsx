"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { deleteStartup } from "@/app/dashboard/startup/actions";
import { oneLine, type ActionState } from "@/components/dashboard/founder/startup-model";
import { Button } from "@/components/paper/button";
import { Field, Input } from "@/components/paper/field";
import { cn } from "@/lib/utils";
import { submitWithoutReset, useHydrated } from "@/components/paper/form";

// Delete startup, under the sheet: a quiet button that opens the confirm,
// where the founder types the name. The button stays off until it matches
// (the server checks again), then the action deletes and goes to /dashboard.

const idle: ActionState = { status: "idle" };

export function DeleteStartup({ name, className }: { name: string; className?: string }) {
  const [state, formAction, pending] = useActionState(deleteStartup, idle);
  const hydrated = useHydrated();
  const ids = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const shownName = oneLine(name);
  const matches = oneLine(typed) === shownName;
  const panelId = `${ids}-panel`;

  const returnFocus = useRef(false);
  useEffect(() => {
    if (open) inputRef.current?.focus();
    else if (returnFocus.current) toggleRef.current?.focus();
    returnFocus.current = false;
  }, [open, state]);

  function close() {
    returnFocus.current = true;
    setOpen(false);
    setTyped("");
  }

  return (
    <div className={className}>
      {!open && (
        <Button
          ref={toggleRef}
          variant="quiet"
          size="sm"
          aria-expanded={false}
          aria-controls={panelId}
          onClick={() => setOpen(true)}
          className="-ml-3.5 text-danger hover:text-danger"
        >
          Delete startup
        </Button>
      )}
      <div id={panelId} hidden={!open}>
        {open && (
          <form
            action={formAction}
            onSubmit={submitWithoutReset(formAction)}
            noValidate
            onKeyDown={(event) => {
              if (event.key === "Escape" && !pending) {
                event.preventDefault();
                close();
              }
            }}
            className="max-w-[640px] space-y-4 rounded-paper border border-danger/40 bg-paper-sheet p-5"
          >
            <p className="text-[15px] leading-[22px] text-ink">
              This deletes {shownName}, its updates and its logo, and takes it out of everyone&apos;s follows. It can&apos;t be undone.
            </p>
            <Field
              id={`${ids}-name`}
              label={
                <>
                  Type <span className="text-ink">{shownName}</span> to confirm
                </>
              }
              error={state.status === "error" ? state.message : null}
            >
              {(control) => (
                <Input
                  {...control}
                  ref={inputRef}
                  name="confirm_name"
                  autoComplete="off"
                  spellCheck={false}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  className="max-w-sm"
                />
              )}
            </Field>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                variant="danger"
                loading={pending}
                loadingLabel="Deleting…"
                disabled={hydrated && !matches}
              >
                Delete startup
              </Button>
              <Button variant="quiet" disabled={pending} onClick={close} className={cn(pending && "invisible")}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
