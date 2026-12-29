import type { Metadata } from "next";
import { Suspense } from "react";
import { FounderTabGate } from "@/components/access/locked";
import { DashboardContext } from "@/components/dashboard/context";
import { FounderUpdatesHome } from "@/components/dashboard/founder/founder-home";
import { FOUNDER_UPDATES_PATH } from "@/components/dashboard/founder/states";
import { FounderSkeleton } from "@/components/dashboard/skeleton";
import { MastheadPage } from "@/components/masthead-page";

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
        <FounderTabGate tab="updates" path={FOUNDER_UPDATES_PATH}>
          {(viewer) => <FounderUpdatesHome viewer={viewer} />}
        </FounderTabGate>
      </Suspense>
    </MastheadPage>
  );
}
