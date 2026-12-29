import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LockedFounderTab } from "@/components/access/locked";
import { DashboardContext } from "@/components/dashboard/context";
import { FounderHome } from "@/components/dashboard/founder/founder-home";
import { InvestorHome } from "@/components/dashboard/investor/investor-home";
import { MemberHome } from "@/components/dashboard/member/member-home";
import { DashboardSkeleton, FounderSkeleton } from "@/components/dashboard/skeleton";
import { StudentHome } from "@/components/dashboard/student/student-home";
import { MastheadPage } from "@/components/masthead-page";
import { hasProfileForRole, requireViewer, teamBlock } from "@/lib/auth";

// /dashboard routes by account type inside MastheadPage:
// - Accounts holding no role get MemberHome: what they follow, and what a
//   chosen role is waiting on.
// - Accounts whose active role has no profile row yet go through /onboarding,
//   except someone invited to a team, who can fill it in later.
// - Founders who may not change startup data yet see the missing step.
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
  if (!viewer.role) return <MemberHome viewer={viewer} />;

  // An invited editor and an approved investor start without one.
  if (viewer.role === "student" || (viewer.role === "founder" && !viewer.team)) {
    const onboarded = await hasProfileForRole(viewer.id, viewer.role);
    if (!onboarded) redirect(`/onboarding?role=${viewer.role}`);
  }

  if (viewer.role === "student") return <StudentHome viewer={viewer} />;
  if (viewer.role === "founder") {
    const block = teamBlock(viewer);
    if (block) return <LockedFounderTab viewer={viewer} block={block} tab="startup" next="/dashboard" />;
    // The role is known now, so the rest of the wait shows the founder's own shape.
    return (
      <Suspense fallback={<FounderSkeleton tab="startup" />}>
        <FounderHome viewer={viewer} />
      </Suspense>
    );
  }
  return <InvestorHome viewer={viewer} />;
}
