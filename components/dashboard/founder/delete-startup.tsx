"use client";

import { startTransition, useEffect, useId, useRef, useState } from "react";
import { deleteStartup } from "@/app/dashboard/startup/actions";
import { oneLine, type ActionState } from "@/components/dashboard/founder/startup-model";
import { Button } from "@/components/paper/button";
import { Field, Input } from "@/components/paper/field";
import { useHydrated, useServerForm } from "@/components/paper/form";
import { cn } from "@/lib/utils";

// Delete startup, under the sheet: a quiet button that opens the confirm,
// where the founder types the name. The button stays off until it matches
// (the server checks again), then the action deletes and goes to /dashboard.

const idle: ActionState = { status: "idle" };
const failed = (message: string): ActionState => ({ status: "error", message });

export function DeleteStartup({ name, className }: { name: string; className?: string }) {
  const [state, formAction, pending] = useServerForm(deleteStartup, idle, failed);
  const hydrated = useHydrated();
  const ids = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const shownName = oneLine(name);
  const matches = oneLine(typed) === shownName;
  const panelId = `${ids}-panel`;

  const lastStateRef = useRef(state);
  useEffect(() => {
    if (lastStateRef.current === state) return;
    lastStateRef.current = state;
    if (state.status === "error") {
      setError(state.message ?? "Couldn't delete your startup. Please try again.");
      inputRef.current?.focus();
    }
  }, [state]);

  const returnFocus = useRef(false);
  useEffect(() => {
    if (open) inputRef.current?.focus();
    else if (returnFocus.current) toggleRef.current?.focus();
    returnFocus.current = false;
  }, [open]);

  function openPanel() {
    setError(null);
    setTyped("");
    setOpen(true);
  }

  function close() {
    returnFocus.current = true;
    setOpen(false);
    setTyped("");
    setError(null);
  }

  function submitDelete() {
    if (pending || !matches) return;
    setError(null);
    const formData = new FormData();
    formData.set("confirm_name", typed);
    startTransition(() => formAction(formData));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitDelete();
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
          onClick={openPanel}
          className="-ml-3.5 text-danger hover:text-danger"
        >
          Delete startup
        </Button>
      )}
      <div id={panelId} hidden={!open}>
        {open && (
          <form
            action={formAction}
            onSubmit={handleSubmit}
            noValidate
            onKeyDown={(event) => {
              if (event.key === "Escape" && !pending) {
                event.preventDefault();
                close();
              }
            }}
            // Full sheet width on a neutral frame: red is kept for the delete button itself.
            className="space-y-4 rounded-paper border border-rule-strong bg-paper-sheet p-5 duration-150 ease-out animate-in fade-in-0 slide-in-from-top-1 motion-reduce:animate-none"
          >
            <p className="text-sm leading-5 text-ink [overflow-wrap:anywhere]">
              Deletes {shownName}, its updates, roles, applications, intro requests, logo and follows. This can&apos;t be
              undone.
            </p>
            <Field
              id={`${ids}-name`}
              label={
                <>
                  Type <span className="text-ink [overflow-wrap:anywhere]">{shownName}</span> to confirm
                </>
              }
              error={error}
            >
              {(control) => (
                <Input
                  {...control}
                  ref={inputRef}
                  name="confirm_name"
                  autoComplete="off"
                  spellCheck={false}
                  value={typed}
                  onChange={(e) => {
                    setTyped(e.target.value);
                    if (error) setError(null);
                  }}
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
              {error && matches && !pending && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    // Retry goes away once pressed.
                    inputRef.current?.focus();
                    submitDelete();
                  }}
                >
                  Retry
                </Button>
              )}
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
