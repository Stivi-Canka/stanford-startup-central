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
        title="Open reset link"
        description="Open your one-time reset link in this browser, or request a new one."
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
          Request reset link
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Set new password"
      description={
        viewer.email ? (
          <p>
            Updating password for <span className={AUTH_EMAIL}>{viewer.email}</span>.
          </p>
        ) : (
          "Choose a new password for your account."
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
