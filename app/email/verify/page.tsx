import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { CardPage } from "@/components/card-page";
import { VerifyEmailForm, VerifyLinkExpired } from "@/components/email/verify-form";

export const metadata: Metadata = {
  title: "Confirm your Stanford email",
  description: "Confirm a Stanford email address added in Settings.",
  robots: { index: false, follow: false },
  // The token is in the URL: don't pass it on to other sites.
  referrer: "no-referrer",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Same shape the database accepts for a token. */
const TOKEN = /^[A-Za-z0-9_-]{32,128}$/;

// /email/verify?t=<token>, the link in the verification email. Public: the
// token is the proof, so it works signed out or in another browser. Opening
// the page only shows a button; confirming is a POST (a Server Action).
export default function VerifyEmailPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <CardPage maxWidth="sm">
      <Suspense fallback={<AuthCard title="Confirm your Stanford email" description={<p>Loading…</p>} />}>
        <VerifyEmail searchParams={searchParams} />
      </Suspense>
    </CardPage>
  );
}

async function VerifyEmail({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const raw = Array.isArray(params.t) ? params.t[0] : params.t;
  const token = typeof raw === "string" ? raw.trim() : "";
  if (!TOKEN.test(token)) return <VerifyLinkExpired />;
  return <VerifyEmailForm token={token} />;
}
