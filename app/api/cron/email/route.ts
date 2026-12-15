import { emailConfig } from "@/lib/email/config";
import { cronDeadline, cronSecret, drainAll, isAuthorizedCron, purge } from "@/lib/email/worker";

// Daily at 15:30 UTC (vercel.json; Vercel Hobby allows only daily crons, and
// writes that queue email also kick the worker right away): send queued emails. Vercel Cron calls this with
// `Authorization: Bearer <CRON_SECRET>`. With email off it only purges
// expired rows. Reading the request headers keeps this handler dynamic.

export const maxDuration = 300;

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }
  // No send starts later than 30 seconds before maxDuration runs out.
  const deadline = cronDeadline(Date.now(), maxDuration);
  const config = emailConfig();
  if (!config) {
    const secret = cronSecret();
    if (secret) await purge(secret);
    return Response.json({ enabled: false, sent: 0 }, { headers: NO_STORE });
  }
  const result = await drainAll(config, { maxTotal: 200, deadline });
  return Response.json({ enabled: true, ...result }, { headers: NO_STORE });
}
