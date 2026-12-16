import { CalendarDays, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { StatusTag } from "@/components/paper/marks";
import { FOCUS, H3, TABULAR } from "@/components/paper/tokens";
import { applicationsOpen, eventEndMs, eventKindLabel, eventRolesLabel } from "@/lib/events";
import type { PublicEvent } from "@/lib/events-data";
import { cn } from "@/lib/utils";
import { eventHref, formatEventRange } from "./format";

/** "Up to 120 guests". */
export const capacityLabel = (capacity: number) =>
  `Up to ${capacity.toLocaleString("en-US")} ${capacity === 1 ? "guest" : "guests"}`;

/** "For founders and students". */
export function eventAudience(roles: readonly string[]): string {
  const label = eventRolesLabel(roles).toLowerCase();
  const parts = label.split(", ").filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return `For ${parts[0]}`;
  return `For ${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/**
 * One event on /events (DESIGN.md §6.9b):
 * - Kind and status in shared StatusTag (<= 13px mono)
 * - (1) Bold Schibsted H3 event name (single stretched card link)
 * - (2) Date & place
 * - (3) Eligibility & capacity below a hairline rule
 */
export function EventCard({ event, nowMs, past = false }: { event: PublicEvent; nowMs: number; past?: boolean }) {
  const open = applicationsOpen(event, nowMs);
  const happening = !past && Date.parse(event.starts_at) <= nowMs && nowMs <= eventEndMs(event);
  const audience = eventAudience(event.eligible_roles);
  const eligibilityLine = [audience, event.capacity ? capacityLabel(event.capacity).toLowerCase() : null]
    .filter(Boolean)
    .join(", ");
  const icon = "mt-0.5 size-4 shrink-0 text-ink-3";

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col rounded-paper border p-4 transition-colors duration-120 ease-out sm:p-5",
        past
          ? "border-rule bg-paper-wash hover:border-rule-strong hover:bg-paper-board"
          : "border-rule-strong bg-paper-board hover:border-ink",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusTag tone={past ? "muted" : "default"}>{eventKindLabel(event.kind)}</StatusTag>
        {happening ? (
          <StatusTag tone="ok">Happening now</StatusTag>
        ) : (
          !past && <StatusTag tone={open ? "ok" : "muted"}>{open ? "Applications open" : "Applications closed"}</StatusTag>
        )}
      </div>

      <h3 className={cn(H3, "mt-3 font-bold [overflow-wrap:anywhere]", past && "text-ink-2")}>
        <Link
          href={eventHref(event.id)}
          className={cn(
            "rounded-paper underline decoration-transparent underline-offset-[3px] transition-colors duration-120 ease-out after:absolute after:inset-0 after:rounded-paper group-hover:decoration-rule-strong",
            FOCUS,
          )}
        >
          {event.title}
        </Link>
      </h3>

      <ul className="mt-3 space-y-1.5">
        <li className={cn("flex items-start gap-2 text-sm leading-5", TABULAR, past ? "text-ink-2" : "font-medium text-ink")}>
          <CalendarDays aria-hidden="true" className={icon} strokeWidth={1.5} />
          <span className="min-w-0 [overflow-wrap:anywhere]">{formatEventRange(event.starts_at, event.ends_at)}</span>
        </li>
        {event.location && (
          <li className="flex items-start gap-2 text-sm leading-5 text-ink-2">
            <MapPin aria-hidden="true" className={icon} strokeWidth={1.5} />
            <span className="min-w-0 [overflow-wrap:anywhere]">{event.location}</span>
          </li>
        )}
      </ul>

      {eligibilityLine && (
        <div className="mt-auto pt-4">
          <p className={cn("flex items-start gap-2 border-t border-rule pt-3 text-sm leading-5 text-ink-3", TABULAR)}>
            <Users aria-hidden="true" className={icon} strokeWidth={1.5} />
            <span className="min-w-0">{eligibilityLine}</span>
          </p>
        </div>
      )}
    </article>
  );
}
