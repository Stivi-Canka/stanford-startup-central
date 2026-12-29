import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { InvestorAside } from "@/components/dashboard/investor/investor-home";
import { InvestorAsideSkeleton } from "@/components/dashboard/investor/skeletons";
import { DISCOVER_PATH, investorTabs } from "@/components/dashboard/investor/states";
import { DashboardWorkspace } from "@/components/dashboard/workspace";
import { MyEventApplications } from "@/components/events/my-event-applications";
import { MastheadPage } from "@/components/masthead-page";
import { InvestorRecommendations } from "@/components/recommendations/investor-recommendations";
import { MyIntrosSection } from "@/components/recommendations/my-intros-section";
import { DiscoverSkeleton } from "@/components/recommendations/skeletons";
import { getViewer, requireViewer } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Discover",
  description: "Startups in your industry and stage focus, and your intro requests.",
};

// Investor Discover tab: recommended startups (from the investor's own focus)
// and their M4 intro requests when there are any. Other account types go back
// to /dashboard.
export default function DiscoverPage() {
  return (
    <MastheadPage title="Dashboard" context={<DashboardContext />}>
      <DashboardWorkspace
        tabs={investorTabs("discover")}
        tabsLabel="Dashboard sections"
        main={
          <Suspense fallback={<DiscoverSkeleton />}>
            <Discover />
          </Suspense>
        }
        aside={
          <Suspense fallback={<InvestorAsideSkeleton />}>
            <DiscoverAside />
          </Suspense>
        }
      />
    </MastheadPage>
  );
}

async function Discover() {
  const viewer = await requireViewer(DISCOVER_PATH);
  if (viewer.role !== "investor") redirect("/dashboard");
  return (
    // The sections load side by side and appear together (the page's one
    // <Suspense>), so none pushes another down after it's on screen.
    <div className="flex flex-col gap-8 sm:gap-10 lg:gap-12">
      <InvestorRecommendations viewer={viewer} />
      <MyIntrosSection viewerId={viewer.id} title="Your intro requests" />
      <MyEventApplications viewerId={viewer.id} />
    </div>
  );
}

async function DiscoverAside() {
  const viewer = await getViewer();
  if (!viewer || viewer.role !== "investor") return null;
  return <InvestorAside viewer={viewer} />;
}
