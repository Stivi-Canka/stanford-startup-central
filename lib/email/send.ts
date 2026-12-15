import "server-only";

import type { EmailConfig } from "@/lib/email/config";

// Sends one email through Resend's REST API with fetch (no SDK).
// https://resend.com/docs/api-reference/emails/send-email
// https://resend.com/docs/dashboard/emails/idempotency-keys

export type OutgoingEmail = {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** One-click unsubscribe URL (RFC 8058), when the email has one. */
  unsubscribeUrl?: string;
};

/**
 * What a send came to, for the worker to decide what happens next:
 * - `ok`: accepted (or a 409: Resend already has a request with this
 *   idempotency key, so the email is sent or being sent; `duplicate` is true).
 * - `auth`: 401/403. The API key or sender is wrong, so every send would fail.
 * - `transient`: 429, 5xx, a timeout or a network error. Worth retrying later,
 *   not now. `retryAfter` is the 429's Retry-After in seconds, when given.
 * - `rejected`: any other 4xx. Something about this email; it retries a few
 *   times through the outbox and then stops.
 */
export type SendResult =
  | { ok: true; duplicate: boolean }
  | { ok: false; kind: "auth" | "transient" | "rejected"; status: number | null; retryAfter?: number; error: string };

/** Seconds from a Retry-After header (seconds or an HTTP date), or undefined. */
function retryAfterSeconds(value: string | null): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.ceil(seconds);
  const at = Date.parse(value);
  return Number.isNaN(at) ? undefined : Math.max(0, Math.ceil((at - Date.now()) / 1000));
}

export async function sendEmail(
  config: EmailConfig,
  email: OutgoingEmail,
  { idempotencyKey }: { idempotencyKey: string },
): Promise<SendResult> {
  const headers: Record<string, string> = {};
  if (email.unsubscribeUrl) {
    headers["List-Unsubscribe"] = `<${email.unsubscribeUrl}>`;
    headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
  }
  let res: Response;
  try {
    res = await fetch(`${config.apiUrl}/emails`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        // The same key on a retry makes Resend return 409 instead of sending twice.
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        from: config.from,
        to: [email.to],
        subject: email.subject,
        text: email.text,
        html: email.html,
        headers,
      }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
  } catch (err) {
    // Timeout (AbortSignal.timeout) or a network failure: the email may or may
    // not have gone out, and the idempotency key covers the retry either way.
    const name = err instanceof Error ? err.name : "";
    const error = name === "TimeoutError" ? "Resend timeout" : `Resend network error: ${err instanceof Error ? err.message.slice(0, 200) : "send failed"}`;
    return { ok: false, kind: "transient", status: null, error };
  }

  if (res.ok) return { ok: true, duplicate: false };
  if (res.status === 409) {
    await res.body?.cancel().catch(() => {});
    return { ok: true, duplicate: true };
  }
  const body = await res.text().catch(() => "");
  const error = `Resend ${res.status}: ${body.slice(0, 200)}`;
  if (res.status === 401 || res.status === 403) return { ok: false, kind: "auth", status: res.status, error };
  if (res.status === 429) {
    return { ok: false, kind: "transient", status: 429, retryAfter: retryAfterSeconds(res.headers.get("retry-after")), error };
  }
  if (res.status >= 500) return { ok: false, kind: "transient", status: res.status, error };
  return { ok: false, kind: "rejected", status: res.status, error };
}
