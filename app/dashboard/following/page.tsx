import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppPageHeader } from "@/components/app/ui";
import { FollowingList, type FollowingRowData } from "@/components/dashboard/investor/following-list";
import { FollowingSkeleton } from "@/components/dashboard/investor/skeletons";
import { LoadError } from "@/components/dashboard/investor/states";
import { requireViewer } from "@/lib/auth";
import { listFollowedStartups, listLatestUpdates } from "@/lib/follows-server";
import { formatDate, stageLabel } from "@/lib/startups";

export const metadata: Metadata = {
  title: "Following",
  description: "The startups you follow, newest first, with each one's latest update.",
};

const PATH = "/dashboard/following";

// The startups an investor follows, newest follow first, each with its latest
// update and Unfollow. Investor accounts only; others go to /dashboard. Two
// queries: the follows with their startups, then the latest updates.
export default function FollowingPage() {
  return (
    <div className="flex flex-col gap-10">
      <AppPageHeader
        trail={[{ label: "dashboard", href: "/dashboard" }, { label: "following" }]}
        title="Following"
        description="The startups you follow, newest first. Only you can see this list."
      />
      <Suspense fallback={<FollowingSkeleton />}>
        <Following />
      </Suspense>
    </div>
  );
}

async function Following() {
  const viewer = await requireViewer(PATH);
  if (viewer.role !== "investor") redirect("/dashboard");

  const follows = await listFollowedStartups(viewer.id);
  if (!follows.ok) {
    return (
      <LoadError
        title="Startups"
        message="The startups you follow couldn't be loaded. Try again in a moment."
        retryHref={PATH}
      />
    );
  }

  const latest = await listLatestUpdates(follows.data.map((f) => f.startup.id));
  const rows: FollowingRowData[] = follows.data.map(({ startup }) => {
    const update = latest.ok ? latest.data.get(startup.id) : undefined;
    return {
      id: startup.id,
      slug: startup.slug,
      name: startup.name,
      oneLiner: startup.one_liner,
      stage: stageLabel(startup.stage),
      logoPath: startup.logo_path,
      latest: !latest.ok
        ? undefined
        : update
          ? { title: update.title, createdAt: update.createdAt, dateLabel: formatDate(update.createdAt) }
          : null,
    };
  });

  return <FollowingList rows={rows} latestFailed={!latest.ok} />;
}
