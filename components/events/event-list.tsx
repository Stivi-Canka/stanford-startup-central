import Link from "next/link";
import { io } from "next/cache";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { Skeleton } from "@/components/paper/skeleton";
import { H2, META, TABULAR } from "@/components/paper/tokens";
import { getPublishedEvents, splitEvents, type PublicEvent } from "@/lib/events-data";
import { cn } from "@/lib/utils";
import { EventCard } from "./event-card";
import { EVENTS_PATH } from "./format";

// The body of /events (inside its <Suspense>): Upcoming, soonest first, then
// Past, newest first. The events come from the shared cache; the split reads
// the clock per request, after io().

const GRID = "grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2";

const count = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "event" : "events"}`;

function Section({
  id,
  title,
  events,
  nowMs,
  past = false,
}: {
  id: string;
  title: string;
  events: PublicEvent[];
  nowMs: number;
  past?: boolean;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(past && "border-t border-rule pt-8 sm:pt-10 lg:pt-12")}
    >
      <div className="mb-4 flex items-baseline justify-between gap-4 sm:mb-6">
        <h2 id={id} className={cn(H2, past && "text-ink-2")}>
          {title}
        </h2>
        <span className={cn(META, TABULAR)}>{count(events.length)}</span>
      </div>
      <ul className={GRID}>
        {events.map((e) => (
          <li key={e.id}>
            <EventCard event={e} nowMs={nowMs} past={past} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function EventList() {
  await io();
  const result = await getPublishedEvents();
  const nowMs = Date.now();

  if (!result.ok) {
    return (
      <div role="alert">
        <EmptyState
          title="Couldn't load events"
          message="Try again in a moment."
          action={
            <a href={EVENTS_PATH} className={buttonClass({ variant: "secondary" })}>
              Try again
            </a>
          }
        />
      </div>
    );
  }

  const { upcoming, past } = splitEvents(result.events, nowMs);
  return (
    // SECTION_RHYTHM on both sides of the Past rule, so it sits mid-gap.
    <div className="flex flex-col gap-8 sm:gap-10 lg:gap-12">
      {upcoming.length > 0 ? (
        <Section id="events-upcoming" title="Upcoming" events={upcoming} nowMs={nowMs} />
      ) : (
        <section aria-labelledby="events-upcoming">
          <h2 id="events-upcoming" className={cn(H2, "mb-4 sm:mb-6")}>
            Upcoming
          </h2>
          <EmptyState
            message="New events appear here when announced."
            action={
              <Link href="/startups" className={buttonClass({ variant: "secondary" })}>
                Browse startups
              </Link>
            }
          />
        </section>
      )}
      {past.length > 0 && <Section id="events-past" title="Past" events={past} nowMs={nowMs} past />}
    </div>
  );
}

/** One card's geometry: kind and status, title, date and place, facts line. */
function SkeletonEventCard() {
  return (
    <div className="flex h-full flex-col rounded-paper border border-rule-strong bg-paper-board p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-4 w-20" />
        <Skeleton radius="paper" className="h-[22px] w-32" />
      </div>
      <Skeleton className="mt-3 h-6 w-3/4" />
      {/* Two 20px text lines (date, place). */}
      <div className="mt-2">
        <Skeleton className="my-[3px] h-3.5 w-2/3" />
        <Skeleton className="my-[3px] h-3.5 w-2/5" />
      </div>
      <div className="mt-auto pt-4">
        <div className="border-t border-rule pt-3">
          <Skeleton className="h-4 w-1/2" />
        </div>
      </div>
    </div>
  );
}

/** The list's geometry while it loads: the Upcoming heading row and two card rows. */
export function EventListSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading events…</span>
      <div className="mb-4 flex items-baseline justify-between gap-4 sm:mb-6">
        <Skeleton className="h-7 w-32 sm:h-[30px]" />
        <Skeleton className="h-4 w-16" />
      </div>
      <div className={GRID}>
        {[0, 1, 2, 3].map((i) => (
          <SkeletonEventCard key={i} />
        ))}
      </div>
    </div>
  );
}
