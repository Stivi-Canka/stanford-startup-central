import type { Metadata } from "next";
import { Suspense } from "react";
import { MastheadPage } from "@/components/masthead-page";
import { getOwnProfiles, getOwnStartupId, requireViewer } from "@/lib/auth";
import { SettingsContent, SettingsSkeleton } from "./settings-sheet";

export const metadata: Metadata = {
  title: "Settings",
  description: "Manage your roles, display name and password, sign out, or delete your account.",
};

// Account settings inside MastheadPage: your roles (Student / Founder /
// Investor), display name, email (read-only + Stanford verification), password,
// sign out and delete account, divided by hairline rules. Sections read the
// session inside <Suspense>.
export default function AccountPage() {
  return (
    <MastheadPage title="Settings" context="Account, privacy and sign-in">
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsSections />
      </Suspense>
    </MastheadPage>
  );
}

async function SettingsSections() {
  const viewer = await requireViewer("/dashboard/account");
  const [profiles, startupId] = await Promise.all([
    getOwnProfiles(viewer.id),
    getOwnStartupId(viewer.id),
  ]);
  const savedRoles = {
    student: Boolean(profiles.student),
    founder: Boolean(profiles.founder),
    investor: Boolean(profiles.investor),
  };
  return <SettingsContent viewer={viewer} savedRoles={savedRoles} hasStartup={startupId !== null} />;
}
