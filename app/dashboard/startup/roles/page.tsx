import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { FounderRolesHome } from "@/components/dashboard/founder/roles-home";
import { FOUNDER_ROLES_PATH } from "@/components/dashboard/founder/states";
import { FounderSkeleton } from "@/components/dashboard/skeleton";
import { MastheadPage } from "@/components/masthead-page";
import { hasProfileForRole, requireViewer } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Roles",
  description: "Post the roles your startup is hiring for and find a cofounder.",
};

// The founder dashboard's Roles tab: the team's roles and cofounder matches.
export default function FounderRolesPage() {
  return (
    <MastheadPage title="Dashboard" context={<DashboardContext />}>
      <Suspense fallback={<FounderSkeleton tab="roles" />}>
        <FounderRoles />
      </Suspense>
    </MastheadPage>
  );
}

async function FounderRoles() {
  const viewer = await requireViewer(FOUNDER_ROLES_PATH);
  if (viewer.role !== "founder") redirect("/dashboard");
  if (!(await hasProfileForRole(viewer.id, "founder"))) redirect("/onboarding");
  return <FounderRolesHome viewer={viewer} />;
}
