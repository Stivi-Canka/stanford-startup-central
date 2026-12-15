import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ApplyControl, ApplyControlSkeleton } from "@/components/events/apply-control";
import { capacityLabel, eventAudience } from "@/components/events/event-card";
import { eventHref, EVENTS_PATH, formatEventMoment, formatEventRange } from "@/components/events/format";
import { MastheadPage } from "@/components/masthead-page";
import { buttonClass } from "@/components/paper/button";
import { Notice } from "@/components/paper/notice";
import { Skeleton, SkeletonText } from "@/components/paper/skeleton";
import { FOCUS_SCENE, H1, H2, LABEL, META, TOUCH_LINK } from "@/components/paper/tokens";
import { eventKindLabel } from "@/lib/events";
import { getPublishedEvent, type PublicEvent } from "@/lib/events-data";
import { GRID_12 } from "@/lib/layout";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ id: string }> };

const MASTHEAD_BACK_LINK = cn(
  "inline-flex items-center gap-1.5 rounded-paper text-paper-board/90 underline decoration-paper-board/45 underline-offset-[3px] [text-shadow:0_1px_8px_rgb(4_6_11/0.85)] transition-colors duration-120 ease-out hover:text-paper-board hover:decoration-paper-board",
  FOCUS_SCENE,
  TOUCH_LINK,
);

/** A one-line summary for search results and link previews. */
function summary(e: PublicEvent): string {
  const description = e.description?.replace(/\s+/g, " ").trim();
  if (description) return description.length > 160 ? `${description.slice(0, 157).trimEnd()}...` : description;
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
    openGraph: { title: e.title, description, url: path, type: "website", siteName: SITE_NAME, locale: "en_US" },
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
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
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

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <dt className={LABEL}>{label}</dt>
      <dd className="mt-1 text-[15px] leading-[22px] text-ink [overflow-wrap:anywhere]">{children}</dd>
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
        headingLevel="h2"
        role="alert"
        title="This event didn't load"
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
        Check your connection, then try again.
      </Notice>
    );
  }
  const e = result.event;

  return (
    <article aria-labelledby="event-title" className={GRID_12}>
      <header className="col-span-full lg:col-span-8">
        <p className={META}>{eventKindLabel(e.kind)}</p>
        <h1 id="event-title" className={cn(H1, "mt-2 [overflow-wrap:anywhere] [text-wrap:balance]")}>
          {e.title}
        </h1>
      </header>

      <aside
        aria-label="Event details"
        className="col-span-full rounded-paper border border-rule-strong bg-paper-board p-4 sm:p-5 lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1 lg:self-start"
      >
        <dl className="divide-y divide-rule">
          <Fact label="When">{formatEventRange(e.starts_at, e.ends_at)}</Fact>
          {e.location && <Fact label="Where">{e.location}</Fact>}
          <Fact label="Who it's for">{eventAudience(e.eligible_roles)}</Fact>
          {e.capacity && <Fact label="Capacity">{capacityLabel(e.capacity)}</Fact>}
          {e.applications_close_at && (
            <Fact label="Applications close">{formatEventMoment(e.applications_close_at)}</Fact>
          )}
        </dl>
      </aside>

      <div className="col-span-full space-y-10 lg:col-span-8">
        {e.description?.trim() && (
          <section aria-labelledby="event-about-title">
            <h2 id="event-about-title" className="sr-only">
              About this event
            </h2>
            <p className="max-w-[66ch] whitespace-pre-line text-base leading-[26px] text-ink [overflow-wrap:anywhere]">
              {e.description.trim()}
            </p>
          </section>
        )}
        <section aria-labelledby="event-apply-title" className="border-t border-rule pt-8">
          <h2 id="event-apply-title" className={cn(H2, "mb-4")}>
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

function EventSkeleton() {
  return (
    <div role="status" aria-label="Loading event" className={GRID_12}>
      <div className="col-span-full lg:col-span-8">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="mt-3 h-9 w-3/4" />
        <SkeletonText lines={5} className="mt-10" />
      </div>
      <Skeleton radius="paper" tone="back" className="col-span-full h-56 lg:col-span-4 lg:col-start-9 lg:row-start-1" />
    </div>
  );
}
