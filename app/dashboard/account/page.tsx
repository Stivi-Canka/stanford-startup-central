import type { Metadata } from "next";
import { Suspense } from "react";
import { MastheadPage } from "@/components/masthead-page";
import { getMembership, getOwnProfiles, requireViewer } from "@/lib/auth";
import { emailEnabled } from "@/lib/email/config";
import { createClient } from "@/lib/supabase/server";
import { SettingsContent, SettingsSkeleton } from "./settings-sheet";

export const metadata: Metadata = {
  title: "Settings",
  description:
    "Manage your roles, display name, Stanford email, password and notifications, sign out, or delete your account.",
};

// Account settings inside MastheadPage: your roles (Student / Founder /
// Investor), display name, email (read-only + Stanford verification), a
// secondary Stanford email, password, notifications, sign out and delete account, divided by hairline rules. Sections read the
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
  const [profiles, membership, prefs, secondary, blocker, ready] = await Promise.all([
    getOwnProfiles(viewer.id),
    getMembership(viewer.id),
    supabase
      .from("notification_preferences")
      .select("intros_in_app, updates_in_app, team_in_app, intros_email, updates_email, digest_email")
      .maybeSingle(),
    supabase.from("secondary_emails").select("email, verified_at").maybeSingle(),
    supabase.rpc("account_deletion_blocker"),
    // Only ask the database when the deployment has email switched on.
    emailEnabled() ? supabase.rpc("email_sending_ready") : null,
  ]);
  if (prefs.error) console.error("Loading notification preferences failed:", prefs.error.code, prefs.error.message);
  if (secondary.error) console.error("Loading secondary email failed:", secondary.error.code, secondary.error.message);
  if (blocker.error) console.error("Checking account deletion failed:", blocker.error.code, blocker.error.message);
  if (ready?.error) console.error("Checking email sending failed:", ready.error.code, ready.error.message);
  // Email is offered only once the flag is on AND the worker secret is
  // registered in the database (so queued mail can really be sent).
  const emailOn = ready !== null && !ready.error && ready.data === true;
  const savedRoles = {
    student: Boolean(profiles.student),
    founder: Boolean(profiles.founder),
    investor: Boolean(profiles.investor),
  };
  // account_deletion_blocker only explains it up front; delete_own_account checks again.
  // Only the owner's account deletion takes the startup with it; an editor just leaves the team.
  return (
    <SettingsContent
      viewer={viewer}
      savedRoles={savedRoles}
      hasStartup={membership?.role === "owner"}
      preferences={prefs.data ?? null}
      emailOn={emailOn}
      secondaryEmail={
        secondary.data ? { email: secondary.data.email, verified: secondary.data.verified_at !== null } : null
      }
      deletionBlocked={blocker.data === "transfer_required"}
    />
  );
}
