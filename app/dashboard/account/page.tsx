import type { Metadata } from "next";
import { Suspense } from "react";
import { signOut } from "@/app/actions/auth";
import { APP_BUTTON, APP_HINT, AppPageHeader, AppSection } from "@/components/app/ui";
import { SkeletonButton, SkeletonField, SkeletonFrame, SkeletonLine } from "@/components/dashboard/skeleton";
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

/**
 * Static blocks while the session loads (no shimmer, DESIGN.md §2.6): the five
 * sections' frames with their fields, lines and buttons, so nothing moves
 * when the forms arrive.
 */
function SettingsSkeleton() {
  return (
    <div role="status" aria-label="Loading your settings">
      <div aria-hidden="true" className="flex max-w-2xl flex-col gap-10">
        <SkeletonFrame>
          <div className="flex flex-col gap-4">
            <div className="mt-2.5 grid grid-cols-1 gap-px overflow-hidden rounded-sm border border-app-line bg-app-line sm:grid-cols-2">
              {[0, 1].map((i) => (
                <div key={i} className="flex flex-col gap-1 bg-app-surface p-4 pl-10">
                  <SkeletonLine width="w-20" />
                  <div>
                    <SkeletonLine width="w-full" line="h-[19px]" soft />
                    <SkeletonLine width="w-1/2" line="h-[19px]" soft />
                  </div>
                </div>
              ))}
            </div>
            <div>
              <SkeletonLine width="w-full" soft />
              <SkeletonLine width="w-full" soft className="sm:hidden" />
              <SkeletonLine width="w-full" soft className="sm:hidden" />
              <SkeletonLine width="w-3/4" soft />
            </div>
            <SkeletonButton width="w-40" />
          </div>
        </SkeletonFrame>

        <SkeletonFrame>
          <div className="flex flex-col gap-4">
            <SkeletonField label="w-24" counter hint="w-64" input="max-w-md" />
            <SkeletonButton width="w-40" />
          </div>
        </SkeletonFrame>

        <SkeletonFrame>
          <SkeletonLine width="w-56" />
          <SkeletonLine width="w-44" line="h-4" soft className="mt-2" />
        </SkeletonFrame>

        <SkeletonFrame>
          <div className="flex flex-col gap-4">
            <div className="grid max-w-md gap-4">
              <SkeletonField label="w-28" hint="w-40" />
              <SkeletonField label="w-40" />
            </div>
            <SkeletonButton width="w-36" />
          </div>
        </SkeletonFrame>

        <SkeletonFrame>
          <div className="flex flex-col items-start gap-4">
            <div className="w-full">
              <SkeletonLine width="w-96" soft />
              <SkeletonLine width="w-24" soft className="sm:hidden" />
            </div>
            <SkeletonButton width="w-24" />
          </div>
        </SkeletonFrame>
      </div>
    </div>
  );
}
