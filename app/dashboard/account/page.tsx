import type { Metadata } from "next";
import { Suspense } from "react";
import { requireViewer } from "@/lib/auth";
import { SettingsContent, SettingsSheet, SettingsSkeleton } from "./settings-sheet";

export const metadata: Metadata = {
  title: "Settings",
  description: "Change your account type, display name and password, or sign out.",
};

// Settings for the signed-in account, on one paper sheet: account type,
// display name, email (read only), password and sign out, divided by rules.
// The sheet and its title are static; the sections read the session, so they
// stream in under <Suspense>.
export default function AccountPage() {
  return (
    <SettingsSheet>
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsSections />
      </Suspense>
    </SettingsSheet>
  );
}

async function SettingsSections() {
  const viewer = await requireViewer("/dashboard/account");
  return <SettingsContent viewer={viewer} />;
}
