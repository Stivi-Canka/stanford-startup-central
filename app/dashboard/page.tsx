import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { FounderHome } from "@/components/dashboard/founder/founder-home";
import { InvestorHome } from "@/components/dashboard/investor/investor-home";
import { RolePicker } from "@/components/dashboard/role-picker";
import { DashboardSkeleton, FounderSkeleton } from "@/components/dashboard/skeleton";
import { StudentHome } from "@/components/dashboard/student/student-home";
import { MastheadPage } from "@/components/masthead-page";
import { hasProfileForRole, requireViewer } from "@/lib/auth";

// /dashboard routes by account type inside MastheadPage:
// - Accounts with no role choose Student / Founder / Investor first.
// - Accounts whose active role has no profile row yet go through /onboarding
//   (covers both newly confirmed sign-ups and existing v1 accounts).
// - Otherwise renders StudentHome, FounderHome, or InvestorHome on the shared
//   12-column DashboardWorkspace.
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
  if (!viewer.role) return <RolePicker />;

  const onboarded = await hasProfileForRole(viewer.id, viewer.role);
  if (!onboarded) redirect(`/onboarding?role=${viewer.role}`);

  if (viewer.role === "student") return <StudentHome viewer={viewer} />;
  if (viewer.role === "founder") {
    // The role is known now, so the rest of the wait shows the founder's own shape.
    return (
      <Suspense fallback={<FounderSkeleton tab="startup" />}>
        <FounderHome viewer={viewer} />
      </Suspense>
    );
  }
  return <InvestorHome viewer={viewer} />;
}
