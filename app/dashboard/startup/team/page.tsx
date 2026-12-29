import type { Metadata } from "next";
import { Suspense } from "react";
import { FounderTabGate } from "@/components/access/locked";
import { DashboardContext } from "@/components/dashboard/context";
import { FounderTeamHome } from "@/components/dashboard/founder/founder-home";
import { FOUNDER_TEAM_PATH } from "@/components/dashboard/founder/states";
import { FounderSkeleton } from "@/components/dashboard/skeleton";
import { MastheadPage } from "@/components/masthead-page";

export const metadata: Metadata = {
  title: "Team",
  description: "Invite teammates to help run your startup.",
};

// The founder dashboard's Team tab: members and one-time invite links.
export default function FounderTeamPage() {
  return (
    <MastheadPage title="Dashboard" context={<DashboardContext />}>
      <Suspense fallback={<FounderSkeleton tab="team" />}>
        <FounderTabGate tab="team" path={FOUNDER_TEAM_PATH}>
          {(viewer) => <FounderTeamHome viewer={viewer} />}
        </FounderTabGate>
      </Suspense>
    </MastheadPage>
  );
}
