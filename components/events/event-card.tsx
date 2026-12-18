import Link from "next/link";
import { Fragment } from "react";
import { StatusTag } from "@/components/paper/marks";
import { FOCUS_WITHIN, H3, LABEL, SMALL } from "@/components/paper/tokens";
import { applicationsOpen, eventEndMs, eventKindLabel, eventRolesLabel } from "@/lib/events";
import type { PublicEvent } from "@/lib/events-data";
import { cn } from "@/lib/utils";
import { eventHref, formatEventRange } from "./format";

/** "120 guests": under the event page's Capacity key, where the key says it's a limit. */
export const capacityLabel = (capacity: number) =>
  `${capacity.toLocaleString("en-US")} ${capacity === 1 ? "guest" : "guests"}`;

/** The roles an event accepts, lower case: ["founders", "students"]. */
const audienceParts = (roles: readonly string[]) =>
  eventRolesLabel(roles).toLowerCase().split(", ").filter(Boolean);

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "For founders and students". */
export function eventAudience(roles: readonly string[]): string {
  const parts = audienceParts(roles);
  if (parts.length === 0) return "";
  if (parts.length === 1) return `For ${parts[0]}`;
  return `For ${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/** "Founders, students and investors": the card's facts line and the event page's "Open to" value. */
export function eventAudienceList(roles: readonly string[]): string {
  const parts = audienceParts(roles);
  if (parts.length === 0) return "";
  if (parts.length === 1) return capitalize(parts[0]);
  return capitalize(`${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`);
}

/**
 * One event on /events (DESIGN.md §6.9b): the kind as a quiet mono label with
 * the status tag at the right, the name (the card's one stretched link), the
 * date and place, then one mono facts line (who it's for, capacity) under a
 * hairline rule. Hover, press and focus show on the card's edge, as on role
 * cards and folders.
 */
export function EventCard({ event, nowMs, past = false }: { event: PublicEvent; nowMs: number; past?: boolean }) {
  const open = applicationsOpen(event, nowMs);
  const happening = !past && Date.parse(event.starts_at) <= nowMs && nowMs <= eventEndMs(event);
  // Capacity is a cap, not a headcount: the unlabelled card line says so.
  const facts = [
    eventAudienceList(event.eligible_roles) || null,
    event.capacity ? `Up to ${capacityLabel(event.capacity)}` : null,
  ].filter((f): f is string => Boolean(f));

  return (
    <article
      className={cn(
        "relative flex h-full flex-col rounded-paper border p-4 transition-colors duration-120 ease-out active:border-ink has-[a:focus-visible]:border-ink sm:p-5",
        FOCUS_WITHIN,
        past ? "border-rule bg-paper-wash hover:border-rule-strong" : "border-rule-strong bg-paper-board hover:border-field",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <p className={cn(LABEL, "text-ink-3")}>{eventKindLabel(event.kind)}</p>
        {happening ? (
          <StatusTag tone="ok">Happening now</StatusTag>
        ) : (
          !past && <StatusTag tone={open ? "ok" : "muted"}>{open ? "Applications open" : "Applications closed"}</StatusTag>
        )}
      </div>

      <h3 className={cn(H3, "mt-3 text-balance [overflow-wrap:anywhere]", past && "text-ink-2")}>
        <Link
          href={eventHref(event.id)}
          className="after:absolute after:inset-0 after:rounded-paper focus-visible:outline-none"
        >
          {event.title}
        </Link>
      </h3>

      <p className={cn(SMALL, "mt-2 font-medium", past ? "text-ink-2" : "text-ink")}>
        {formatEventRange(event.starts_at, event.ends_at)}
      </p>
      {event.location && <p className={cn(SMALL, "text-ink-2 [overflow-wrap:anywhere]")}>{event.location}</p>}

      {/* One quiet line rather than icon rows (the role cards'). Lines break only between facts. */}
      {facts.length > 0 && (
        <div className="mt-auto pt-4">
          <p className={cn(LABEL, "border-t border-rule pt-3 text-ink-3")}>
            {facts.map((fact, i) => (
              <Fragment key={fact}>
                {i > 0 && " "}
                <span className="whitespace-nowrap">
                  {i > 0 && "· "}
                  {fact}
                </span>
              </Fragment>
            ))}
          </p>
        </div>
      )}
    </article>
  );
}
