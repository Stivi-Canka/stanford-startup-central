import { io } from "next/cache";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { Skeleton } from "@/components/paper/skeleton";
import { H2 } from "@/components/paper/tokens";
import { getPublishedEvents, splitEvents, type PublicEvent } from "@/lib/events-data";
import { cn } from "@/lib/utils";
import { EventCard } from "./event-card";
import { EVENTS_PATH } from "./format";

// The body of /events (inside its <Suspense>): Upcoming, soonest first, then
// Past, newest first. The events come from the shared cache; the split reads
// the clock per request, after io().

const GRID = "grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2";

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
    <section aria-labelledby={id}>
      <h2 id={id} className={cn(H2, "mb-4 sm:mb-6")}>
        {title}
      </h2>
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
          message="Check your connection, then try again."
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
    <div className="space-y-12 sm:space-y-14">
      {upcoming.length > 0 ? (
        <Section id="events-upcoming" title="Upcoming" events={upcoming} nowMs={nowMs} />
      ) : (
        <section aria-labelledby="events-upcoming">
          <h2 id="events-upcoming" className={cn(H2, "mb-4 sm:mb-6")}>
            Upcoming
          </h2>
          <EmptyState
            message="No upcoming events right now. Demo Days, VC dinners, panels and site visits show up here once they're announced."
          />
        </section>
      )}
      {past.length > 0 && <Section id="events-past" title="Past" events={past} nowMs={nowMs} past />}
    </div>
  );
}

/** The list's geometry while it loads: a heading and two card rows. */
export function EventListSkeleton() {
  return (
    <div role="status" aria-label="Loading events">
      <Skeleton className="mb-4 h-7 w-32 sm:mb-6" />
      <div className={GRID}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} radius="paper" tone="back" className="h-[188px] w-full" />
        ))}
      </div>
    </div>
  );
}
