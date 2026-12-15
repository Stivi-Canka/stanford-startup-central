import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { emailConfig, type EmailConfig } from "@/lib/email/config";
import { sendEmail } from "@/lib/email/send";
import { buildEmail } from "@/lib/email/templates";
import { siteUrl } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/public";

// The email worker (Milestone 7). It has no user session: it calls the outbox
// RPCs as `anon` with the worker secret (CRON_SECRET), which the database
// checks against the hash registered with private.set_email_worker_secret.
// Never log addresses, tokens or payloads: only row ids, kinds and counts.

/** Why a drain stopped before the queue (or its row limit) ran out. */
export type DrainStop = "deadline" | "rate_limited" | "unavailable" | "auth";

export type DrainResult = {
  taken: number;
  sent: number;
  failed: number;
  /** Claimed rows handed back untried (email_outbox_release). */
  released: number;
  stopped: DrainStop | null;
};

export type DrainOptions = {
  /** Most rows to claim in this call. */
  maxRows: number;
  /** Epoch ms: no send starts at or after this. */
  deadline: number;
};

/** Resend's default limit is 2 requests a second: keep sends this far apart. */
const SEND_SPACING_MS = 600;

/** Kept free under a route's maxDuration for an in-flight send (10s timeout) and the RPCs after it. */
const CRON_SAFETY_MARGIN_MS = 30_000;

/** The after() kick's budget, so it never holds a Server Action's function open for long. */
const KICK_BUDGET_MS = 8_000;
const KICK_MAX_ROWS = 5;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** An error string safe to store: no addresses, no token-like strings, capped. */
function scrubError(error: string): string {
  return error
    .replace(/[^\s@<>"'(),;:]+@[^\s@<>"'(),;:]+/g, "[address]")
    .replace(/[A-Za-z0-9_-]{32,}/g, "[redacted]")
    .slice(0, 500);
}

/** The short form of an error for logs ("Resend 429", "unusable payload"). */
const errorLabel = (error: string) => error.split(":")[0].slice(0, 60);

/** When a cron route must stop starting sends: its start plus maxDuration, less a safety margin. */
export function cronDeadline(startedAt: number, maxDurationSeconds: number): number {
  return startedAt + Math.max(0, maxDurationSeconds * 1000 - CRON_SAFETY_MARGIN_MS);
}

const emptyResult = (): DrainResult => ({ taken: 0, sent: 0, failed: 0, released: 0, stopped: null });

/**
 * Take up to `maxRows` queued emails, send each one, and report each result.
 *
 * - Sent, or a Resend 409 (this row's idempotency key was already used, so it
 *   went out): marked sent.
 * - A rejected email (any other 4xx) or an unusable payload: reported with
 *   the error, which frees the row for a later attempt (at most 5 in all).
 * - 5xx, a timeout or a network error: reported the same way, and the loop
 *   stops (the service is struggling; the next run tries again).
 * - 429: the loop stops without counting the attempt (Retry-After is honoured
 *   only by stopping; the worker never sleeps on it).
 * - 401/403: the whole run stops and is logged once; the key or sender is
 *   wrong, which isn't the row's fault, so the row isn't charged an attempt.
 *
 * Every row claimed but not tried (the deadline came, or the loop stopped) is
 * handed back with email_outbox_release.
 */
export async function drainOutbox(config: EmailConfig, { maxRows, deadline }: DrainOptions): Promise<DrainResult> {
  const result = emptyResult();
  if (Date.now() >= deadline) return { ...result, stopped: "deadline" };

  const supabase = await createPublicClient();
  const { data, error } = await supabase.rpc("email_outbox_take", {
    worker_secret: config.workerSecret,
    max_rows: Math.max(1, Math.min(200, Math.floor(maxRows))),
  });
  if (error) {
    console.error("Email outbox take failed:", error.code, error.message);
    return result;
  }
  const rows = data ?? [];
  result.taken = rows.length;
  const origin = siteUrl();
  const untried: number[] = [];

  for (const [index, row] of rows.entries()) {
    if (result.stopped) {
      untried.push(row.id);
      continue;
    }
    const spacing = index > 0 ? SEND_SPACING_MS : 0;
    if (Date.now() + spacing >= deadline) {
      result.stopped = "deadline";
      untried.push(row.id);
      continue;
    }
    if (spacing) await sleep(spacing);

    const email = buildEmail(row.kind, row.payload, origin);
    let sendError: string | null = null;
    if (!email) {
      sendError = "unusable payload";
    } else {
      const sent = await sendEmail(
        config,
        { to: row.to_email, subject: email.subject, text: email.text, html: email.html, unsubscribeUrl: email.unsubscribeUrl },
        { idempotencyKey: `outbox-${row.id}` },
      );
      if (!sent.ok) {
        if (sent.kind === "auth") {
          result.stopped = "auth";
          untried.push(row.id);
          console.error(
            `Email sending stopped: Resend refused the request (${sent.status}). Check RESEND_API_KEY and EMAIL_FROM.`,
          );
          continue;
        }
        if (sent.kind === "transient" && sent.status === 429) {
          result.stopped = "rate_limited";
          untried.push(row.id);
          console.error("Email sending paused: Resend rate limit.", { id: row.id, retryAfter: sent.retryAfter ?? null });
          continue;
        }
        if (sent.kind === "transient") result.stopped = "unavailable";
        sendError = scrubError(sent.error);
      } else if (sent.duplicate) {
        console.info("Email already sent (idempotent retry):", { id: row.id, kind: row.kind });
      }
    }

    if (sendError) {
      result.failed += 1;
      console.error("Email send failed:", { id: row.id, kind: row.kind, error: errorLabel(sendError) });
    } else {
      result.sent += 1;
    }
    const done = await supabase.rpc("email_outbox_done", {
      worker_secret: config.workerSecret,
      outbox_id: row.id,
      ...(sendError ? { send_error: sendError } : {}),
    });
    if (done.error) console.error("Email outbox done failed:", { id: row.id, code: done.error.code });
  }

  if (untried.length > 0) {
    const released = await supabase.rpc("email_outbox_release", {
      worker_secret: config.workerSecret,
      outbox_ids: untried,
    });
    if (released.error) {
      // The claims expire after 10 minutes anyway.
      console.error("Email outbox release failed:", { count: untried.length, code: released.error.code });
    } else {
      result.released = untried.length;
    }
  }
  return result;
}

/**
 * Drain in batches, up to `maxTotal` rows or the deadline. Stops early when a
 * batch comes back short (the queue is empty), stopped (deadline, rate limit,
 * outage or a refused key) or had a failure (a freed row would come straight
 * back in the next batch).
 */
export async function drainAll(
  config: EmailConfig,
  { maxTotal = 200, deadline }: { maxTotal?: number; deadline: number },
): Promise<DrainResult> {
  const total = emptyResult();
  const batchSize = 50;
  while (total.taken < maxTotal) {
    if (Date.now() >= deadline) {
      total.stopped = "deadline";
      break;
    }
    const batch = await drainOutbox(config, { maxRows: Math.min(batchSize, maxTotal - total.taken), deadline });
    total.taken += batch.taken;
    total.sent += batch.sent;
    total.failed += batch.failed;
    total.released += batch.released;
    total.stopped = batch.stopped;
    if (batch.stopped || batch.taken < batchSize || batch.failed > 0) break;
  }
  return total;
}

/** Queue this week's digests (the database skips anyone with nothing to read or a recent digest). */
export async function enqueueDigests(config: EmailConfig): Promise<number> {
  const supabase = await createPublicClient();
  const { data, error } = await supabase.rpc("email_enqueue_digests", { worker_secret: config.workerSecret });
  if (error) {
    console.error("Email digest enqueue failed:", error.code, error.message);
    return 0;
  }
  return typeof data === "number" ? data : 0;
}

/**
 * Drop expired outbox rows and old tokens. Runs even while sending is off.
 * Quietly does nothing when the secret isn't registered in the database yet.
 */
export async function purge(workerSecret: string): Promise<boolean> {
  const supabase = await createPublicClient();
  const { error } = await supabase.rpc("email_outbox_purge", { worker_secret: workerSecret });
  if (error) {
    if (error.code !== "42501") console.error("Email outbox purge failed:", error.code, error.message);
    return false;
  }
  return true;
}

/**
 * After a write that may have queued an email, try to send it right away once
 * the response is done. Best effort: the cron route is the durable backstop.
 * Does nothing while email is off.
 */
export function kickEmailWorker(): void {
  const config = emailConfig();
  if (!config) return;
  try {
    after(async () => {
      try {
        await drainOutbox(config, { maxRows: KICK_MAX_ROWS, deadline: Date.now() + KICK_BUDGET_MS });
      } catch (err) {
        console.error("Email worker kick failed:", err instanceof Error ? err.message.slice(0, 200) : "unknown error");
      }
    });
  } catch (err) {
    // after() outside a request scope: leave it to the cron.
    console.error("Email worker kick skipped:", err instanceof Error ? err.message.slice(0, 200) : "unknown error");
  }
}

// ---------------------------------------------------------------------------
// Cron authorization
// ---------------------------------------------------------------------------

const digest = (value: string) => createHash("sha256").update(value, "utf8").digest();

/** The cron secret from the environment, or null when it isn't set (or too short to trust). */
export function cronSecret(): string | null {
  const secret = process.env.CRON_SECRET?.trim();
  return secret && secret.length >= 32 ? secret : null;
}

/**
 * Whether a request carries `Authorization: Bearer <CRON_SECRET>`, compared in
 * constant time (both sides hashed to equal-length buffers first).
 */
export function isAuthorizedCron(request: Request): boolean {
  const secret = cronSecret();
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  const given = match ? match[1].trim() : "";
  return timingSafeEqual(digest(given), digest(secret)) && given.length > 0;
}
