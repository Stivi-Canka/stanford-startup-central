import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { signOut } from "@/app/actions/auth";
import { AuthCard } from "@/components/auth/auth-card";
import { DEFAULT_DESTINATION, destinationAfterAuth } from "@/components/auth/landing";
import { AUTH_LINK, AUTH_LINK_BLOCK } from "@/components/auth/styles";
import { TwoFactorChallenge, TwoFactorSetup } from "@/components/auth/two-factor-form";
import { CardPage } from "@/components/card-page";
import { TOUCH_LINK } from "@/components/paper/tokens";
import { getViewer, signInPath, TWO_FACTOR_PATH } from "@/lib/auth";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Two-factor",
  description: "Set up an authenticator app, or enter your code.",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ next?: string | string[]; add?: string | string[] }> };

const APPS = "Use any authenticator app, such as Duo Mobile, Google Authenticator or 1Password.";

// One page, three uses: set up two-factor (teams and admins need it), enter a
// code after signing in, and ?add=1 for a backup authenticator from Settings.
export default function Page({ searchParams }: Props) {
  return (
    <CardPage maxWidth="sm">
      <Suspense
        fallback={
          <AuthCard title="Two-factor">
            <p role="status" className="text-sm leading-5 text-ink-2">
              Loading…
            </p>
          </AuthCard>
        }
      >
        <TwoFactor searchParams={searchParams} />
      </Suspense>
    </CardPage>
  );
}

async function TwoFactor({ searchParams }: Props) {
  const [viewer, params] = await Promise.all([getViewer(), searchParams]);
  const next = destinationAfterAuth(Array.isArray(params.next) ? params.next[0] : params.next);
  if (!viewer) redirect(signInPath(`${TWO_FACTOR_PATH}?next=${encodeURIComponent(next)}`));

  if (viewer.authenticators > 0 && !viewer.twoFactor) {
    return (
      <AuthCard
        title="Enter your code"
        description="Open your authenticator app for a 6-digit code."
        footer={
          <>
            <p>Lost your authenticator? Ask the site team to reset it.</p>
            <form action={signOut}>
              <button type="submit" className={cn(AUTH_LINK_BLOCK, "text-sm")}>
                Sign out
              </button>
            </form>
          </>
        }
      >
        <TwoFactorChallenge next={next} />
      </AuthCard>
    );
  }

  const backup = viewer.authenticators > 0;
  if (backup && params.add === undefined) redirect(next);
  return (
    <AuthCard
      title={backup ? "Add a backup" : "Set up two-factor"}
      description={APPS}
      footer={
        <p>
          <Link href={backup ? next : DEFAULT_DESTINATION} className={cn(AUTH_LINK, TOUCH_LINK)}>
            {backup ? "Cancel" : "Not now"}
          </Link>
        </p>
      }
    >
      <TwoFactorSetup next={next} backup={backup} />
    </AuthCard>
  );
}
