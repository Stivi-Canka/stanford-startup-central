import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { AUTH_EMAIL, AUTH_LINK, authButtonClass } from "@/components/auth/styles";
import { CardPage } from "@/components/card-page";
import { UpdatePasswordForm } from "@/components/update-password-form";
import { getViewer } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Set a new password",
  description: "Choose a new password for your account.",
  robots: { index: false, follow: false },
};

// Reached from a reset email (/auth/confirm signs the visitor in first, then
// comes here) or by a signed-in visitor. Signed out, there's nothing to change.
async function NewPassword() {
  const viewer = await getViewer();

  if (!viewer) {
    return (
      <AuthCard
        title="Open your reset link first"
        description="To set a new password, open the link from your reset email in this browser. Links work once and expire after a while, so you may need a new one."
        footer={
          <p>
            Know your password?{" "}
            <Link href="/auth/login" className={AUTH_LINK}>
              Sign in
            </Link>
          </p>
        }
      >
        <Link href="/auth/forgot-password" className={authButtonClass()}>
          Request a new reset link
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Set a new password"
      description={
        viewer.email ? (
          <p>
            For <span className={AUTH_EMAIL}>{viewer.email}</span>. You&apos;ll go to your dashboard after saving.
          </p>
        ) : (
          "You'll go to your dashboard after saving."
        )
      }
    >
      <UpdatePasswordForm />
    </AuthCard>
  );
}

export default function Page() {
  return (
    <CardPage maxWidth="sm">
      <Suspense
        fallback={
          <AuthCard title="Set a new password">
            <p role="status" className="text-sm leading-5 text-ink-2">
              Checking your link…
            </p>
          </AuthCard>
        }
      >
        <NewPassword />
      </Suspense>
    </CardPage>
  );
}
