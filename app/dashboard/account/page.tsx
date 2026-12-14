import type { Metadata } from "next";
import { Suspense } from "react";
import { MastheadPage } from "@/components/masthead-page";
import { getMembership, getOwnProfiles, requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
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
  const supabase = await createClient();
  const [profiles, membership, prefs] = await Promise.all([
    getOwnProfiles(viewer.id),
    getMembership(viewer.id),
    supabase
      .from("notification_preferences")
      .select("intros_in_app, updates_in_app, team_in_app, intros_email, updates_email, digest_email")
      .maybeSingle(),
  ]);
  if (prefs.error) console.error("Loading notification preferences failed:", prefs.error.code, prefs.error.message);
  const savedRoles = {
    student: Boolean(profiles.student),
    founder: Boolean(profiles.founder),
    investor: Boolean(profiles.investor),
  };
  // Only the owner's account deletion takes the startup with it; an editor just leaves the team.
  return (
    <SettingsContent
      viewer={viewer}
      savedRoles={savedRoles}
      hasStartup={membership?.role === "owner"}
      preferences={prefs.data ?? null}
    />
  );
}
