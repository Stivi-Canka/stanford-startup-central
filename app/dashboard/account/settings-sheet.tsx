import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { buttonClass } from "@/components/paper/button";
import { Skeleton } from "@/components/paper/skeleton";
import { META } from "@/components/paper/tokens";
import type { Viewer } from "@/lib/auth";
import { roleLabel } from "@/lib/profiles";
import { cn } from "@/lib/utils";
import { AccountTypeForm, DisplayNameForm, PasswordForm } from "./settings-forms";

// Settings page content (MastheadPage owns the <h1> "Settings"). No session
// reads here: AccountPage streams the viewer in under <Suspense>.

/** One focused form column aligned to the 1200px container edge (640px measure). */
export function SettingsSheet({ children }: { children: React.ReactNode }) {
  return <div className="w-full max-w-[640px]">{children}</div>;
}

/** A settings section: its title, then its content, separated by a 1px rule. */
function SettingsSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className="border-t border-rule py-8 first:border-t-0 first:pt-0 last:pb-0"
    >
      <h2 id={`${id}-title`} className="text-lg font-semibold leading-6 tracking-[-0.01em] text-ink">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** The settings sections for `viewer`. */
export function SettingsContent({
  viewer,
  hasActiveProfile = true,
}: {
  viewer: Pick<Viewer, "email" | "role" | "displayName">;
  hasActiveProfile?: boolean;
}) {
  const roleName = viewer.role ? roleLabel(viewer.role).toLowerCase() : null;

  return (
    <div>
      <SettingsSection id="account-type" title="Account type">
        <AccountTypeForm current={viewer.role} />
      </SettingsSection>

      <SettingsSection id="profile" title="Profile">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link
            href={viewer.role ? (hasActiveProfile ? "/dashboard/profile" : "/onboarding") : "/dashboard"}
            className={buttonClass({ variant: "secondary" })}
          >
            {viewer.role ? (hasActiveProfile ? "Edit profile" : "Complete profile") : "Choose account type"}
          </Link>
          <p className={META}>
            {roleName
              ? hasActiveProfile
                ? `Update your ${roleName} profile details and preferences.`
                : `Finish onboarding to set up your ${roleName} profile.`
              : "Choose an account type first to set up your profile."}
          </p>
        </div>
      </SettingsSection>

      <SettingsSection id="display-name" title="Display name">
        <DisplayNameForm current={viewer.displayName} />
      </SettingsSection>

      <SettingsSection id="email" title="Email">
        <p className="break-all text-[15px] leading-[22px] text-ink">
          {viewer.email ?? "No email address on this account."}
        </p>
        <p className={cn(META, "mt-1.5")}>You sign in with this address.</p>
      </SettingsSection>

      <SettingsSection id="password" title="Password">
        <PasswordForm />
      </SettingsSection>

      <SettingsSection id="sign-out" title="Sign out">
        <form action={signOut} className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="submit" className={buttonClass({ variant: "secondary" })}>
            Sign out
          </button>
          <p className={META}>Signs you out on every device.</p>
        </form>
      </SettingsSection>
    </div>
  );
}

/** Static paper blocks while the session loads (no shimmer). */
export function SettingsSkeleton() {
  const section = (titleWidth: string, body: React.ReactNode) => (
    <div className="border-t border-rule py-8 first:border-t-0 first:pt-0 last:pb-0">
      <Skeleton className={cn("h-4", titleWidth)} />
      <div className="mt-5">{body}</div>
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
          "w-32",
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="h-[140px] rounded-paper border border-rule bg-paper-board" />
              <div className="h-[140px] rounded-paper border border-rule bg-paper-board" />
              <div className="h-[140px] rounded-paper border border-rule bg-paper-board" />
            </div>
            {button("w-40")}
          </>,
        )}
        {section("w-20", <Skeleton radius="control" className="h-10 w-32 [@media(pointer:coarse)]:h-11" />)}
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
      </div>
    </div>
  );
}
