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

const STATUS_NOTES: Record<string, string> = {
  submitted: "The club team reviews applications and updates status here.",
  under_review: "The club team is reviewing your application.",
  accepted: "Accepted. The club team will follow up with details.",
  waitlisted: "On the waitlist; this page updates if a spot opens.",
  not_selected: "Not selected for this event.",
};

const STARTUP_STATUS_NOTES: Record<string, string> = {
  submitted: "The club team reviews applications and updates status here.",
  under_review: "The club team is reviewing your startup's application.",
  accepted: "Accepted. The club team will follow up with details.",
  waitlisted: "On the waitlist; this page updates if a spot opens.",
  not_selected: "Not selected for this event.",
};

/** "Founder" for a role value, or the value itself. */
export const asRoleLabel = (value: string) =>
  value === "founder" || value === "student" || value === "investor" ? roleLabel(value as Role) : value;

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
  const notes = forStartup ? STARTUP_STATUS_NOTES : STATUS_NOTES;
  return (
    <div className="rounded-paper border border-rule-strong bg-paper-board p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={headingId} ref={headingRef} tabIndex={headingRef ? -1 : undefined} className={cn(H3, "outline-none")}>
            {forStartup
              ? "Your startup applied"
              : `You applied as ${asRole === "investor" ? "an" : "a"} ${asRoleLabel(asRole).toLowerCase()}`}
          </h3>
          <p className={cn(META, "mt-1")}>
            <RelativeTime date={createdAt} prefix="Applied" />
          </p>
        </div>
        <StatusTag tone={eventStatusTone(status)}>{eventApplicationStatusLabel(status)}</StatusTag>
      </div>
      <p className={cn(SMALL, "mt-3 text-ink-2")}>{notes[status] ?? notes.submitted}</p>
    </div>
  );
}
