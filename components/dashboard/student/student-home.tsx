import { Suspense } from "react";
import { listFollowedFolders } from "@/components/dashboard/investor/following-data";
import { FollowingSkeleton, InvestorAsideSkeleton } from "@/components/dashboard/investor/skeletons";
import { studentTabs } from "@/components/dashboard/investor/states";
import { FollowingView } from "@/components/dashboard/investor/views";
import { DashboardProfileCard, DashboardWorkspace } from "@/components/dashboard/workspace";
import { Meter } from "@/components/paper/meter";
import { getOwnStudentProfile, type Viewer } from "@/lib/auth";
import { studentCompleteness } from "@/lib/profiles";

// The student's dashboard (DESIGN.md): shares the exact 12-column
// DashboardWorkspace with Founders and Investors.
// - Main 8-col: Following, Feed, Opportunities and Matches tabs (Following and
//   Feed reuse the shared follow/feed loaders).
// - Aside 4-col: ProfileCard with monogram, major and follow count, the
//   completeness Meter linking straight to missing profile/resume items,
//   and Edit profile / Browse startups / Settings links.

export async function StudentAside({ viewer }: { viewer: Viewer }) {
  const [profile, follows] = await Promise.all([
    getOwnStudentProfile(viewer.id),
    listFollowedFolders(viewer.id),
  ]);

  const completeness = studentCompleteness(profile);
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

  // Only what the card adds: the affiliation is in the masthead line, and a
  // private profile or a missing resume is already a checklist item below.
  const meta = [
    major ? { label: "Major", value: major } : null,
    followCount !== null
      ? { label: "Following", value: followCount === 1 ? "1 startup" : `${followCount} startups` }
      : null,
    isVisibleToFounders ? { label: "Visibility", value: "Visible to verified founders" } : null,
    profile?.resume_path ? { label: "Resume", value: "Uploaded" } : null,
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
              ? undefined
              : `${completeness.completed} of ${completeness.total}`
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
      tabs={studentTabs("following")}
      tabsLabel="Dashboard sections"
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
