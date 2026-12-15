import type { Metadata } from "next";
import { Suspense } from "react";
import { EventList, EventListSkeleton } from "@/components/events/event-list";
import { EVENTS_PATH } from "@/components/events/format";
import { MastheadPage } from "@/components/masthead-page";
import { SITE_OG_IMAGE } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";

const DESCRIPTION =
  "Stanford Founders Club events: Demo Days, VC dinners, panels and site visits for founders, students and investors.";

export const metadata: Metadata = {
  title: "Events",
  description: DESCRIPTION,
  alternates: { canonical: EVENTS_PATH },
  openGraph: {
    title: `Events | ${SITE_NAME}`,
    description: DESCRIPTION,
    url: EVENTS_PATH,
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    images: [SITE_OG_IMAGE],
  },
};

// The club's published events: Upcoming (soonest first) and Past (newest
// first). Public: reads the shared cache as anon (lib/events-data.ts). Each
// card leads to /events/<id>, where people apply.
export default function EventsPage() {
  return (
    <MastheadPage title="Events" context="Demo Days, VC dinners, panels and site visits">
      <Suspense fallback={<EventListSkeleton />}>
        <EventList />
      </Suspense>
    </MastheadPage>
  );
}
