import type { Metadata } from "next";
import { Suspense } from "react";
import { FounderTabGate } from "@/components/access/locked";
import { DashboardContext } from "@/components/dashboard/context";
import { FounderRolesHome } from "@/components/dashboard/founder/roles-home";
import { FOUNDER_ROLES_PATH } from "@/components/dashboard/founder/states";
import { FounderSkeleton } from "@/components/dashboard/skeleton";
import { MastheadPage } from "@/components/masthead-page";

export const metadata: Metadata = {
  title: "Roles",
  description: "Post the roles your startup is hiring for and find a cofounder.",
};

// The founder dashboard's Roles tab: the team's roles and cofounder matches.
export default function FounderRolesPage() {
  return (
    <MastheadPage title="Dashboard" context={<DashboardContext />}>
      <Suspense fallback={<FounderSkeleton tab="roles" />}>
        <FounderTabGate tab="roles" path={FOUNDER_ROLES_PATH}>
          {(viewer) => <FounderRolesHome viewer={viewer} />}
        </FounderTabGate>
      </Suspense>
    </MastheadPage>
  );
}
