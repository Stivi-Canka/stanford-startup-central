import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { MastheadPage } from "@/components/masthead-page";
import { hasProfileForRole, requireViewer } from "@/lib/auth";
import { SettingsContent, SettingsSheet, SettingsSkeleton } from "./settings-sheet";

export const metadata: Metadata = {
  title: "Settings",
  description: "Change your account type, display name and password, or sign out.",
};

// Account settings inside MastheadPage: account type (Student / Founder /
// Investor), profile link, display name, email (read-only), password and sign
// out, divided by hairline rules. Sections read the session inside <Suspense>.
export default function AccountPage() {
  return (
    <MastheadPage title="Settings" context={<DashboardContext fallback="Account settings" />}>
      <SettingsSheet>
        <Suspense fallback={<SettingsSkeleton />}>
          <SettingsSections />
        </Suspense>
      </SettingsSheet>
    </MastheadPage>
  );
}

async function SettingsSections() {
  const viewer = await requireViewer("/dashboard/account");
  const hasActiveProfile = await hasProfileForRole(viewer.id, viewer.role);
  return <SettingsContent viewer={viewer} hasActiveProfile={hasActiveProfile} />;
}
