import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MastheadPage } from "@/components/masthead-page";
import { EmptyState } from "@/components/paper/empty";
import { SkeletonText } from "@/components/paper/skeleton";
import { H3, LINK, META, TOUCH_LINK } from "@/components/paper/tokens";
import { requireViewer } from "@/lib/auth";
import { formatAbsoluteDate } from "@/lib/dates";
import { emailEnabled } from "@/lib/email/config";
import { isUuid, sectorLabel, stageLabel } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Weekly digest preview",
  description: "What your weekly digest email would list this week.",
};

const PATH = "/dashboard/account/digest";

// A preview of the signed-in person's weekly digest (my_digest_preview): the
// same list the email would carry this week, built by the same database
// function. Works whether email is on or off.
export default function DigestPreviewPage() {
  return (
    <MastheadPage title="Settings" context="Your weekly digest, as it would be sent this week">
      <div className="mx-auto w-full max-w-2xl">
        <p className="mb-6 text-sm leading-5">
          <Link href="/dashboard/account#notifications" className={cn(LINK, TOUCH_LINK)}>
            Back to Settings
          </Link>
        </p>
        <Suspense fallback={<SkeletonText lines={6} />}>
          <DigestPreview />
        </Suspense>
      </div>
    </MastheadPage>
  );
}

type DigestUpdate = { startupName: string; slug: string; updateId: string; title: string; createdAt: string };
type DigestStartup = { name: string; slug: string; oneLiner: string | null; stage: string | null; sectors: string[] };

const SLUG = /^[a-z0-9-]{1,100}$/;

const text = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value : null);
const record = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** Reads the RPC's JSON defensively: entries that don't have what a link needs are left out. */
function parseDigest(raw: unknown): { updates: DigestUpdate[]; startups: DigestStartup[] } {
  const body = record(raw);
  const updates: DigestUpdate[] = [];
  for (const item of list(body?.updates)) {
    const u = record(item);
    const startupName = text(u?.startup_name);
    const slug = text(u?.startup_slug);
    const updateId = text(u?.update_id);
    const title = text(u?.title);
    const createdAt = text(u?.created_at);
    if (!startupName || !slug || !SLUG.test(slug) || !isUuid(updateId) || !title || !createdAt) continue;
    updates.push({ startupName, slug, updateId: updateId.toLowerCase(), title, createdAt });
  }
  const startups: DigestStartup[] = [];
  for (const item of list(body?.startups)) {
    const s = record(item);
    const name = text(s?.name);
    const slug = text(s?.slug);
    if (!name || !slug || !SLUG.test(slug)) continue;
    startups.push({
      name,
      slug,
      oneLiner: text(s?.one_liner),
      stage: text(s?.stage),
      sectors: list(s?.sectors).filter((v): v is string => typeof v === "string"),
    });
  }
  return { updates, startups };
}

/** "AI, Climate and Health" */
function joinLabels(labels: string[]): string {
  if (labels.length <= 1) return labels.join("");
  return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}

/** Why a startup is in an investor's digest. */
function matchReason(startup: DigestStartup): string | null {
  if (startup.sectors.length) return `Matches your focus on ${joinLabels(startup.sectors.map(sectorLabel))}.`;
  const stage = stageLabel(startup.stage);
  return stage ? `Matches your stage focus: ${stage}.` : null;
}

async function DigestPreview() {
  await requireViewer(PATH);
  const supabase = await createClient();
  const configured = emailEnabled();
  const [preview, prefs, ready] = await Promise.all([
    supabase.rpc("my_digest_preview"),
    supabase.from("notification_preferences").select("digest_email").maybeSingle(),
    // Only ask the database when the deployment has email switched on.
    configured ? supabase.rpc("email_sending_ready") : Promise.resolve(null),
  ]);
  if (preview.error) {
    console.error("Loading digest preview failed:", preview.error.code, preview.error.message);
    return (
      <p role="alert" className="text-base leading-6 text-ink">
        Couldn&apos;t load the preview. Refresh the page to try again.
      </p>
    );
  }
  if (prefs.error) console.error("Loading notification preferences failed:", prefs.error.code, prefs.error.message);

  const { updates, startups } = parseDigest(preview.data);
  if (ready?.error) console.error("Checking email readiness failed:", ready.error.code, ready.error.message);
  // Email is on only when the deployment is configured and the database can queue it.
  const emailOn = configured && ready?.data === true;
  const digestOn = prefs.data?.digest_email === true;

  const status = !emailOn
    ? "Email is off, so nothing is sent. This is what the digest would list if it were on."
    : digestOn
      ? "The digest goes out once a week and covers the last 7 days."
      : "You haven't turned on the weekly digest, so nothing is sent. Turn it on under Notifications in Settings.";

  return (
    <div>
      <p className={cn(META, "mb-8")}>{status}</p>

      {updates.length === 0 && startups.length === 0 ? (
        <EmptyState message="Nothing new this week, so no digest would be sent." />
      ) : (
        <div className="flex flex-col gap-10">
          {updates.length > 0 && (
            <section aria-labelledby="digest-updates">
              <h2 id="digest-updates" className={H3}>
                Updates from startups you follow
              </h2>
              <ul className="mt-3 divide-y divide-rule border-y border-rule">
                {updates.map((u) => (
                  <li key={u.updateId} className="py-3">
                    <p className={META}>
                      {u.startupName} · <time dateTime={u.createdAt}>{formatAbsoluteDate(u.createdAt)}</time>
                    </p>
                    <p className="mt-1 text-[15px] font-semibold leading-[22px]">
                      <Link href={`/startups/${u.slug}#update-${u.updateId}`} className={LINK}>
                        {u.title}
                      </Link>
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {startups.length > 0 && (
            <section aria-labelledby="digest-startups">
              <h2 id="digest-startups" className={H3}>
                New startups that match your focus
              </h2>
              <ul className="mt-3 divide-y divide-rule border-y border-rule">
                {startups.map((s) => {
                  const reason = matchReason(s);
                  return (
                    <li key={s.slug} className="py-3">
                      <p className="text-[15px] font-semibold leading-[22px]">
                        <Link href={`/startups/${s.slug}`} className={LINK}>
                          {s.name}
                        </Link>
                      </p>
                      {s.oneLiner && <p className="mt-0.5 text-sm leading-5 text-ink-2">{s.oneLiner}</p>}
                      {reason && <p className={cn(META, "mt-1")}>{reason}</p>}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
