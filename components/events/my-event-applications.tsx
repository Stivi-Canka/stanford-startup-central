import Link from "next/link";
import { StatusTag } from "@/components/paper/marks";
import { RelativeTime } from "@/components/paper/relative-time";
import { H3, LINK, META } from "@/components/paper/tokens";
import { eventApplicationStatusLabel } from "@/lib/events";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { asRoleLabel, eventStatusTone } from "./application-status";
import { eventHref } from "./format";

// The viewer's event applications on their dashboard (students on
// Opportunities, investors on Discover, founders on the Inbox), newest first,
// with the status the club set: their own (RLS shows applicants only their own
// rows) merged with their startup's founder applications, which a teammate may
// have sent (public.startup_event_applications(), status only, never who sent
// it). Startup rows read "Your startup", the rest name the role. Rendered
// inside a <Suspense>; null when there are none.

const LIMIT = 50;

type Row = {
  id: string;
  eventId: string;
  eventTitle: string;
  /** A founder application: the startup's, whoever on the team sent it. */
  forStartup: boolean;
  asRole: string;
  status: string;
  createdAt: string;
};

function Heading() {
  return (
    <h2 id="my-event-applications-title" className={H3}>
      Your event applications
    </h2>
  );
}

export async function MyEventApplications({ viewerId }: { viewerId: string }) {
  const supabase = await createClient();
  const [own, team] = await Promise.all([
    supabase
      .from("event_applications")
      .select("id, event_id, event_title, as_role, status, created_at")
      .eq("applicant_id", viewerId)
      .order("created_at", { ascending: false })
      .limit(LIMIT),
    supabase.rpc("startup_event_applications"),
  ]);
  if (own.error || team.error) {
    if (own.error) console.error("Loading event applications failed:", own.error.code, own.error.message);
    if (team.error) console.error("Loading the startup's event applications failed:", team.error.code, team.error.message);
    return (
      <section aria-labelledby="my-event-applications-title">
        <Heading />
        <p role="alert" className="mt-2 text-[15px] leading-[22px] text-ink-2">
          Couldn&apos;t load your event applications. Reload the page to try again.
        </p>
      </section>
    );
  }

  const rows = new Map<string, Row>();
  for (const a of own.data ?? []) {
    rows.set(a.id, {
      id: a.id,
      eventId: a.event_id,
      eventTitle: a.event_title,
      forStartup: a.as_role === "founder",
      asRole: a.as_role,
      status: a.status,
      createdAt: a.created_at,
    });
  }
  for (const a of team.data ?? []) {
    if (rows.has(a.application_id)) continue;
    rows.set(a.application_id, {
      id: a.application_id,
      eventId: a.event_id,
      eventTitle: a.event_title,
      forStartup: true,
      asRole: "founder",
      status: a.status,
      createdAt: a.created_at,
    });
  }
  const list = [...rows.values()]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, LIMIT);
  if (list.length === 0) return null;

  return (
    <section aria-labelledby="my-event-applications-title">
      <Heading />
      <ul className="mt-3 divide-y divide-rule border-y border-rule">
        {list.map((a) => (
          <li key={a.id} className="flex flex-wrap items-start gap-3 py-4">
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-5 [overflow-wrap:anywhere]">
                <Link href={eventHref(a.eventId)} className={LINK}>
                  {a.eventTitle.trim() || "Event"}
                </Link>
              </p>
              <p className={cn(META, "mt-1")}>
                {a.forStartup ? "Your startup applied" : `Applied as ${asRoleLabel(a.asRole).toLowerCase()}`},{" "}
                <RelativeTime date={a.createdAt} />
              </p>
            </div>
            <StatusTag tone={eventStatusTone(a.status)}>{eventApplicationStatusLabel(a.status)}</StatusTag>
          </li>
        ))}
      </ul>
    </section>
  );
}
