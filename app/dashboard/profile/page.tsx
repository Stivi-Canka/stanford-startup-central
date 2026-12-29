import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { FounderProfileForm } from "@/components/dashboard/profile/founder-profile-form";
import { InvestorProfileForm } from "@/components/dashboard/profile/investor-profile-form";
import { StudentProfileForm } from "@/components/dashboard/profile/student-profile-form";
import { ProfileSkeleton } from "@/components/dashboard/skeleton";
import { DashboardProfileCard, DashboardWorkspace } from "@/components/dashboard/workspace";
import { MastheadPage } from "@/components/masthead-page";
import { StatusTag } from "@/components/paper/marks";
import { Meter } from "@/components/paper/meter";
import type { Tab } from "@/components/paper/tabs";
import { getOwnProfiles, requireViewer } from "@/lib/auth";
import {
  availabilityCommitmentLabel,
  availabilityWhenLabel,
  cofounderSkillLabel,
  founderAffiliationLabel,
  founderCompleteness,
  founderRoleLabel,
  investorCheckSizeLabel,
  investorCompleteness,
  investorTypeLabel,
  normalizeRole,
  roleLabel,
  studentAffiliationLabel,
  studentCompleteness,
  type CompletenessItem,
  type Role,
} from "@/lib/profiles";

export const metadata: Metadata = {
  title: "Profile",
  description: "Edit your profile details and preferences.",
};

type Props = {
  searchParams: Promise<{ role?: string | string[] }>;
};

/** Keep completeness deep-links on the active `?role=` tab when holding multiple roles. */
function scopedCompletenessItems(
  items: readonly CompletenessItem[],
  role: Role,
  includeRoleParam: boolean,
): CompletenessItem[] {
  if (!includeRoleParam) return [...items];
  return items.map((item) => ({
    ...item,
    href: item.href.replace("/dashboard/profile#", `/dashboard/profile?role=${role}#`),
  }));
}

// /dashboard/profile: edit any held role's profile (Student, Founder personal
// profile, or Investor) inside MastheadPage + 12-col DashboardWorkspace.
// Supports optional `?role=student|founder|investor` and renders role tabs when
// the viewer holds multiple roles. Accounts not yet onboarded for the target
// role go to `/onboarding?role=<role>`.
export default function ProfilePage({ searchParams }: Props) {
  return (
    <MastheadPage title="Profile" context={<DashboardContext />}>
      <Suspense fallback={<ProfileSkeleton />}>
        <ProfileForViewer searchParams={searchParams} />
      </Suspense>
    </MastheadPage>
  );
}

async function ProfileForViewer({ searchParams }: Props) {
  const [viewer, params] = await Promise.all([requireViewer("/dashboard/profile"), searchParams]);
  // A plain member has no role profile to edit; the name is in Settings.
  if (!viewer.role) redirect("/dashboard/account");

  const rawRole = Array.isArray(params.role) ? params.role[0] : params.role;
  const requestedRole = normalizeRole(rawRole);
  const targetRole: Role =
    requestedRole && viewer.roles.includes(requestedRole) ? requestedRole : viewer.role;

  const multiRole = viewer.roles.length > 1;
  const profileTabs: Tab[] | undefined = multiRole
    ? viewer.roles.map((role) => ({
        href: `/dashboard/profile?role=${role}`,
        label: `${roleLabel(role)} profile`,
        current: role === targetRole,
      }))
    : undefined;

  const profiles = await getOwnProfiles(viewer.id);

  if (targetRole === "student") {
    const profile = profiles.student;
    if (!profile) redirect("/onboarding?role=student");

    // getOwnProfiles() went through createClient(), which awaited io(): reading the clock is fine here.
    const now = new Date();
    const completeness = studentCompleteness(profile);
    const affiliation = studentAffiliationLabel(profile.stanford_affiliation);
    const major = profile.major?.trim() || null;
    const gradYear = profile.graduation_year != null ? String(profile.graduation_year) : null;
    const availability =
      [
        availabilityWhenLabel(profile.availability_when, now),
        availabilityCommitmentLabel(profile.availability_commitment),
      ]
        .filter(Boolean)
        .join(", ") || null;
    const isVisibleToFounders = profile.visibility === "verified_founders";
    // The masthead line already says "Student · <Affiliation>" in student mode.
    const mastheadShowsAffiliation = viewer.role === "student";

    return (
      <DashboardWorkspace
        tabs={profileTabs}
        tabsLabel="Role profiles"
        framedMain
        main={<StudentProfileForm key="student" initialDisplayName={viewer.displayName} profile={profile} />}
        aside={
          <DashboardProfileCard
            viewer={viewer}
            roleOverride="student"
            badge={
              isVisibleToFounders ? (
                <StatusTag tone="ok">Visible to verified founders</StatusTag>
              ) : (
                <StatusTag tone="muted">Private</StatusTag>
              )
            }
            meta={[
              ...(affiliation && !mastheadShowsAffiliation ? [{ label: "Affiliation", value: affiliation }] : []),
              ...(major ? [{ label: "Major", value: major }] : []),
              ...(gradYear ? [{ label: "Grad year", value: gradYear }] : []),
              ...(availability ? [{ label: "Availability", value: availability }] : []),
              { label: "Resume", value: profile.resume_path ? "Uploaded" : "Not uploaded" },
            ]}
            meter={
              <Meter
                value={completeness.percent}
                compact
                summary={
                  completeness.completed === completeness.total
                    ? undefined
                    : `${completeness.completed} of ${completeness.total}`
                }
                items={scopedCompletenessItems(completeness.items, "student", multiRole)}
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

  if (targetRole === "founder") {
    const profile = profiles.founder;
    if (!profile) redirect("/onboarding?role=founder");

    const completeness = founderCompleteness(profile);
    const affiliation = founderAffiliationLabel(profile.stanford_affiliation);
    const role = founderRoleLabel(profile.founder_role);
    const cofounderNeeds = (profile.cofounder_needs ?? []).map(cofounderSkillLabel);
    const cofounderStatus = profile.looking_for_cofounder
      ? cofounderNeeds.length > 0
        ? `Looking (${cofounderNeeds.join(", ")})`
        : "Looking"
      : "Not looking";

    return (
      <DashboardWorkspace
        tabs={profileTabs}
        tabsLabel="Role profiles"
        framedMain
        main={<FounderProfileForm key="founder" initialDisplayName={viewer.displayName} profile={profile} />}
        aside={
          <DashboardProfileCard
            viewer={viewer}
            roleOverride="founder"
            badge={<StatusTag tone="muted">Private</StatusTag>}
            meta={[
              ...(role ? [{ label: "Role", value: role }] : []),
              ...(affiliation ? [{ label: "Affiliation", value: affiliation }] : []),
              { label: "Cofounder", value: cofounderStatus },
            ]}
            meter={
              <Meter
                value={completeness.percent}
                compact
                summary={
                  completeness.completed === completeness.total
                    ? undefined
                    : `${completeness.completed} of ${completeness.total}`
                }
                items={scopedCompletenessItems(completeness.items, "founder", multiRole)}
              />
            }
            links={[
              { href: "/dashboard", label: viewer.role === "founder" ? "Manage startup" : "Dashboard" },
              { href: "/dashboard/account", label: "Settings" },
            ]}
          />
        }
      />
    );
  }

  // Approval creates this row, so only an admin who never applied lacks one.
  const profile = profiles.investor;
  const completeness = investorCompleteness(profile);
  const investorType = investorTypeLabel(profile?.investor_type);
  const firm = profile?.firm_name?.trim() || null;
  const checkSize = investorCheckSizeLabel(profile?.check_size);
  // In investor mode the masthead line shows the firm, or the type when there's
  // no firm, so the card leaves out whichever it already says.
  const inInvestorMode = viewer.role === "investor";
  const showType = investorType && (!inInvestorMode || firm);
  const showFirm = firm && !inInvestorMode;

  return (
    <DashboardWorkspace
      tabs={profileTabs}
      tabsLabel="Role profiles"
      framedMain
      main={
        <InvestorProfileForm
          key="investor"
          initialDisplayName={viewer.displayName}
          profile={profile}
          reviewed={!viewer.isAdmin}
        />
      }
      aside={
        <DashboardProfileCard
          viewer={viewer}
          roleOverride="investor"
          badge={<StatusTag tone="muted">Private</StatusTag>}
          meta={[
            ...(showType ? [{ label: "Type", value: investorType }] : []),
            ...(showFirm ? [{ label: "Firm", value: firm }] : []),
            ...(checkSize ? [{ label: "Check size", value: checkSize }] : []),
            { label: "Investing", value: (profile?.currently_investing ?? true) ? "Actively investing" : "Paused" },
          ]}
          meter={
            <Meter
              value={completeness.percent}
              compact
              summary={
                completeness.completed === completeness.total
                  ? undefined
                  : `${completeness.completed} of ${completeness.total}`
              }
              items={scopedCompletenessItems(completeness.items, "investor", multiRole)}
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
