import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { InvestorAsideSkeleton } from "@/components/dashboard/investor/skeletons";
import { OPPORTUNITIES_PATH, studentTabs } from "@/components/dashboard/investor/states";
import { StudentAside } from "@/components/dashboard/student/student-home";
import { DashboardWorkspace } from "@/components/dashboard/workspace";
import { MyEventApplications } from "@/components/events/my-event-applications";
import { MastheadPage } from "@/components/masthead-page";
import { MyApplications } from "@/components/opportunities/my-applications";
import { SwitchToStudent } from "@/components/opportunities/switch-to-student";
import { H3 } from "@/components/paper/tokens";
import { MyIntrosSection } from "@/components/recommendations/my-intros-section";
import { OpportunitiesSkeleton } from "@/components/recommendations/skeletons";
import { StudentRecommendations } from "@/components/recommendations/student-recommendations";
import { getViewer, hasProfileForRole, requireViewer } from "@/lib/auth";
import { roleLabel } from "@/lib/profiles";

export const metadata: Metadata = {
  title: "Opportunities",
  description: "Open roles and startups picked for you, your applications and your interest.",
};

// Student Opportunities tab: recommended roles and startups (from the
// student's own profile), their role applications, and their M4 interest
// requests when there are any. An account that holds the student role but is
// in another mode gets a switch; accounts without it go back to /dashboard.
export default function OpportunitiesPage() {
  return (
    <MastheadPage title="Dashboard" context={<DashboardContext />}>
      <DashboardWorkspace
        tabs={studentTabs("opportunities")}
        tabsLabel="Dashboard sections"
        main={
          <Suspense fallback={<OpportunitiesSkeleton />}>
            <Opportunities />
          </Suspense>
        }
        aside={
          <Suspense fallback={<InvestorAsideSkeleton />}>
            <OpportunitiesAside />
          </Suspense>
        }
      />
    </MastheadPage>
  );
}

async function Opportunities() {
  const viewer = await requireViewer(OPPORTUNITIES_PATH);
  if (!viewer.roles.includes("student")) redirect("/dashboard");
  if (viewer.role !== "student") {
    // A multi-role account in another mode (often from a notification or a
    // bookmark): offer the switch instead of bouncing to /dashboard.
    return (
      <section aria-labelledby="opportunities-mode-title" className="max-w-[560px]">
        <h2 id="opportunities-mode-title" className={H3}>
          Switch to student mode
        </h2>
        <p className="mb-5 mt-1 text-sm leading-5 text-ink-2">
          {viewer.role ? `Currently in ${roleLabel(viewer.role)} mode; switch` : "Switch"} to student to view applications
          and recommendations.
        </p>
        <SwitchToStudent />
      </section>
    );
  }
  if (!(await hasProfileForRole(viewer.id, "student"))) redirect("/onboarding");
  return (
    <div className="space-y-14">
      <Suspense fallback={<OpportunitiesSkeleton />}>
        <StudentRecommendations viewer={viewer} />
      </Suspense>
      <Suspense fallback={null}>
        <MyApplications viewerId={viewer.id} />
      </Suspense>
      <Suspense fallback={null}>
        <MyEventApplications viewerId={viewer.id} />
      </Suspense>
      <Suspense fallback={null}>
        <MyIntrosSection viewerId={viewer.id} title="Your interest" retryHref={OPPORTUNITIES_PATH} />
      </Suspense>
    </div>
  );
}

async function OpportunitiesAside() {
  const viewer = await getViewer();
  // Nothing beside the mode switch when the account is in another mode.
  if (!viewer || viewer.role !== "student") return null;
  return <StudentAside viewer={viewer} />;
}
