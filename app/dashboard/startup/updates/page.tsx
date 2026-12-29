import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { FounderUpdatesHome } from "@/components/dashboard/founder/founder-home";
import { FOUNDER_UPDATES_PATH } from "@/components/dashboard/founder/states";
import { FounderSkeleton } from "@/components/dashboard/skeleton";
import { MastheadPage } from "@/components/masthead-page";
import { hasProfileForRole, requireViewer } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Updates",
  description: "Post and edit progress updates for your startup.",
};

// The founder dashboard's Updates tab: composer + newest-first list of updates,
// sharing the 12-column dashboard workspace and MastheadPage shell.
export default function FounderUpdatesPage() {
  return (
    <MastheadPage title="Dashboard" context={<DashboardContext />}>
      <Suspense fallback={<FounderSkeleton tab="updates" />}>
        <FounderUpdates />
      </Suspense>
    </MastheadPage>
  );
}

async function FounderUpdates() {
  const viewer = await requireViewer(FOUNDER_UPDATES_PATH);
  if (viewer.role !== "founder") redirect("/dashboard");
  const onboarded = await hasProfileForRole(viewer.id, "founder");
  if (!onboarded) redirect("/onboarding");
  return <FounderUpdatesHome viewer={viewer} />;
}
