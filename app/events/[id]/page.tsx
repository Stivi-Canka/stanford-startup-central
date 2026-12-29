import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { APPLY_HEADING_ID } from "@/components/events/answers";
import { ApplyControl, ApplyControlSkeleton } from "@/components/events/apply-control";
import { capacityLabel, eventAudienceList } from "@/components/events/event-card";
import { eventHref, EVENTS_PATH, formatEventMoment, formatEventRange } from "@/components/events/format";
import { MastheadPage } from "@/components/masthead-page";
import { buttonClass } from "@/components/paper/button";
import { Notice } from "@/components/paper/notice";
import { Skeleton, SkeletonText } from "@/components/paper/skeleton";
import { H1, H2, LABEL, MASTHEAD_BACK_LINK } from "@/components/paper/tokens";
import { eventKindLabel } from "@/lib/events";
import { getPublishedEvent, type PublicEvent } from "@/lib/events-data";
import { GRID_12 } from "@/lib/layout";
import { SITE_OG_IMAGE } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ id: string }> };

/** A one-line summary for search results and link previews. */
function summary(e: PublicEvent): string {
  const description = e.description?.replace(/\s+/g, " ").trim();
  if (description) return description.length > 160 ? `${description.slice(0, 159).trimEnd()}…` : description;
  return `${eventKindLabel(e.kind)}, ${formatEventRange(e.starts_at, e.ends_at)}${e.location ? `, ${e.location}` : ""}.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const result = await getPublishedEvent(id);
  if (result.kind === "not_found") return { title: "Event not found", robots: { index: false, follow: false } };
  if (result.kind === "error") return { title: "Event", robots: { index: false } };
  const e = result.event;
  const path = eventHref(e.id);
  const description = summary(e);
  return {
    title: e.title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: e.title,
      description,
      url: path,
      type: "website",
      siteName: SITE_NAME,
      locale: "en_US",
      images: [SITE_OG_IMAGE],
    },
  };
}

// One published event: what, when, where and who it's for, its description
// (plain text), and the Apply section, which reads the session and streams in
// its own <Suspense>. The masthead shows "Events" as a <p> with a back link,
// so the event's title is the page's only <h1>.
export default function EventPage({ params }: Props) {
  return (
    <MastheadPage
      title="Events"
      titleAs="p"
      context={
        <Link href={EVENTS_PATH} className={MASTHEAD_BACK_LINK}>
          <ArrowLeft aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
          All events
        </Link>
      }
    >
      <Suspense fallback={<EventSkeleton />}>
        {params.then(({ id }) => (
          <EventDetail id={id} />
        ))}
      </Suspense>
    </MastheadPage>
  );
}

const DETAIL_ROWS = "lg:grid-rows-[auto_1fr]";
/** The facts column: under the title on phones, beside title and body from lg. */
const FACTS = "col-span-full lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1 lg:self-start";

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <dt className={LABEL}>{label}</dt>
      <dd className="mt-1 text-base leading-6 text-ink [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

async function EventDetail({ id }: { id: string }) {
  const result = await getPublishedEvent(id);
  if (result.kind === "not_found") notFound();
  if (result.kind === "error") {
    return (
      <Notice
        as="div"
        tone="danger"
        role="alert"
        title="Couldn't load this event"
        actions={
          <>
            <a href={eventHref(id)} className={buttonClass()}>
              Try again
            </a>
            <Link href={EVENTS_PATH} className={buttonClass({ variant: "secondary" })}>
              All events
            </Link>
          </>
        }
      >
        Try again in a moment.
      </Notice>
    );
  }
  const e = result.event;

  return (
    // On lg the facts span both rows; auto_1fr keeps their extra height in the
    // second row, so the gap under the title stays the same for every event.
    <article aria-labelledby="event-title" className={cn(GRID_12, DETAIL_ROWS)}>
      <header className="col-span-full lg:col-span-8">
        <p className={cn(LABEL, "text-ink-3")}>{eventKindLabel(e.kind)}</p>
        <h1 id="event-title" className={cn(H1, "mt-2 [overflow-wrap:anywhere] [text-wrap:balance]")}>
          {e.title}
        </h1>
      </header>

      <aside
        aria-label="Event details"
        className={cn(FACTS, "border-y border-rule py-4 lg:border-y-0 lg:py-0")}
      >
        <dl className="divide-y divide-rule">
          <Fact label="When">{formatEventRange(e.starts_at, e.ends_at)}</Fact>
          {e.location && <Fact label="Where">{e.location}</Fact>}
          <Fact label="Open to">{eventAudienceList(e.eligible_roles)}</Fact>
          {e.capacity && <Fact label="Capacity">{capacityLabel(e.capacity)}</Fact>}
          {e.applications_close_at && <Fact label="Apply by">{formatEventMoment(e.applications_close_at)}</Fact>}
        </dl>
      </aside>

      <div className="col-span-full space-y-10 lg:col-span-8">
        {e.description?.trim() && (
          <section aria-labelledby="event-about-title">
            <h2 id="event-about-title" className="sr-only">
              About this event
            </h2>
            <p className="max-w-[66ch] whitespace-pre-line text-base leading-[26px] text-ink [overflow-wrap:anywhere] [text-wrap:pretty]">
              {e.description.trim()}
            </p>
          </section>
        )}
        <section
          aria-labelledby={APPLY_HEADING_ID}
          // Without a description, the facts' bottom rule already sets Apply off on phones.
          className={e.description?.trim() ? "border-t border-rule pt-8" : "pt-4 lg:border-t lg:border-rule lg:pt-8"}
        >
          <h2 id={APPLY_HEADING_ID} className={cn(H2, "mb-4")}>
            Apply
          </h2>
          <div className="max-w-[640px]">
            <Suspense fallback={<ApplyControlSkeleton />}>
              <ApplyControl event={e} />
            </Suspense>
          </div>
        </section>
      </div>
    </article>
  );
}

/** The page's geometry while it loads, in the same DOM order (on phones the facts follow the title). */
function EventSkeleton() {
  return (
    <div role="status" className={cn(GRID_12, DETAIL_ROWS)}>
      <span className="sr-only">Loading event…</span>
      <div className="col-span-full lg:col-span-8">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="mt-2 h-[34px] w-3/4 sm:h-10" />
      </div>
      <div className={cn(FACTS, "space-y-6 border-y border-rule py-4 lg:border-y-0 lg:py-0")}>
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        ))}
      </div>
      <SkeletonText lines={5} className="col-span-full lg:col-span-8" />
    </div>
  );
}
