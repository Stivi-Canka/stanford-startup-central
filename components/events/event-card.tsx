import { CalendarDays, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { PaperTag } from "@/components/paper/marks";
import { FOCUS, META } from "@/components/paper/tokens";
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
 * One event on /events: its kind, the title (the card's single link, stretched
 * over the card), when and where, who it's for, capacity, and whether
 * applications are open, or "Happening now" once it has started and until
 * eventEndMs. Past events drop the tag.
 */
export function EventCard({ event, nowMs, past = false }: { event: PublicEvent; nowMs: number; past?: boolean }) {
  const open = applicationsOpen(event, nowMs);
  const happening = !past && Date.parse(event.starts_at) <= nowMs && nowMs <= eventEndMs(event);
  const audience = eventAudience(event.eligible_roles);
  const row = "flex items-start gap-2 text-sm leading-5 text-ink-2";
  const icon = "mt-0.5 size-4 shrink-0 text-ink-3";

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col rounded-paper border bg-paper-board p-4 transition-colors duration-120 ease-out hover:border-ink-2 sm:p-5",
        past ? "border-rule" : "border-rule-strong",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={META}>{eventKindLabel(event.kind)}</p>
        {happening ? (
          <PaperTag tone="ok">Happening now</PaperTag>
        ) : (
          !past && <PaperTag tone={open ? "ok" : "muted"}>{open ? "Applications open" : "Applications closed"}</PaperTag>
        )}
      </div>

      <h3 className="mt-3 text-lg font-semibold leading-6 tracking-[-0.01em] text-ink [overflow-wrap:anywhere]">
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
        <li className={row}>
          <CalendarDays aria-hidden="true" className={icon} strokeWidth={1.5} />
          <span className="min-w-0 [overflow-wrap:anywhere]">{formatEventRange(event.starts_at, event.ends_at)}</span>
        </li>
        {event.location && (
          <li className={row}>
            <MapPin aria-hidden="true" className={icon} strokeWidth={1.5} />
            <span className="min-w-0 [overflow-wrap:anywhere]">{event.location}</span>
          </li>
        )}
        {(audience || event.capacity) && (
          <li className={row}>
            <Users aria-hidden="true" className={icon} strokeWidth={1.5} />
            <span className="min-w-0">
              {[audience, event.capacity ? capacityLabel(event.capacity).toLowerCase() : null]
                .filter(Boolean)
                .join(", ")}
            </span>
          </li>
        )}
      </ul>
    </article>
  );
}
