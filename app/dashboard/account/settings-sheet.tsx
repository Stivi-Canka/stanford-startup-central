import type { UserIdentity } from "@supabase/supabase-js";
import { Suspense } from "react";
import { signOut } from "@/app/actions/auth";
import { VerifyOptionsSkeleton } from "@/components/access/locked";
import { VerifyOptions } from "@/components/access/verify-options";
import { buttonClass } from "@/components/paper/button";
import { HashFocus } from "@/components/paper/hash-focus";
import { LoadFailed } from "@/components/paper/load-failed";
import { VerifiedBadge } from "@/components/paper/marks";
import { Skeleton, SkeletonField } from "@/components/paper/skeleton";
import { GRID_12, H3, SMALL } from "@/components/paper/tokens";
import { roleStates } from "@/lib/access";
import type { Viewer } from "@/lib/auth";
import type { Role } from "@/lib/profiles";
import { cn } from "@/lib/utils";
import { ConnectedAccounts } from "./connected-accounts";
import { DeleteAccount } from "./delete-account";
import { NotificationPreferencesForm, type NotificationPreferences } from "./notification-preferences";
import { SecondaryEmailSettings, type SecondaryEmail } from "@/components/access/secondary-email";
import { DisplayNameForm, PasswordForm } from "./settings-forms";
import { TwoFactorSettings, type Authenticator } from "./two-factor-settings";
import { YourRolesManager, type RolesManagerProps } from "./your-roles";

// Settings page content (MastheadPage owns the <h1> "Settings"). No session
// reads here: AccountPage streams the viewer in under <Suspense>. The section
// ids are linked from the dashboard, the menus and the auth pages.

/** Align each section with the first-visit account picker. */
const ROW = cn(GRID_12, "items-start border-t border-rule py-8 first:border-t-0 first:pt-0 last:pb-0 lg:py-10");

/** The width every section's controls share (inputs stay narrower inside it). */
const CONTROL_MEASURE = "max-w-2xl";

/** A settings section: its title and a one-line hint, then its content, separated by a 1px rule. */
function SettingsSection({
  id,
  title,
  hint,
  children,
}: {
  id: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn(ROW, "scroll-mt-8")}>
      <div className="col-span-full lg:col-span-4">
        <h2 id={`${id}-title`} className={H3}>
          {title}
        </h2>
        {hint && <p className={cn(SMALL, "mt-1.5 text-balance text-ink-2")}>{hint}</p>}
      </div>
      {/* One measure for every section's controls, so the column keeps a single right edge. */}
      <div className={cn("col-span-full min-w-0 lg:col-span-8", CONTROL_MEASURE)}>{children}</div>
    </section>
  );
}

/** The settings sections for `viewer`. */
export function SettingsContent({
  viewer,
  savedRoles,
  declined,
  authenticators,
  google,
  preferences,
  emailOn,
  secondaryEmail,
  deletionBlocked,
}: {
  viewer: Viewer;
  savedRoles: Record<Role, boolean>;
  declined: RolesManagerProps["declined"];
  authenticators: Authenticator[];
  /** Google accounts and whether to offer connecting one; null hides the section. */
  google: { identities: UserIdentity[]; canConnect: boolean; onlySignIn: boolean; failure: string | null } | null;
  /** Saved notification preferences (null: never saved, so the defaults). "failed" never passes for either. */
  preferences: NotificationPreferences | null | "failed";
  /** Whether email can be sent: the flag is on (emailEnabled()) and the worker secret is registered (email_sending_ready()). */
  emailOn: boolean;
  /** The account's secondary Stanford email, if one was added. */
  secondaryEmail: SecondaryEmail | null;
  /** True when the account owns a startup with other members, so it must be transferred first. */
  deletionBlocked: boolean;
}) {
  const hasStartup = viewer.team?.role === "owner";
  return (
    <div>
      <HashFocus />
      <SettingsSection id="your-roles" title="Your roles" hint="Removing a role keeps its saved answers.">
        <YourRolesManager
          activeRole={viewer.role}
          states={roleStates(viewer)}
          savedRoles={savedRoles}
          onTeam={viewer.team !== null}
          declined={declined}
        />
      </SettingsSection>

      <SettingsSection id="display-name" title="Display name" hint="Shown on your dashboard.">
        <DisplayNameForm current={viewer.displayName} />
      </SettingsSection>

      <SettingsSection id="email" title="Email" hint="Primary sign-in address.">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <p className={cn(SMALL, "break-all text-ink")}>{viewer.email ?? "No email address on this account."}</p>
          {viewer.verificationMethod === "stanford_email" && <VerifiedBadge />}
        </div>
      </SettingsSection>

      {/* Only what's left to do, or to undo: an account verified by its sign-in email or by Google needs neither. */}
      {secondaryEmail ? (
        <SettingsSection id="secondary-email" title="Stanford email" hint="Opens Student and Founder.">
          <SecondaryEmailSettings current={secondaryEmail} emailOn={emailOn} />
        </SettingsSection>
      ) : (
        !viewer.stanfordVerified && (
          <SettingsSection id="secondary-email" title="Stanford email" hint="Opens Student and Founder.">
            <Suspense fallback={<VerifyOptionsSkeleton />}>
              <VerifyOptions next="/dashboard/account#secondary-email" />
            </Suspense>
          </SettingsSection>
        )
      )}

      {google && (
        <SettingsSection id="connected-accounts" title="Connected accounts" hint="Other ways to sign in to this account.">
          <ConnectedAccounts
            google={google.identities}
            canConnect={google.canConnect}
            onlySignIn={google.onlySignIn}
            verifies={viewer.verificationMethod === "stanford_google"}
            failure={google.failure}
          />
        </SettingsSection>
      )}

      <SettingsSection id="two-factor" title="Two-factor" hint="A code from an authenticator app when you sign in.">
        <TwoFactorSettings authenticators={authenticators} required={viewer.team !== null || viewer.isAdmin} />
      </SettingsSection>

      <SettingsSection id="password" title="Password" hint="Update your sign-in password.">
        <PasswordForm />
      </SettingsSection>

      <SettingsSection
        id="notifications"
        title="Notifications"
        hint={emailOn ? "In the app and by email." : "What you hear about in the app."}
      >
        {preferences === "failed" ? (
          <LoadFailed>Couldn&apos;t load your preferences.</LoadFailed>
        ) : (
          <NotificationPreferencesForm initial={preferences} emailOn={emailOn} />
        )}
      </SettingsSection>

      <SettingsSection id="sign-out" title="Sign out" hint="Ends your session on all devices.">
        <form action={signOut}>
          <button type="submit" className={buttonClass({ variant: "secondary" })}>
            Sign out
          </button>
        </form>
      </SettingsSection>

      {viewer.email && (
        <SettingsSection id="delete-account" title="Delete account" hint={
            hasStartup && !deletionBlocked
              ? "Permanent. Your startup goes with it."
              : "Permanent. Your posted updates stay with the startup."
          }>
          <DeleteAccount
            email={viewer.email}
            hasStartup={hasStartup}
            blocked={deletionBlocked}
            activeRole={viewer.role}
            holdsFounder={viewer.roles.includes("founder")}
          />
        </SettingsSection>
      )}
    </div>
  );
}

/** The settings sections while the session loads: real titles and hints, placeholder controls. */
export function SettingsSkeleton() {
  const button = (width: string) => (
    <Skeleton radius="control" className={cn("h-10 [@media(pointer:coarse)]:h-11", width)} />
  );
  return (
    <div role="status">
      <span className="sr-only">Loading your settings…</span>
      <div aria-hidden="true">
        <SettingsSection id="loading-roles" title="Your roles" hint="Removing a role keeps its saved answers.">
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-paper border border-rule bg-paper-board px-4 py-3.5">
                <div className="min-w-0 flex-1 basis-56">
                  <div className="flex h-5 items-center">
                    <Skeleton tone="strong" className="h-3 w-20" />
                  </div>
                  <div className="mt-0.5 flex h-5 items-center">
                    <Skeleton className="h-3 w-3/5" />
                  </div>
                </div>
                <Skeleton radius="control" className="h-9 w-24 [@media(pointer:coarse)]:h-11" />
              </div>
            ))}
          </div>
        </SettingsSection>
        <SettingsSection id="loading-name" title="Display name" hint="Shown on your dashboard.">
          <SkeletonField className="mb-5 max-w-md" />
          {button("w-36")}
        </SettingsSection>
        <SettingsSection id="loading-email" title="Email" hint="Primary sign-in address.">
          <Skeleton className="my-1 h-3 w-56" />
        </SettingsSection>
        <SettingsSection id="loading-two-factor" title="Two-factor" hint="A code from an authenticator app when you sign in.">
          <Skeleton className="mb-5 mt-1 h-3 w-72 max-w-full" />
          {button("w-44")}
        </SettingsSection>
        <SettingsSection id="loading-password" title="Password" hint="Update your sign-in password.">
          <SkeletonField className="mb-5 max-w-md" />
          <SkeletonField className="mb-5 max-w-md" />
          {button("w-40")}
        </SettingsSection>
        <SettingsSection id="loading-notifications" title="Notifications" hint="What you hear about in the app.">
          <div className="divide-y divide-rule border-y border-rule">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex h-[65px] items-center justify-between gap-6">
                <Skeleton className="h-3 w-1/2" />
                <Skeleton radius="control" className="h-5 w-20" />
              </div>
            ))}
          </div>
        </SettingsSection>
      </div>
    </div>
  );
}
