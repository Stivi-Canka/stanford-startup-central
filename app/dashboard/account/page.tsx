import type { Metadata } from "next";
import { Suspense } from "react";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { MastheadPage } from "@/components/masthead-page";
import { reapply } from "@/lib/access";
import { getOwnProfiles, requireViewer } from "@/lib/auth";
import { googleEnabled } from "@/lib/auth-providers";
import { emailEnabled } from "@/lib/email/config";
import { createClient } from "@/lib/supabase/server";
import { SettingsContent, SettingsSkeleton } from "./settings-sheet";

export const metadata: Metadata = {
  title: "Settings",
  description:
    "Manage your roles, name, Stanford email, two-factor, password and notifications, sign out, or delete your account.",
};

type Props = { searchParams: Promise<{ google?: string | string[] }> };

// Account settings inside MastheadPage. The sections read the session inside
// <Suspense>. `?google=<reason>` is /auth/confirm saying why connecting Google failed.
export default function AccountPage({ searchParams }: Props) {
  return (
    <MastheadPage title="Settings" context="Account, roles and privacy">
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsSections searchParams={searchParams} />
      </Suspense>
    </MastheadPage>
  );
}

async function SettingsSections({ searchParams }: Props) {
  const [viewer, params] = await Promise.all([requireViewer("/dashboard/account"), searchParams]);
  const supabase = await createClient();
  const [profiles, account, googleOn, prefs, secondary, blocker, ready] = await Promise.all([
    getOwnProfiles(viewer.id),
    // The account's sign-in methods and authenticators live with Supabase Auth.
    supabase.auth.getUser(),
    googleEnabled(),
    supabase
      .from("notification_preferences")
      .select("intros_in_app, updates_in_app, team_in_app, intros_email, updates_email, digest_email")
      .maybeSingle(),
    supabase.from("secondary_emails").select("email, verified_at").maybeSingle(),
    supabase.rpc("account_deletion_blocker"),
    // Only ask the database when the deployment has email switched on.
    emailEnabled() ? supabase.rpc("email_sending_ready") : null,
  ]);
  if (account.error || !account.data.user) {
    console.error("Loading sign-in methods failed:", account.error?.code, account.error?.message);
    // Showing "no authenticator" when there is one would mislead; the error boundary offers a retry.
    throw new Error("Couldn't load your settings.");
  }
  if (prefs.error) console.error("Loading notification preferences failed:", prefs.error.code, prefs.error.message);
  if (secondary.error) console.error("Loading secondary email failed:", secondary.error.code, secondary.error.message);
  if (blocker.error) console.error("Checking account deletion failed:", blocker.error.code, blocker.error.message);
  if (ready?.error) console.error("Checking email sending failed:", ready.error.code, ready.error.message);

  const identities = account.data.user.identities ?? [];
  const google = identities.filter((identity) => identity.provider === "google");
  const failed = Array.isArray(params.google) ? params.google[0] : params.google;
  // Once an account is verified, another Google account adds nothing.
  const canConnect = googleOn && (google.length === 0 || !viewer.stanfordVerified);

  return (
    <SettingsContent
      viewer={viewer}
      savedRoles={{
        student: Boolean(profiles.student),
        founder: Boolean(profiles.founder),
        investor: Boolean(profiles.investor),
      }}
      declined={
        viewer.investor.status === "declined"
          ? // createClient() awaited io(), so the clock is per request.
            { reason: viewer.investor.reason, reapply: reapply(viewer.investor, Date.now()) }
          : null
      }
      authenticators={(account.data.user.factors ?? [])
        .filter((factor) => factor.status === "verified")
        .map((factor) => ({
          id: factor.id,
          name: factor.friendly_name || "Authenticator app",
          addedAt: factor.created_at,
        }))
        .sort((a, b) => a.addedAt.localeCompare(b.addedAt))}
      google={
        canConnect || google.length > 0
          ? {
              identities: google,
              canConnect,
              onlySignIn: google.length > 0 && identities.length === 1,
              failure: failed ? authErrorMessage({ code: failed }, "Couldn't connect Google. Please try again.") : null,
            }
          : null
      }
      preferences={prefs.error ? "failed" : prefs.data}
      // Email is offered only once the flag is on AND the worker secret is
      // registered in the database (so queued mail can really be sent).
      emailOn={ready !== null && !ready.error && ready.data === true}
      secondaryEmail={
        secondary.data ? { email: secondary.data.email, verified: secondary.data.verified_at !== null } : null
      }
      // Only explains it up front; delete_own_account checks again.
      deletionBlocked={blocker.data === "transfer_required"}
    />
  );
}
