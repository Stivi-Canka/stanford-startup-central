import type { Metadata } from "next";
import { Suspense } from "react";
import { CardPage } from "@/components/card-page";
import { Skeleton } from "@/components/paper/skeleton";
import { JoinForm } from "@/components/team/join-form";
import { requireViewer } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Join a startup team",
  description: "Accept an invite to help run a startup on Stanford Startup Central.",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ token: string }> };

// A teammate's one-time invite link. Protected by the proxy (signed-out
// visitors sign in and come back). Nothing is looked up until they choose to
// join, so opening the link reveals nothing about the startup.
export default function JoinPage({ params }: Props) {
  return (
    <CardPage maxWidth="sm">
      <Suspense fallback={<Skeleton className="h-48 w-full" />}>
        <JoinContent params={params} />
      </Suspense>
    </CardPage>
  );
}

async function JoinContent({ params }: Props) {
  const { token } = await params;
  await requireViewer(`/join/${encodeURIComponent(token)}`);
  return <JoinForm token={token} />;
}
