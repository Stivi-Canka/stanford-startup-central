import type { Metadata } from "next";
import { Suspense } from "react";
import type { UnsubscribeScope } from "@/app/actions/email-unsubscribe";
import { CardPage } from "@/components/card-page";
import { UnsubscribeExpired, UnsubscribeForm } from "@/components/email/unsubscribe-form";
import { Skeleton } from "@/components/paper/skeleton";

export const metadata: Metadata = {
  title: "Unsubscribe",
  description: "Stop getting emails from Stanford Startup Central.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type Props = { searchParams: Promise<{ t?: string | string[]; k?: string | string[] }> };

const TOKEN = /^[A-Za-z0-9_-]{32,128}$/;

// The Unsubscribe link in notification and digest emails. Public (no sign-in):
// the token is the proof. Opening the page changes nothing; the button does.
export default function UnsubscribePage({ searchParams }: Props) {
  return (
    <CardPage maxWidth="sm">
      <Suspense fallback={<Skeleton className="h-40 w-full" />}>
        <UnsubscribeContent searchParams={searchParams} />
      </Suspense>
    </CardPage>
  );
}

async function UnsubscribeContent({ searchParams }: Props) {
  const { t, k } = await searchParams;
  const token = typeof t === "string" ? t : null;
  if (!token || !TOKEN.test(token)) return <UnsubscribeExpired />;
  const scope: UnsubscribeScope | null = k === "digest" || k === "notifications" ? k : null;
  return <UnsubscribeForm token={token} scope={scope} />;
}
