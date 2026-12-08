import { destinationAfterAuth } from "@/components/auth/landing";

// The email someone just signed up with (and where they were headed), kept in
// sessionStorage for this tab only, so "Check your email" can name the address
// and resend the link. It's only ever displayed as text. Storage can be
// unavailable (private windows, blocked site data), so every access is guarded.

const KEY = "sfc:pending-sign-up";

export type PendingSignUp = { email: string; next: string };

export function rememberSignUp(pending: PendingSignUp) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(pending));
  } catch {
    // The page falls back to asking for the email.
  }
}

/** The raw stored value, for useSyncExternalStore (a string is stable between reads). */
export function readPendingRaw(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** sessionStorage doesn't notify the tab that wrote it, so there's nothing to subscribe to. */
export function subscribePending() {
  return () => {};
}

export function parsePending(raw: string | null): PendingSignUp | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const { email, next } = value as Record<string, unknown>;
    if (typeof email !== "string" || email.length === 0 || email.length > 320) return null;
    return { email, next: destinationAfterAuth(typeof next === "string" ? next : null) };
  } catch {
    return null;
  }
}
