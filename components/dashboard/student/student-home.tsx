import { Suspense } from "react";
import { listFollowedFolders } from "@/components/dashboard/investor/following-data";
import { FollowingSkeleton, InvestorAsideSkeleton } from "@/components/dashboard/investor/skeletons";
import { investorTabs } from "@/components/dashboard/investor/states";
import { FollowingView } from "@/components/dashboard/investor/views";
import { DashboardProfileCard, DashboardWorkspace } from "@/components/dashboard/workspace";
import { Meter } from "@/components/paper/meter";
import { getOwnStudentProfile, type Viewer } from "@/lib/auth";
import { studentAffiliationLabel, studentCompleteness } from "@/lib/profiles";

// The student's dashboard (DESIGN.md): shares the exact 12-column
// DashboardWorkspace with Founders and Investors.
// - Main 8-col: Following and Feed tabs (reusing shared follow/feed loaders;
//   leaves clean structural room for Jobs and Events later without placeholders).
// - Aside 4-col: ProfileCard with monogram, Stanford affiliation/major summary,
//   Doto % completeness Meter linking straight to missing profile/resume items,
//   and Edit profile / Browse startups / Settings links.

export async function StudentAside({ viewer }: { viewer: Viewer }) {
  const [profile, follows] = await Promise.all([
    getOwnStudentProfile(viewer.id),
    listFollowedFolders(viewer.id),
  ]);

  const completeness = studentCompleteness(profile);
  const affiliation = studentAffiliationLabel(profile?.stanford_affiliation);
  const major = profile?.major?.trim() || null;
  const followCount = follows.ok ? follows.data.length : null;
  const isVisibleToFounders = profile?.visibility === "verified_founders";
  const multiRole = viewer.roles.length > 1;
  const meterItems = multiRole
    ? completeness.items.map((item) => ({
        ...item,
        href: item.href.replace("/dashboard/profile#", "/dashboard/profile?role=student#"),
      }))
    : completeness.items;

  const meta = [
    affiliation ? { label: "Affiliation", value: affiliation } : null,
    major ? { label: "Major", value: major } : null,
    { label: "Visibility", value: isVisibleToFounders ? "Visible to verified founders" : "Private" },
    followCount !== null
      ? { label: "Following", value: followCount === 1 ? "1 startup" : `${followCount} startups` }
      : null,
    { label: "Resume", value: profile?.resume_path ? "Uploaded" : "Not uploaded" },
  ].filter((row): row is { label: string; value: string } => row !== null);

  return (
    <DashboardProfileCard
      viewer={viewer}
      meta={meta}
      meter={
        <Meter
          value={completeness.percent}
          compact
          summary={
            completeness.completed === completeness.total
              ? "Profile complete"
              : `${completeness.completed} of ${completeness.total} complete`
          }
          items={meterItems}
          hideCompleted={completeness.completed < completeness.total}
        />
      }
      links={[
        { href: multiRole ? "/dashboard/profile?role=student" : "/dashboard/profile", label: "Edit profile" },
        { href: "/startups", label: "Browse startups" },
        { href: "/dashboard/account", label: "Settings" },
      ]}
    />
  );
}

export function StudentHome({ viewer }: { viewer: Viewer }) {
  return (
    <DashboardWorkspace
      tabs={investorTabs("following")}
      tabsLabel="Student dashboard"
      main={
        <Suspense fallback={<FollowingSkeleton />}>
          <FollowingView viewerId={viewer.id} retryHref="/dashboard" />
        </Suspense>
      }
      aside={
        <Suspense fallback={<InvestorAsideSkeleton />}>
          <StudentAside viewer={viewer} />
        </Suspense>
      }
    />
  );
}
