"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { connectGoogle, signInWithGoogle } from "@/components/auth/google";
import { authButtonClass } from "@/components/auth/styles";
import { cn } from "@/lib/utils";

/** Google's "G" in its standard colours, as its branding rules ask. */
export function GoogleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" className={cn("size-[18px] shrink-0", className)}>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/**
 * "Continue with Google" (sign in or up) or "Connect Google" (link it to the
 * signed-in account). Render only when googleEnabled() says it's configured.
 */
export function GoogleButton({
  next,
  mode = "sign-in",
  className,
}: {
  /** A same-site path to land on afterwards. */
  next: string;
  mode?: "sign-in" | "connect";
  className?: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Back from Google can restore this page exactly as it was left: busy.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setPending(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  async function start() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const { error } = await (mode === "connect" ? connectGoogle(next) : signInWithGoogle(next));
      // Without an error the browser is already on its way to Google.
      if (!error) return;
      setError(authErrorMessage(error, "Couldn't reach Google. Please try again."));
    } catch {
      setError("Couldn't reach Google. Please try again.");
    }
    setPending(false);
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => void start()}
        aria-disabled={pending || undefined}
        aria-busy={pending || undefined}
        className={authButtonClass("secondary", cn("gap-2.5", mode === "connect" && "w-auto"))}
      >
        {pending ? <Loader2 aria-hidden="true" className="motion-safe:animate-spin" strokeWidth={1.5} /> : <GoogleMark />}
        {mode === "connect" ? "Connect Google" : "Continue with Google"}
      </button>
      <p role={error ? "alert" : undefined} className={error ? "mt-2 text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>
    </div>
  );
}

/** "or", between Google and the email form. */
export function OrDivider() {
  return (
    <div className="my-5 flex items-center gap-3 text-sm leading-5 text-ink-3">
      <span aria-hidden="true" className="h-px flex-1 bg-rule" />
      or
      <span aria-hidden="true" className="h-px flex-1 bg-rule" />
    </div>
  );
}
