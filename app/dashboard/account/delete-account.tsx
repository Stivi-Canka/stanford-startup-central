"use client";

import { Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useId, useRef, useState, useTransition } from "react";
import { addAccountRole, deleteAccount, switchActiveRole, type DeleteAccountState } from "@/app/actions/account";
import { Button, buttonClass } from "@/components/paper/button";
import { PaperDialog } from "@/components/paper/dialog";
import { Field, Input } from "@/components/paper/field";
import { useServerForm } from "@/components/paper/form";
import { useToast } from "@/components/paper/toast";
import { H3, LABEL, LINK, SMALL } from "@/components/paper/tokens";
import type { Role } from "@/lib/profiles";
import { reach } from "@/lib/reach";
import { cn } from "@/lib/utils";

// Settings' danger section: "Delete account" opens a small paper dialog where
// the viewer types their account email to confirm. The button stays off until
// it matches (the server checks again, case-insensitively), then
// deleteAccount removes their files and account, signs out and goes home.
// An owner whose startup has teammates (`blocked`) sees why they can't yet,
// with the way to the Team tab, instead of the button.

const TEAM_PATH = "/dashboard/startup/team";
/** The founder dashboard's editor holds Delete startup. */
const STARTUP_PATH = "/dashboard";

const IDLE: DeleteAccountState = { status: "idle" };
const failed = (message: string): DeleteAccountState => ({ status: "error", message });

const normalize = (value: string) => value.trim().toLowerCase();

/**
 * Settings' blocked state: the account owns a startup that has other members.
 * The Team tab and the startup editor only open in Founder mode, so outside it
 * the calls to action switch to Founder mode first (adding the role back if it
 * was removed), then go there.
 */
function TransferFirst({ activeRole, holdsFounder }: { activeRole: Role | null; holdsFounder: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startSwitch] = useTransition();
  const [going, setGoing] = useState<string | null>(null);

  if (activeRole === "founder") {
    return (
      <div className="max-w-prose space-y-4">
        <p className={cn(SMALL, "text-ink-2")}>
          Your startup has teammates. Transfer ownership on the Team tab or{" "}
          <Link href={STARTUP_PATH} className={LINK}>
            delete your startup
          </Link>{" "}
          first.
        </p>
        <Link href={TEAM_PATH} className={buttonClass({ variant: "secondary" })}>
          <Users aria-hidden="true" strokeWidth={1.5} />
          Open Team tab
        </Link>
      </div>
    );
  }

  function goAsFounder(path: string) {
    if (pending) return;
    setGoing(path);
    startSwitch(async () => {
      const result = await reach(async () => {
        const answer = holdsFounder ? await switchActiveRole("founder") : await addAccountRole("founder");
        return answer.status === "ok" ? { ok: true as const } : { ok: false as const, error: answer.message };
      });
      if (!result.ok) {
        toast({ message: result.error, tone: "danger" });
        setGoing(null);
        return;
      }
      router.push(path);
    });
  }

  return (
    <div className="max-w-prose space-y-4">
      <p className={cn(SMALL, "text-ink-2")}>
        Your startup has teammates. Switch to Founder to transfer ownership or{" "}
        <button
          type="button"
          className={LINK}
          aria-disabled={pending || undefined}
          onClick={() => goAsFounder(STARTUP_PATH)}
        >
          {pending && going === STARTUP_PATH ? "Switching…" : "delete your startup"}
        </button>{" "}
        first.
      </p>
      <Button
        variant="secondary"
        loading={pending && going === TEAM_PATH}
        loadingLabel="Switching…"
        aria-disabled={pending || undefined}
        onClick={() => goAsFounder(TEAM_PATH)}
      >
        <Users aria-hidden="true" strokeWidth={1.5} />
        Open Team tab
      </Button>
    </div>
  );
}

export function DeleteAccount(props: {
  email: string;
  hasStartup: boolean;
  blocked?: boolean;
  /** The active dashboard mode: the Team tab and startup editor open only in Founder mode. */
  activeRole: Role | null;
  /** Whether the account holds the founder role (else Founder mode needs it added back). */
  holdsFounder: boolean;
}) {
  if (props.blocked) return <TransferFirst activeRole={props.activeRole} holdsFounder={props.holdsFounder} />;
  return <DeleteAccountDialog email={props.email} hasStartup={props.hasStartup} />;
}

function DeleteAccountDialog({ email, hasStartup }: { email: string; hasStartup: boolean }) {
  const [state, formAction, pending] = useServerForm(deleteAccount, IDLE, failed);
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
      setError(state.message ?? "Couldn't delete your account. Please try again.");
      inputRef.current?.focus();
    }
  }, [state]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function openDialog() {
    setError(null);
    setTyped("");
    setOpen(true);
  }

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

      <PaperDialog open={open} onClose={close} busy={pending} labelledBy={headingId} size="sm">
        <div className="p-5 sm:p-6">
          <h2 id={headingId} className={cn(H3, "pr-10")}>
            Delete your account?
          </h2>
          <p className={cn(SMALL, "mt-2 text-ink-2")}>This can&apos;t be undone.</p>
          <div className="mt-4 space-y-3 text-sm leading-5 text-ink-2">
            <div>
              <p className={LABEL}>Deleted</p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-5 marker:text-ink-3">
                <li>Profiles and resume</li>
                <li>Follows and private notes</li>
                <li>Requests, applications and matches</li>
                <li>Notifications and preferences</li>
                {hasStartup && <li>Your startup, its updates and logo</li>}
              </ul>
            </div>
            <div>
              <p className={LABEL}>Kept</p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-5 marker:text-ink-3">
                <li>Updates you posted on a team&apos;s startup</li>
                {!hasStartup && <li>A startup you joined as an editor</li>}
                <li>Admin audit entries with your account id</li>
              </ul>
            </div>
          </div>
          <form action={formAction} onSubmit={handleSubmit} noValidate className="mt-5 flex flex-col gap-5">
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
              <Button variant="quiet" aria-disabled={pending || undefined} onClick={close}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      </PaperDialog>
    </>
  );
}
