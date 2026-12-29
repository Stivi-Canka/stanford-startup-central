import type { Metadata } from "next";
import { Suspense } from "react";
import { CardStep } from "@/components/access/locked";
import { CardPage } from "@/components/card-page";
import { ClaimForm } from "@/components/claim/claim-form";
import { SkeletonCardBody } from "@/components/paper/skeleton";
import { requireViewer, teamBlock } from "@/lib/auth";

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
      <Suspense fallback={<SkeletonCardBody />}>
        <ClaimContent params={params} />
      </Suspense>
    </CardPage>
  );
}

async function ClaimContent({ params }: Props) {
  const { token } = await params;
  const path = `/claim/${encodeURIComponent(token)}`;
  const block = teamBlock(await requireViewer(path));
  if (block) return <CardStep title="Claim your listing" block={block} next={path} />;
  return <ClaimForm token={token} />;
}
