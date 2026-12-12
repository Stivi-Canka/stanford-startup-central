import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { MastheadPage } from "@/components/masthead-page";
import { getOwnStartupId, hasProfileForRole, requireViewer } from "@/lib/auth";
import { SettingsContent, SettingsSkeleton } from "./settings-sheet";

export const metadata: Metadata = {
  title: "Settings",
  description: "Change your account type, display name and password, sign out, or delete your account.",
};

// Account settings inside MastheadPage: account type (Student / Founder /
// Investor), profile link, display name, email (read-only), password, sign out
// and delete account, divided by hairline rules. Sections read the session inside <Suspense>.
export default function AccountPage() {
  return (
    <MastheadPage title="Settings" context={<DashboardContext fallback="Account settings" />}>
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsSections />
      </Suspense>
    </MastheadPage>
  );
}

async function SettingsSections() {
  const viewer = await requireViewer("/dashboard/account");
  const [hasActiveProfile, startupId] = await Promise.all([
    hasProfileForRole(viewer.id, viewer.role),
    getOwnStartupId(viewer.id),
  ]);
  return <SettingsContent viewer={viewer} hasActiveProfile={hasActiveProfile} hasStartup={startupId !== null} />;
}
