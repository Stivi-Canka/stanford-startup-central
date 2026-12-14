import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { InvestorAside } from "@/components/dashboard/investor/investor-home";
import { FollowingSkeleton, InvestorAsideSkeleton } from "@/components/dashboard/investor/skeletons";
import { EmptyState, INTROS_PATH, investorTabs, LoadError } from "@/components/dashboard/investor/states";
import { StudentAside } from "@/components/dashboard/student/student-home";
import { DashboardWorkspace } from "@/components/dashboard/workspace";
import { MyIntros } from "@/components/intro/my-intros";
import { loadMyIntros } from "@/components/intro/my-intros-data";
import { MastheadPage } from "@/components/masthead-page";
import { getViewer, hasProfileForRole, requireViewer } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Intros",
  description: "Your intro requests and interest in startups.",
};

// Intros tab shared by the Student and Investor dashboards: what you sent,
// where it stands, and the team's email once they accept.
export default function IntrosPage() {
  return (
    <MastheadPage title="Dashboard" context={<DashboardContext />}>
      <DashboardWorkspace
        tabs={investorTabs("intros")}
        tabsLabel="Dashboard sections"
        main={
          <Suspense fallback={<FollowingSkeleton />}>
            <Intros />
          </Suspense>
        }
        aside={
          <Suspense fallback={<InvestorAsideSkeleton />}>
            <IntrosAside />
          </Suspense>
        }
      />
    </MastheadPage>
  );
}

async function Intros() {
  const viewer = await requireViewer(INTROS_PATH);
  if (viewer.role !== "student" && viewer.role !== "investor") redirect("/dashboard");
  if (!(await hasProfileForRole(viewer.id, viewer.role))) redirect("/onboarding");
  const result = await loadMyIntros(viewer.id);
  if (result.status === "error") return <LoadError message="Couldn't load your intros." retryHref={INTROS_PATH} />;
  if (result.intros.length === 0) {
    return (
      <EmptyState
        title="Nothing sent yet"
        message={
          viewer.role === "investor"
            ? "Open a startup's profile and choose Request an intro. You'll see the answer here."
            : "Open a startup's profile and choose I'm interested. You'll see the answer here."
        }
        action={{ href: "/startups", label: "Browse startups" }}
      />
    );
  }
  return <MyIntros intros={result.intros} />;
}

async function IntrosAside() {
  const viewer = await getViewer();
  if (!viewer) return null;
  if (viewer.role === "student") return <StudentAside viewer={viewer} />;
  if (viewer.role === "investor") return <InvestorAside viewer={viewer} />;
  return null;
}
