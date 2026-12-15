"use client";

import { Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useId, useRef, useState, useTransition } from "react";
import { addAccountRole, deleteAccount, switchActiveRole, type DeleteAccountState } from "@/app/actions/account";
import { Button, buttonClass } from "@/components/paper/button";
import { PaperDialog } from "@/components/paper/dialog";
import { Field, Input } from "@/components/paper/field";
import { useToast } from "@/components/paper/toast";
import { H3, LABEL, LINK } from "@/components/paper/tokens";
import type { Role } from "@/lib/profiles";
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
        <p className="text-[15px] leading-[22px] text-ink-2">
          You own a startup with teammates, so your account can&apos;t be deleted yet. Make one of them the owner on the
          Team tab, or{" "}
          <Link href={STARTUP_PATH} className={LINK}>
            delete the startup
          </Link>
          , then come back here.
        </p>
        <Link href={TEAM_PATH} className={buttonClass({ variant: "secondary" })}>
          <Users aria-hidden="true" strokeWidth={1.5} />
          Go to the Team tab
        </Link>
      </div>
    );
  }

  function goAsFounder(path: string) {
    if (pending) return;
    setGoing(path);
    startSwitch(async () => {
      const result = holdsFounder ? await switchActiveRole("founder") : await addAccountRole("founder");
      if (result.status !== "ok") {
        toast({ message: result.message, tone: "danger" });
        setGoing(null);
        return;
      }
      router.push(path);
    });
  }

  return (
    <div className="max-w-prose space-y-4">
      <p className="text-[15px] leading-[22px] text-ink-2">
        You own a startup with teammates, so your account can&apos;t be deleted yet. Switch to Founder mode and make one
        of them the owner on the Team tab, or{" "}
        <button type="button" className={LINK} disabled={pending} onClick={() => goAsFounder(STARTUP_PATH)}>
          delete the startup
        </button>
        , then come back here.
      </p>
      <Button
        variant="secondary"
        loading={pending && going === TEAM_PATH}
        loadingLabel="Switching…"
        disabled={pending}
        onClick={() => goAsFounder(TEAM_PATH)}
      >
        <Users aria-hidden="true" strokeWidth={1.5} />
        Go to the Team tab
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
            This permanently deletes your account. It can&apos;t be undone.
          </p>
          <div className="mt-4 space-y-3 text-sm leading-5 text-ink-2">
            <div>
              <p className={LABEL}>Deleted</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 marker:text-ink-3">
                <li>Your profiles and resume</li>
                <li>Your follows and private notes</li>
                <li>Your intro requests, applications and cofounder decisions</li>
                <li>Your notifications and preferences</li>
                {hasStartup && <li>Your startup, with its updates and logo, since you&apos;re its only member</li>}
              </ul>
            </div>
            <div>
              <p className={LABEL}>Kept</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 marker:text-ink-3">
                <li>Updates you posted on a team&apos;s startup stay with the startup</li>
                {!hasStartup && <li>A startup you joined as an editor stays with its team</li>}
                <li>Admin audit entries keep your account id</li>
              </ul>
            </div>
          </div>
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
