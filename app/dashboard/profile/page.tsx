import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { FounderProfileForm } from "@/components/dashboard/profile/founder-profile-form";
import { InvestorProfileForm } from "@/components/dashboard/profile/investor-profile-form";
import { StudentProfileForm } from "@/components/dashboard/profile/student-profile-form";
import { DashboardSkeleton } from "@/components/dashboard/skeleton";
import { DashboardProfileCard, DashboardWorkspace } from "@/components/dashboard/workspace";
import { MastheadPage } from "@/components/masthead-page";
import { PaperTag } from "@/components/paper/marks";
import { Meter } from "@/components/paper/meter";
import { getOwnProfiles, requireViewer } from "@/lib/auth";
import {
  founderAffiliationLabel,
  founderRoleLabel,
  investorTypeLabel,
  studentAffiliationLabel,
  studentCompleteness,
} from "@/lib/profiles";

export const metadata: Metadata = {
  title: "Profile",
  description: "Edit your profile details and preferences.",
};

// /dashboard/profile: edit the profile for the signed-in user's active role
// (Student, Founder personal profile, or Investor) inside MastheadPage + 12-col
// DashboardWorkspace. Accounts not yet onboarded for their role go to /onboarding.
export default function ProfilePage() {
  return (
    <MastheadPage title="Profile" context={<DashboardContext />}>
      <Suspense fallback={<DashboardSkeleton profile />}>
        <ProfileForViewer />
      </Suspense>
    </MastheadPage>
  );
}

async function ProfileForViewer() {
  const viewer = await requireViewer("/dashboard/profile");
  if (!viewer.role) redirect("/dashboard");

  const profiles = await getOwnProfiles(viewer.id);

  if (viewer.role === "student") {
    const profile = profiles.student;
    if (!profile) redirect("/onboarding");
    const completeness = studentCompleteness(profile);
    const affiliation = studentAffiliationLabel(profile.stanford_affiliation);
    const major = profile.major?.trim() || null;

    return (
      <DashboardWorkspace
        main={<StudentProfileForm initialDisplayName={viewer.displayName} profile={profile} />}
        aside={
          <DashboardProfileCard
            viewer={viewer}
            badge={<PaperTag tone="muted">Private</PaperTag>}
            meta={[
              ...(affiliation ? [{ label: "Affiliation", value: affiliation }] : []),
              ...(major ? [{ label: "Major", value: major }] : []),
              { label: "Resume", value: profile.resume_path ? "Uploaded" : "Not uploaded" },
            ]}
            meter={
              <Meter
                value={completeness.percent}
                compact
                summary={
                  completeness.completed === completeness.total
                    ? "Profile complete"
                    : `${completeness.completed} of ${completeness.total} complete`
                }
                items={completeness.items}
              />
            }
            links={[
              { href: "/dashboard", label: "Dashboard" },
              { href: "/dashboard/account", label: "Settings" },
            ]}
          />
        }
      />
    );
  }

  if (viewer.role === "founder") {
    const profile = profiles.founder;
    if (!profile) redirect("/onboarding");
    const affiliation = founderAffiliationLabel(profile.stanford_affiliation);
    const role = founderRoleLabel(profile.founder_role);

    return (
      <DashboardWorkspace
        main={<FounderProfileForm initialDisplayName={viewer.displayName} profile={profile} />}
        aside={
          <DashboardProfileCard
            viewer={viewer}
            badge={<PaperTag tone="muted">Private</PaperTag>}
            meta={[
              ...(role ? [{ label: "Role", value: role }] : []),
              ...(affiliation ? [{ label: "Affiliation", value: affiliation }] : []),
            ]}
            links={[
              { href: "/dashboard", label: "Manage startup" },
              { href: "/dashboard/account", label: "Settings" },
            ]}
          />
        }
      />
    );
  }

  const profile = profiles.investor;
  if (!profile) redirect("/onboarding");
  const investorType = investorTypeLabel(profile.investor_type);
  const firm = profile.firm_name?.trim() || null;

  return (
    <DashboardWorkspace
      main={<InvestorProfileForm initialDisplayName={viewer.displayName} profile={profile} />}
      aside={
        <DashboardProfileCard
          viewer={viewer}
          badge={<PaperTag tone="muted">Private</PaperTag>}
          meta={[
            ...(investorType ? [{ label: "Type", value: investorType }] : []),
            ...(firm ? [{ label: "Firm", value: firm }] : []),
          ]}
          links={[
            { href: "/dashboard", label: "Dashboard" },
            { href: "/dashboard/account", label: "Settings" },
          ]}
        />
      }
    />
  );
}
