import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardContext } from "@/components/dashboard/context";
import { FounderInboxHome } from "@/components/dashboard/founder/founder-home";
import { FOUNDER_INBOX_PATH } from "@/components/dashboard/founder/states";
import { FounderSkeleton } from "@/components/dashboard/skeleton";
import { MastheadPage } from "@/components/masthead-page";
import { hasProfileForRole, requireViewer } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Inbox",
  description: "Intro requests and interest in your startup.",
};

// The founder dashboard's Inbox tab: intro requests and interest, answered here.
export default function FounderInboxPage() {
  return (
    <MastheadPage title="Dashboard" context={<DashboardContext />}>
      <Suspense fallback={<FounderSkeleton tab="inbox" />}>
        <FounderInbox />
      </Suspense>
    </MastheadPage>
  );
}

async function FounderInbox() {
  const viewer = await requireViewer(FOUNDER_INBOX_PATH);
  if (viewer.role !== "founder") redirect("/dashboard");
  if (!(await hasProfileForRole(viewer.id, "founder"))) redirect("/onboarding");
  return <FounderInboxHome viewer={viewer} />;
}
