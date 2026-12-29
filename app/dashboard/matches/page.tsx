import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { FOUNDER_ROLES_PATH } from "@/components/dashboard/founder/states";
import { InvestorAsideSkeleton } from "@/components/dashboard/investor/skeletons";
import { MATCHES_PATH, studentTabs } from "@/components/dashboard/investor/states";
import { StudentAside } from "@/components/dashboard/student/student-home";
import { DashboardWorkspace } from "@/components/dashboard/workspace";
import { MastheadPage } from "@/components/masthead-page";
import { CofounderBoard } from "@/components/matching/cofounder-board";
import { SwitchToStudent } from "@/components/matching/switch-to-student";
import { MatchesSkeleton } from "@/components/recommendations/skeletons";
import { getViewer, hasProfileForRole, requireViewer } from "@/lib/auth";
import { roleLabel } from "@/lib/profiles";

export const metadata: Metadata = {
  title: "Matches",
  description: "Cofounder matching between Stanford-verified students and founders.",
};

// Student Matches tab: cofounder matching. An account holding the student role
// in another mode is offered a switch to student mode; founders without it
// find theirs on the Roles tab (#cofounders); anyone else goes to /dashboard.
export default function MatchesPage() {
  return (
    <MastheadPage title="Dashboard" context={<DashboardContext />}>
      <DashboardWorkspace
        tabs={studentTabs("matches")}
        tabsLabel="Dashboard sections"
        main={
          <Suspense fallback={<MatchesSkeleton />}>
            <Matches />
          </Suspense>
        }
        aside={
          <Suspense fallback={<InvestorAsideSkeleton />}>
            <MatchesAside />
          </Suspense>
        }
      />
    </MastheadPage>
  );
}

async function Matches() {
  const viewer = await requireViewer(MATCHES_PATH);
  if (viewer.role !== "student") {
    if (viewer.roles.includes("student")) {
      return <SwitchToStudent modeLabel={viewer.role ? roleLabel(viewer.role) : null} />;
    }
    if (viewer.role === "founder") redirect(`${FOUNDER_ROLES_PATH}#cofounders`);
    redirect("/dashboard");
  }
  if (!(await hasProfileForRole(viewer.id, "student"))) redirect("/onboarding?role=student");
  return <CofounderBoard viewer={viewer} side="student" headingLevel={2} retryHref={MATCHES_PATH} />;
}

async function MatchesAside() {
  const viewer = await getViewer();
  if (!viewer || viewer.role !== "student") return null;
  return <StudentAside viewer={viewer} />;
}
