"use client";

import { Check, Copy, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { authHref } from "@/components/auth/landing";
import { authButtonClass } from "@/components/auth/styles";
import { Button } from "@/components/paper/button";
import { Field, Input } from "@/components/paper/field";
import { Skeleton } from "@/components/paper/skeleton";
import { useToast } from "@/components/paper/toast";
import { LINK, SMALL, TOUCH_LINK } from "@/components/paper/tokens";
import { useOnHide } from "@/components/paper/use-on-hide";
import { SITE_NAME } from "@/lib/site";
import { loadClient } from "@/lib/supabase/lazy";
import { cn } from "@/lib/utils";

// Two-factor with an authenticator app (Supabase Auth TOTP). Everything here
// runs in the browser client, which stores the upgraded session itself; the
// server and the database read the result from the session, never from here.

const CODE_LENGTH = 6;
const digitsOf = (value: string) => value.replace(/\D/g, "").slice(0, CODE_LENGTH);

/** The session is gone (signed out elsewhere, or an admin reset two-factor): only signing in again helps. */
function sessionEnded(error: { code?: string; name?: string } | null): boolean {
  return (
    error?.name === "AuthSessionMissingError" || error?.code === "session_not_found" || error?.code === "session_expired"
  );
}

/** Clear what's left of an ended session in this browser, then sign in and come back. */
async function signInAgain(next: string) {
  await (await loadClient()).auth.signOut({ scope: "local" });
  // A full load, so nothing rendered for the old session stays.
  window.location.assign(authHref("/auth/login", { next }));
}

/** Six digits, sent as soon as the last one is typed or pasted. */
function CodeField({
  value,
  onChange,
  onComplete,
  error,
  autoFocus,
  inputRef,
}: {
  value: string;
  onChange: (code: string) => void;
  onComplete: (code: string) => void;
  error: string | null;
  autoFocus?: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  return (
    <Field id="two-factor-code" label="6-digit code" error={error}>
      {(control) => (
        <Input
          {...control}
          ref={inputRef}
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus={autoFocus}
          spellCheck={false}
          placeholder="000000"
          className="tabular-nums tracking-[0.35em]"
          value={value}
          onChange={(event) => {
            const code = digitsOf(event.target.value);
            onChange(code);
            if (code.length === CODE_LENGTH && value.length < CODE_LENGTH) onComplete(code);
          }}
        />
      )}
    </Field>
  );
}

function SubmitButton({ pending, label, pendingLabel }: { pending: boolean; label: string; pendingLabel: string }) {
  return (
    <button
      type="submit"
      className={authButtonClass()}
      aria-disabled={pending || undefined}
      aria-busy={pending || undefined}
    >
      {pending && <Loader2 aria-hidden="true" className="motion-safe:animate-spin" strokeWidth={1.5} />}
      {pending ? pendingLabel : label}
    </button>
  );
}

/** Enter a code from any of the account's authenticators, then go to `next`. */
export function TwoFactorChallenge({ next }: { next: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useOnHide(() => {
    setPending(false);
    setCode("");
    setError(null);
  });

  /** Null when one of the authenticators accepted the code. */
  async function check(entered: string): Promise<string | null> {
    const { mfa } = (await loadClient()).auth;
    const { data, error } = await mfa.listFactors();
    if (error) {
      if (sessionEnded(error)) await signInAgain(next);
      return authErrorMessage(error);
    }
    let last: string | null = "No authenticator is set up for this account.";
    // People don't say which app they opened, so a backup's code works too.
    for (const factor of data.totp) {
      const { error } = await mfa.challengeAndVerify({ factorId: factor.id, code: entered });
      if (!error) return null;
      last = authErrorMessage(error, "Couldn't check that code. Please try again.");
      if (error.code !== "mfa_verification_failed") break;
    }
    return last;
  }

  async function submit(entered: string) {
    if (pending) return;
    if (entered.length < CODE_LENGTH) {
      setError("Enter all 6 digits.");
      inputRef.current?.focus();
      return;
    }
    setPending(true);
    setError(null);
    let problem: string | null;
    try {
      problem = await check(entered);
    } catch (err: unknown) {
      problem = authErrorMessage(err as { name?: string });
    }
    if (problem) {
      setError(problem);
      setCode("");
      setPending(false);
      inputRef.current?.focus();
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void submit(code);
      }}
      className="flex flex-col gap-5"
    >
      <CodeField
        value={code}
        onChange={(value) => {
          setCode(value);
          setError(null);
        }}
        onComplete={(value) => void submit(value)}
        error={error}
        autoFocus
        inputRef={inputRef}
      />
      <SubmitButton pending={pending} label="Continue" pendingLabel="Checking…" />
    </form>
  );
}

type Enrollment = { factorId: string; qr: string; secret: string; uri: string };

/** "Authenticator app", then "Backup authenticator", "Backup authenticator 2"… (names are unique per account). */
function nextName(taken: readonly string[]) {
  const names = ["Authenticator app", "Backup authenticator"];
  for (let i = 2; names.every((name) => taken.includes(name)); i++) names.push(`Backup authenticator ${i}`);
  return names.find((name) => !taken.includes(name))!;
}

/** Scan (or type) the key, enter one code, done. `backup` adds one more authenticator. */
export function TwoFactorSetup({ next, backup = false }: { next: string; backup?: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const started = useRef(false);
  const finished = useRef(false);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);

  const begin = useCallback(async () => {
    setLoadError(null);
    try {
      const { mfa } = (await loadClient()).auth;
      const { data: factors, error: listError } = await mfa.listFactors();
      if (listError) throw listError;
      // Setups that were started and never finished.
      const unfinished = factors.all.filter((factor) => factor.status === "unverified");
      await Promise.all(unfinished.map((factor) => mfa.unenroll({ factorId: factor.id })));
      const { data, error } = await mfa.enroll({
        factorType: "totp",
        issuer: SITE_NAME,
        friendlyName: nextName(factors.totp.map((factor) => factor.friendly_name ?? "")),
      });
      if (error) throw error;
      setEnrollment({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret, uri: data.totp.uri });
    } catch (err: unknown) {
      if (sessionEnded(err as { code?: string; name?: string })) return signInAgain(next);
      setLoadError(authErrorMessage(err as { code?: string; name?: string }, "Couldn't start the setup. Please try again."));
    }
  }, [next]);

  // A backup added later in this tab needs its own key, not the one just used.
  useOnHide(() => {
    if (!finished.current) return;
    finished.current = false;
    started.current = false;
    setEnrollment(null);
    setCode("");
    setPending(false);
  });

  useEffect(() => {
    // Once per visit: each call makes a new key.
    if (started.current) return;
    started.current = true;
    void begin();
  }, [begin]);

  async function submit(entered: string) {
    if (pending || !enrollment) return;
    if (entered.length < CODE_LENGTH) {
      setError("Enter all 6 digits.");
      inputRef.current?.focus();
      return;
    }
    setPending(true);
    setError(null);
    let failure: { code?: string; name?: string } | null;
    try {
      const { mfa } = (await loadClient()).auth;
      ({ error: failure } = await mfa.challengeAndVerify({ factorId: enrollment.factorId, code: entered }));
    } catch (err: unknown) {
      failure = err as { name?: string };
    }
    if (failure) {
      setCode("");
      setPending(false);
      if (failure.code === "mfa_factor_not_found") {
        setEnrollment(null);
        setError("That setup expired. Scan the new code.");
        void begin();
        return;
      }
      setError(authErrorMessage(failure, "Couldn't check that code. Please try again."));
      inputRef.current?.focus();
      return;
    }
    finished.current = true;
    toast({ tone: "ok", message: backup ? "Backup authenticator added" : "Two-factor is on" });
    router.replace(next);
    router.refresh();
  }

  async function copySecret(secret: string) {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ tone: "danger", message: "Couldn't copy the key. Select it instead." });
    }
  }

  if (loadError) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="text-sm leading-5 text-danger">{loadError}</p>
        <Button
          variant="secondary"
          size="xs"
          onClick={() => {
            void begin();
            window.requestAnimationFrame(() => inputRef.current?.focus());
          }}
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void submit(code);
      }}
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:gap-5">
        <div className="size-[208px] shrink-0 overflow-hidden rounded-paper border border-rule-strong bg-white p-2">
          {enrollment ? (
            // An SVG data URI from Supabase Auth; next/image adds nothing here.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={enrollment.qr} alt="QR code for your authenticator app" width={190} height={190} className="size-full" />
          ) : (
            <Skeleton className="size-full" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className={cn(SMALL, "text-ink-2")}>Scan the code with your app, or enter this key.</p>
          {enrollment ? (
            <>
              <p className="mt-3 select-all font-mono text-[13px] leading-5 text-ink" translate="no">
                {enrollment.secret.match(/.{1,4}/g)?.join(" ")}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                <Button variant="secondary" size="xs" onClick={() => void copySecret(enrollment.secret)}>
                  {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                  <span aria-live="polite">{copied ? "Copied" : "Copy key"}</span>
                </Button>
                {/* On a phone the app is on the same screen, so there's nothing to scan with. */}
                <a href={enrollment.uri} className={cn(LINK, TOUCH_LINK, "hidden text-sm [@media(pointer:coarse)]:inline-flex")}>
                  Open authenticator app
                </a>
              </div>
            </>
          ) : (
            <div role="status" className="mt-4 space-y-2">
              <span className="sr-only">Making your key…</span>
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          )}
        </div>
      </div>

      <CodeField
        value={code}
        onChange={(value) => {
          setCode(value);
          setError(null);
        }}
        onComplete={(value) => void submit(value)}
        error={error}
        inputRef={inputRef}
      />
      <SubmitButton pending={pending} label={backup ? "Add authenticator" : "Turn on two-factor"} pendingLabel="Checking…" />
    </form>
  );
}
