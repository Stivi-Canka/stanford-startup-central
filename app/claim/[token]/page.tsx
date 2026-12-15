import type { Metadata } from "next";
import { Suspense } from "react";
import { CardPage } from "@/components/card-page";
import { ClaimForm } from "@/components/claim/claim-form";
import { Skeleton } from "@/components/paper/skeleton";
import { requireViewer } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Claim a startup listing",
  description: "Claim the draft listing Stanford Founders Club prepared for your startup.",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ token: string }> };

// A one-time claim link an admin sent for a draft dossier. Protected by the
// proxy (signed-out visitors sign in and come back). Nothing is looked up until
// the person chooses to claim, so opening the link reveals nothing about the
// startup.
export default function ClaimPage({ params }: Props) {
  return (
    <CardPage maxWidth="sm">
      <Suspense fallback={<Skeleton className="h-48 w-full" />}>
        <ClaimContent params={params} />
      </Suspense>
    </CardPage>
  );
}

async function ClaimContent({ params }: Props) {
  const { token } = await params;
  await requireViewer(`/claim/${encodeURIComponent(token)}`);
  return <ClaimForm token={token} />;
}
