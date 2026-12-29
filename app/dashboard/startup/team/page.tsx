import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { FounderTeamHome } from "@/components/dashboard/founder/founder-home";
import { FOUNDER_TEAM_PATH } from "@/components/dashboard/founder/states";
import { FounderSkeleton } from "@/components/dashboard/skeleton";
import { MastheadPage } from "@/components/masthead-page";
import { hasProfileForRole, requireViewer } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Team",
  description: "Invite teammates to help run your startup.",
};

// The founder dashboard's Team tab: members and one-time invite links.
export default function FounderTeamPage() {
  return (
    <MastheadPage title="Dashboard" context={<DashboardContext />}>
      <Suspense fallback={<FounderSkeleton tab="team" />}>
        <FounderTeam />
      </Suspense>
    </MastheadPage>
  );
}

async function FounderTeam() {
  const viewer = await requireViewer(FOUNDER_TEAM_PATH);
  if (viewer.role !== "founder") redirect("/dashboard");
  if (!(await hasProfileForRole(viewer.id, "founder"))) redirect("/onboarding");
  return <FounderTeamHome viewer={viewer} />;
}
