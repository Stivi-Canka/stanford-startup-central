import "server-only";

// Email features (Milestone 7) are off unless the deployment turns them on.
// Everything else works the same with them off: email toggles in Settings
// say email isn't switched on, nothing is sent, and queued rows expire.
//
//   EMAIL_FEATURES_ENABLED=true     switch it on
//   RESEND_API_KEY=re_...           Resend API key (server only, never NEXT_PUBLIC)
//   EMAIL_FROM="Stanford Startup Central <updates@your-domain>"  a verified sender
//   CRON_SECRET=<random, 32+ chars> Vercel Cron's bearer secret; its SHA-256 must
//                                   also be registered in the database once:
//                                   select private.set_email_worker_secret('<CRON_SECRET>');
//   RESEND_API_URL                  optional, for tests (defaults to https://api.resend.com)

export type EmailConfig = {
  apiKey: string;
  from: string;
  workerSecret: string;
  apiUrl: string;
};

/** The email configuration, or null when email features are off or incomplete. */
export function emailConfig(): EmailConfig | null {
  if (process.env.EMAIL_FEATURES_ENABLED !== "true") return null;
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  const workerSecret = process.env.CRON_SECRET?.trim();
  if (!apiKey || !from || !workerSecret || workerSecret.length < 32) return null;
  const apiUrl = (process.env.RESEND_API_URL?.trim() || "https://api.resend.com").replace(/\/+$/, "");
  return { apiKey, from, workerSecret, apiUrl };
}

/** Whether email features are switched on (and fully configured). */
export function emailEnabled(): boolean {
  return emailConfig() !== null;
}
