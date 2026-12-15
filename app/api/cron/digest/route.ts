import { emailConfig } from "@/lib/email/config";
import { cronDeadline, cronSecret, drainAll, enqueueDigests, isAuthorizedCron, purge } from "@/lib/email/worker";

// Weekly, Monday 16:00 UTC (8am Pacific in winter, 9am in summer; vercel.json):
// queue the weekly digests, then start sending them. The daily email cron
// sends whatever this run doesn't get to the next day. Same bearer secret as
// the email cron.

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
    return Response.json({ enabled: false, queued: 0, sent: 0 }, { headers: NO_STORE });
  }
  const queued = await enqueueDigests(config);
  const result = await drainAll(config, { maxTotal: 200, deadline });
  return Response.json({ enabled: true, queued, ...result }, { headers: NO_STORE });
}
