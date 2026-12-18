import { StatusTag, type StatusTagTone } from "@/components/paper/marks";
import { RelativeTime } from "@/components/paper/relative-time";
import { H3, META, SMALL } from "@/components/paper/tokens";
import { eventApplicationStatusLabel } from "@/lib/events";
import { roleLabel, type Role } from "@/lib/profiles";
import { cn } from "@/lib/utils";

// The viewer's own application to an event, on the event page (server) and
// right after applying (the apply form), or their startup's (founders apply
// once per startup, so a teammate's application shows to the whole team,
// never saying which teammate sent it). No server-only imports.

export function eventStatusTone(status: string): StatusTagTone {
  if (status === "accepted") return "ok";
  if (status === "not_selected") return "muted";
  return "default";
}

// One line under the tag, never repeating it.
const STATUS_NOTES: Record<string, string> = {
  submitted: "Status updates appear here.",
  under_review: "The club team is reviewing it.",
  accepted: "The club team will follow up with details.",
  waitlisted: "This page updates if a spot opens.",
  not_selected: "Thanks for applying.",
};

/** "Founder" for a role value, or the value itself. */
export const asRoleLabel = (value: string) =>
  value === "founder" || value === "student" || value === "investor" ? roleLabel(value as Role) : value;

/** "Applied as a student" / "Applied as an investor": the same words on the event page and the dashboards. */
export const appliedAs = (asRole: string) =>
  `Applied as ${asRole === "investor" ? "an" : "a"} ${asRoleLabel(asRole).toLowerCase()}`;

export function EventApplicationStatusCard({
  asRole,
  status,
  createdAt,
  headingId,
  headingRef,
  forStartup = false,
}: {
  asRole: string;
  status: string;
  createdAt: string;
  headingId?: string;
  headingRef?: React.Ref<HTMLHeadingElement>;
  /** Worded for the viewer's startup: a founder application, possibly sent by a teammate. */
  forStartup?: boolean;
}) {
  return (
    <div className="rounded-paper border border-rule-strong bg-paper-board p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={headingId} ref={headingRef} tabIndex={headingRef ? -1 : undefined} className={cn(H3, "outline-none")}>
            {forStartup ? "Your startup's application" : "Your application"}
          </h3>
          <p className={cn(META, "mt-1")}>
            {forStartup ? (
              <RelativeTime date={createdAt} prefix="Applied" />
            ) : (
              <>
                {appliedAs(asRole)} ·{" "}
                <RelativeTime date={createdAt} />
              </>
            )}
          </p>
        </div>
        <StatusTag tone={eventStatusTone(status)}>{eventApplicationStatusLabel(status)}</StatusTag>
      </div>
      <p className={cn(SMALL, "mt-3 text-ink-2")}>{STATUS_NOTES[status] ?? STATUS_NOTES.submitted}</p>
    </div>
  );
}
