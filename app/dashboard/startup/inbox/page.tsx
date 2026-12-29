import type { Metadata } from "next";
import { Suspense } from "react";
import { FounderTabGate } from "@/components/access/locked";
import { DashboardContext } from "@/components/dashboard/context";
import { FounderInboxHome } from "@/components/dashboard/founder/founder-home";
import { FOUNDER_INBOX_PATH } from "@/components/dashboard/founder/states";
import { FounderSkeleton } from "@/components/dashboard/skeleton";
import { MastheadPage } from "@/components/masthead-page";

export const metadata: Metadata = {
  title: "Inbox",
  description: "Intro requests and interest in your startup.",
};

// The founder dashboard's Inbox tab: intro requests and interest, answered here.
export default function FounderInboxPage() {
  return (
    <MastheadPage title="Dashboard" context={<DashboardContext />}>
      <Suspense fallback={<FounderSkeleton tab="inbox" />}>
        <FounderTabGate tab="inbox" path={FOUNDER_INBOX_PATH}>
          {(viewer) => <FounderInboxHome viewer={viewer} />}
        </FounderTabGate>
      </Suspense>
    </MastheadPage>
  );
}
