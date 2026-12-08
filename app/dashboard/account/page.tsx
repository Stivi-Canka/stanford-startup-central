import type { Metadata } from "next";
import { Suspense } from "react";
import { signOut } from "@/app/actions/auth";
import { APP_BUTTON, APP_HINT, AppPageHeader, AppSection } from "@/components/app/ui";
import { requireViewer } from "@/lib/auth";
import { roleLabel } from "@/lib/profiles";
import { AccountTypeForm, DisplayNameForm, PasswordForm } from "./settings-forms";

export const metadata: Metadata = {
  title: "Settings",
  description: "Change your account type, display name and password, or sign out.",
};

// Settings for the signed-in account (DESIGN.md §2): account type, display
// name, email (read only), password and sign out. The header is static; the
// sections read the session, so they stream in under <Suspense>.
export default function AccountPage() {
  return (
    <div className="flex flex-col gap-10">
      <AppPageHeader
        trail={[{ label: "dashboard", href: "/dashboard" }, { label: "settings" }]}
        title="Settings"
        description="Your account type, display name, email and password."
      />
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsSections />
      </Suspense>
    </div>
  );
}

async function SettingsSections() {
  const viewer = await requireViewer("/dashboard/account");

  return (
    <div className="flex max-w-2xl flex-col gap-10">
      <AppSection id="account-type" title="Account type" meta={viewer.role ? roleLabel(viewer.role) : "Not chosen yet"}>
        <AccountTypeForm current={viewer.role} />
      </AppSection>

      <AppSection id="display-name" title="Display name">
        <DisplayNameForm current={viewer.displayName} />
      </AppSection>

      <AppSection id="email" title="Email">
        <p className="break-all text-sm text-app-text">{viewer.email ?? "No email address on this account."}</p>
        <p className={`${APP_HINT} mt-2`}>You sign in with this address.</p>
      </AppSection>

      <AppSection id="password" title="Password">
        <PasswordForm />
      </AppSection>

      <AppSection id="sign-out" title="Sign out">
        <form action={signOut} className="flex flex-col items-start gap-4">
          <p className="text-sm text-app-muted">Signs you out on every device where you&apos;re signed in.</p>
          <button type="submit" className={APP_BUTTON.secondary}>
            Sign out
          </button>
        </form>
      </AppSection>
    </div>
  );
}

/** Static blocks in the sections' shape while the session loads (no shimmer, DESIGN.md §2.6). */
function SettingsSkeleton() {
  return (
    <div role="status" aria-label="Loading your settings" className="flex max-w-2xl flex-col gap-10">
      {[132, 96, 64, 156].map((height, i) => (
        <div key={i} aria-hidden="true" className="rounded-sm border border-app-line p-5" style={{ height }}>
          <div className="h-3 w-28 rounded-sm bg-app-raised" />
          <div className="mt-4 h-4 w-64 max-w-full rounded-sm bg-app-surface" />
        </div>
      ))}
    </div>
  );
}
