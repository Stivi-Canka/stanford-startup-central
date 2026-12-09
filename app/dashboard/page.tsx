import { Suspense } from "react";
import { FounderHome } from "@/components/dashboard/founder/founder-home";
import { InvestorHome } from "@/components/dashboard/investor/investor-home";
import { RolePicker } from "@/components/dashboard/role-picker";
import { DashboardSkeleton } from "@/components/dashboard/skeleton";
import { requireViewer } from "@/lib/auth";

// /dashboard routes by account type: founders get their own dossier to edit
// in place (or the same sheet empty, to create it), investors their follows
// and feed, and accounts without a type (older ones) pick one first.
export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardForViewer />
    </Suspense>
  );
}

async function DashboardForViewer() {
  const viewer = await requireViewer("/dashboard");
  if (viewer.role === "founder") return <FounderHome viewer={viewer} />;
  if (viewer.role === "investor") return <InvestorHome viewer={viewer} />;
  return <RolePicker viewer={viewer} />;
}
