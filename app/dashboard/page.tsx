import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { FounderHome } from "@/components/dashboard/founder/founder-home";
import { InvestorHome } from "@/components/dashboard/investor/investor-home";
import { RolePicker } from "@/components/dashboard/role-picker";
import { DashboardSkeleton } from "@/components/dashboard/skeleton";
import { MastheadPage } from "@/components/masthead-page";
import { requireViewer } from "@/lib/auth";

// /dashboard routes by account type inside MastheadPage: founders edit their
// startup dossier and updates, investors browse Following and Feed, and
// accounts without a type choose one first.
export default function DashboardPage() {
  return (
    <MastheadPage title="Dashboard" context={<DashboardContext />}>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardForViewer />
      </Suspense>
    </MastheadPage>
  );
}

async function DashboardForViewer() {
  const viewer = await requireViewer("/dashboard");
  if (viewer.role === "founder") return <FounderHome viewer={viewer} />;
  if (viewer.role === "investor") return <InvestorHome viewer={viewer} />;
  return <RolePicker viewer={viewer} />;
}
