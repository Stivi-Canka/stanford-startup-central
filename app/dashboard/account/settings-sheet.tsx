import { signOut } from "@/app/actions/auth";
import { buttonClass } from "@/components/paper/button";
import { VerifiedBadge } from "@/components/paper/marks";
import { Skeleton } from "@/components/paper/skeleton";
import { GRID_12, H3, META } from "@/components/paper/tokens";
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
        {hint && <p className={cn(META, "mt-1.5 max-w-[34ch]")}>{hint}</p>}
      </div>
      <div className="col-span-full min-w-0 lg:col-span-8">{children}</div>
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
        hint="Hold multiple roles at once. Removing a role hides its profile without deleting saved answers."
      >
        <YourRolesManager
          initialActiveRole={viewer.role}
          initialRoles={viewer.roles}
          savedRoles={savedRoles}
          hasStartup={hasStartup}
        />
      </SettingsSection>

      <SettingsSection id="display-name" title="Display name" hint="Shown on your dashboard instead of your email.">
        <DisplayNameForm current={viewer.displayName} />
      </SettingsSection>

      <SettingsSection id="email" title="Email" hint="You sign in with this address.">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <p className="break-all text-[15px] leading-[22px] text-ink">
            {viewer.email ?? "No email address on this account."}
          </p>
          {signInVerified && <VerifiedBadge />}
        </div>
        {signInVerified && <p className={cn(META, "mt-1.5")}>Confirmed Stanford domain</p>}
      </SettingsSection>

      <SettingsSection
        id="secondary-email"
        title="Stanford email"
        hint="Sign in with another email? Confirm a stanford.edu address to earn the Stanford-verified badge."
      >
        <SecondaryEmailSettings current={secondaryEmail} emailOn={emailOn} signInVerified={signInVerified} />
      </SettingsSection>

      <SettingsSection id="password" title="Password" hint="Choose a new one to sign in with.">
        <PasswordForm />
      </SettingsSection>

      <SettingsSection
        id="notifications"
        title="Notifications"
        hint={emailOn ? "Choose what reaches your bell and your inbox." : "Choose what reaches your bell."}
      >
        <NotificationPreferencesForm initial={preferences} emailOn={emailOn} />
      </SettingsSection>

      <SettingsSection id="sign-out" title="Sign out" hint="Ends your session on every device.">
        <form action={signOut}>
          <button type="submit" className={buttonClass({ variant: "secondary" })}>
            Sign out
          </button>
        </form>
      </SettingsSection>

      {viewer.email && (
        <SettingsSection id="delete-account" title="Delete account" hint="Permanently removes your account. Updates you posted on a team's startup stay with it.">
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

/** Static paper blocks while the session loads (no shimmer). */
export function SettingsSkeleton() {
  const section = (titleWidth: string, body: React.ReactNode) => (
    <div className={ROW}>
      <Skeleton className={cn("col-span-full h-6 lg:col-span-4", titleWidth)} />
      <div className="col-span-full lg:col-span-8">{body}</div>
    </div>
  );
  const field = (
    <div className="h-10 w-full max-w-md rounded-control border border-rule bg-paper-sheet [@media(pointer:coarse)]:h-11" />
  );
  const button = (width: string) => (
    <Skeleton radius="control" className={cn("mt-5 h-10 [@media(pointer:coarse)]:h-11", width)} />
  );

  return (
    <div role="status" aria-label="Loading your settings">
      <div aria-hidden="true">
        {section(
          "w-24",
          <div className="space-y-3">
            <div className="h-32 rounded-paper border border-rule bg-paper-board" />
            <div className="h-32 rounded-paper border border-rule bg-paper-board" />
            <div className="h-32 rounded-paper border border-rule bg-paper-board" />
          </div>,
        )}
        {section(
          "w-28",
          <>
            <Skeleton className="mb-2 h-3 w-24" />
            {field}
            {button("w-40")}
          </>,
        )}
        {section("w-14", <Skeleton className="h-4 w-56" />)}
        {section(
          "w-32",
          <>
            <Skeleton className="mb-2 h-3 w-24" />
            {field}
            {button("w-44")}
          </>,
        )}
        {section(
          "w-24",
          <>
            <Skeleton className="mb-2 h-3 w-28" />
            {field}
            <Skeleton className="mb-2 mt-5 h-3 w-40" />
            {field}
            {button("w-36")}
          </>,
        )}
        {section("w-20", <Skeleton radius="control" className="h-10 w-24 [@media(pointer:coarse)]:h-11" />)}
        {section("w-32", <Skeleton radius="control" className="h-10 w-36 [@media(pointer:coarse)]:h-11" />)}
      </div>
    </div>
  );
}
