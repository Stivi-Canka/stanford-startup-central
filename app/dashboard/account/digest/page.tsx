import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MastheadPage } from "@/components/masthead-page";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { LoadFailed } from "@/components/paper/load-failed";
import { Skeleton, SkeletonRow } from "@/components/paper/skeleton";
import { H3, LINK, META, SMALL, TOUCH_LINK } from "@/components/paper/tokens";
import { requireViewer } from "@/lib/auth";
import { emailEnabled } from "@/lib/email/config";
import { parseDigest } from "@/lib/email/templates";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Weekly digest preview",
  description: "Preview of this week's digest email.",
};

const PATH = "/dashboard/account/digest";

// A preview of the signed-in person's weekly digest (my_digest_preview): the
// same list the email would carry this week, built by the same database
// function. Works whether email is on or off.
export default function DigestPreviewPage() {
  return (
    <MastheadPage title="Settings" context="Weekly digest preview">
      <div className="mx-auto w-full max-w-2xl">
        <p className={cn(SMALL, "mb-6")}>
          <Link href="/dashboard/account#notifications" className={cn(LINK, TOUCH_LINK)}>
            Back to Settings
          </Link>
        </p>
        <Suspense fallback={<DigestSkeleton />}>
          <DigestPreview />
        </Suspense>
      </div>
    </MastheadPage>
  );
}

/** The note about delivery, then the week's updates. */
function DigestSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading your digest…</span>
      <div aria-hidden="true">
        <Skeleton className="my-1 h-3 w-64" />
        <div className="mt-6 border-t border-rule">
          <SkeletonRow variant="record" />
          <SkeletonRow variant="record" />
          <SkeletonRow variant="record" />
        </div>
      </div>
    </div>
  );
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
      <LoadFailed>Couldn&apos;t load your digest.</LoadFailed>
    );
  }
  if (prefs.error) console.error("Loading notification preferences failed:", prefs.error.code, prefs.error.message);

  const { updates, startups } = parseDigest(preview.data, "");
  if (ready?.error) console.error("Checking email readiness failed:", ready.error.code, ready.error.message);
  // Email is on only when the deployment is configured and the database can queue it.
  const emailOn = configured && ready?.data === true;
  const digestOn = prefs.data?.digest_email === true;

  // Without the preferences there's no saying whether it's sent.
  const status = !emailOn
    ? "Email delivery is off; previewing this week's digest."
    : prefs.error
      ? null
      : digestOn
        ? "Sent weekly when followed startups post updates or new matches appear."
        : "Weekly digest is off; enable it under Notifications in Settings.";

  return (
    <div>
      {status && <p className={cn(SMALL, "mb-8 text-ink-2")}>{status}</p>}

      {updates.length === 0 && startups.length === 0 ? (
        <EmptyState
          title="Nothing this week"
          message="Follow more startups to fill your digest."
          action={
            <Link href="/startups" className={buttonClass()}>
              Browse startups
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-10">
          {updates.length > 0 && (
            <section aria-labelledby="digest-updates">
              <h2 id="digest-updates" className={H3}>
                Followed startup updates
              </h2>
              <ul className="mt-3 divide-y divide-rule border-y border-rule">
                {updates.map((u) => (
                  <li key={`${u.href}-${u.title}`} className="py-3">
                    <p className={cn(META, "[overflow-wrap:anywhere]")}>
                      {u.startupName}
                      {u.day ? ` · ${u.day}` : ""}
                    </p>
                    <p className={cn(SMALL, "mt-1 font-semibold [overflow-wrap:anywhere]")}>
                      <Link href={u.href} className={LINK}>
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
                Matching startups
              </h2>
              <ul className="mt-3 divide-y divide-rule border-y border-rule">
                {startups.map((s) => (
                  <li key={s.href} className="py-3">
                    <p className={cn(SMALL, "font-semibold [overflow-wrap:anywhere]")}>
                      <Link href={s.href} className={LINK}>
                        {s.name}
                      </Link>
                    </p>
                    {s.oneLiner && <p className={cn(SMALL, "mt-0.5 text-ink-2 [overflow-wrap:anywhere]")}>{s.oneLiner}</p>}
                    {s.reason && <p className={cn(META, "mt-1 text-gold-ink")}>{s.reason}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
