import { signOut } from "@/app/actions/auth";
import { buttonClass } from "@/components/paper/button";
import { VerifiedBadge } from "@/components/paper/marks";
import { Skeleton, SkeletonField } from "@/components/paper/skeleton";
import { GRID_12, H3, META, SMALL } from "@/components/paper/tokens";
import type { Viewer } from "@/lib/auth";
import type { Role } from "@/lib/profiles";
import { cn } from "@/lib/utils";
import { DeleteAccount } from "./delete-account";
import { NotificationPreferencesForm, type NotificationPreferences } from "./notification-preferences";
import { SecondaryEmailSettings, type SecondaryEmail } from "./secondary-email";
import { DisplayNameForm, PasswordForm } from "./settings-forms";
import { YourRolesManager } from "./your-roles";

// Settings page content (MastheadPage owns the <h1> "Settings"). No session
// reads here: AccountPage streams the viewer in under <Suspense>. Sections:
// your roles, display name, email (+ Stanford verification status), a
// secondary Stanford email, password, notifications, sign out, then the danger
// section (delete account, confirmed in a dialog by
// typing the email).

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
  hasStartup = false,
  preferences = null,
  emailOn = false,
  secondaryEmail = null,
  deletionBlocked = false,
}: {
  viewer: Pick<Viewer, "email" | "role" | "roles" | "displayName" | "stanfordVerified" | "verificationMethod">;
  savedRoles: Record<Role, boolean>;
  /** Whether the account owns a startup, so role removal and delete confirmation can explain what happens to it. */
  hasStartup?: boolean;
  /** Saved notification preferences (null: never saved, so the defaults). */
  preferences?: NotificationPreferences | null;
  /** Whether email can be sent: the flag is on (emailEnabled()) and the worker secret is registered (email_sending_ready()). */
  emailOn?: boolean;
  /** The account's secondary Stanford email, if one was added. */
  secondaryEmail?: SecondaryEmail | null;
  /** True when the account owns a startup with other members, so it must be transferred first. */
  deletionBlocked?: boolean;
}) {
  const signInVerified = viewer.verificationMethod === "stanford_email";
  return (
    <div>
      <SettingsSection
        id="your-roles"
        title="Your roles"
        hint="Removing a role keeps its saved answers."
      >
        <YourRolesManager
          initialActiveRole={viewer.role}
          initialRoles={viewer.roles}
          savedRoles={savedRoles}
          hasStartup={hasStartup}
        />
      </SettingsSection>

      <SettingsSection id="display-name" title="Display name" hint="Shown on your dashboard.">
        <DisplayNameForm current={viewer.displayName} />
      </SettingsSection>

      <SettingsSection id="email" title="Email" hint="Primary sign-in address.">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <p className={cn(SMALL, "break-all text-ink")}>
            {viewer.email ?? "No email address on this account."}
          </p>
          {signInVerified && <VerifiedBadge />}
        </div>
        {signInVerified && <p className={cn(META, "mt-1.5")}>Confirmed Stanford domain</p>}
      </SettingsSection>

      <SettingsSection
        id="secondary-email"
        title="Stanford email"
        hint="Adds the Stanford-verified badge."
      >
        <SecondaryEmailSettings current={secondaryEmail} emailOn={emailOn} signInVerified={signInVerified} />
      </SettingsSection>

      <SettingsSection id="password" title="Password" hint="Update your sign-in password.">
        <PasswordForm />
      </SettingsSection>

      <SettingsSection
        id="notifications"
        title="Notifications"
        hint={emailOn ? "In the app and by email." : "What you hear about in the app."}
      >
        <NotificationPreferencesForm initial={preferences} emailOn={emailOn} />
      </SettingsSection>

      <SettingsSection id="sign-out" title="Sign out" hint="Ends your session on all devices.">
        <form action={signOut}>
          <button type="submit" className={buttonClass({ variant: "secondary" })}>
            Sign out
          </button>
        </form>
      </SettingsSection>

      {viewer.email && (
        <SettingsSection id="delete-account" title="Delete account" hint="Permanent. Your posted updates stay with the startup.">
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
      <span className="sr-only">Loading your settings</span>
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
        <SettingsSection id="loading-stanford" title="Stanford email" hint="Adds the Stanford-verified badge.">
          <SkeletonField className="mb-3 max-w-md" />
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
