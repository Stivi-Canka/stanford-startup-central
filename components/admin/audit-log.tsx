import Link from "next/link";
import { TABLE, TABLE_SHELL, TBODY, TD, TH, THEAD, TR } from "@/components/admin/admin-table";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { StatusTag } from "@/components/paper/marks";
import { META, TABULAR } from "@/components/paper/tokens";
import type { Json } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

// The audit log table (/admin/audit and /admin overview), newest first:
// when, what (in plain words; the recorded action is the tooltip), actor ("You"
// or short id), target kind/id, and the details as one line.

export type AuditRow = {
  id: number;
  actor_id: string | null;
  action: string;
  target_kind: string | null;
  target_id: string | null;
  details: Json;
  created_at: string;
};

// Timestamps are formatted from the stored value (no clock read), in the club's time zone.
const TIME = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
  timeZone: "America/Los_Angeles",
  timeZoneName: "short",
});

const shortId = (id: string) => id.slice(0, 8);

const TABLES: Record<string, { label: string; one: string }> = {
  events: { label: "Event", one: "an event" },
  event_applications: { label: "Application", one: "an application" },
  event_application_reviews: { label: "Review", one: "a review" },
  startup_drafts: { label: "Draft dossier", one: "a draft dossier" },
  reports: { label: "Report", one: "a report" },
  investor_applications: { label: "Investor", one: "an investor application" },
  accounts: { label: "Account", one: "an account" },
};
const WRITES: Record<string, string> = { insert: "Added", update: "Changed", delete: "Deleted", claim: "Claimed" };
const READS: Record<string, string> = { view: "Viewed", read: "Read", export: "Exported" };
const PEOPLE: Record<string, string> = {
  "approve investor": "Approved an investor",
  "decline investor": "Declined an investor",
  "look up account": "Looked up an account",
  "reset two-factor": "Reset two-factor",
};
const DECISIONS: Record<string, string> = {
  dismiss: "Dismissed a report",
  hide_startup: "Hid a startup",
  restore_startup: "Restored a startup",
  hide_update: "Hid an update",
  restore_update: "Restored an update",
};

/** "insert startup_drafts" as "Added a draft dossier". An action it doesn't know shows as recorded. */
function actionLabel(action: string): string {
  const [verb, ...rest] = action.split(" ");
  const object = rest.join(" ");
  if (PEOPLE[action]) return PEOPLE[action];
  if (verb === "moderate") return DECISIONS[object] ?? action;
  if (WRITES[verb]) return `${WRITES[verb]} ${TABLES[object]?.one ?? object}`;
  return READS[verb] ? `${READS[verb]} ${object}` : action;
}

const words = (key: string) => key.replaceAll("_", " ");

/** The details as "status: accepted, changed: status", or null when there's nothing to show. */
function compactDetails(details: Json): string | null {
  if (details === null || typeof details !== "object" || Array.isArray(details)) return null;
  const parts = Object.entries(details).filter(([, value]) => value !== null).map(([key, value]) => {
    const text = Array.isArray(value)
      ? value.map((v) => words(String(v))).join(", ")
      : typeof value === "boolean"
        ? value ? "yes" : "no"
        : typeof value === "object"
          ? JSON.stringify(value)
          : words(String(value));
    return `${words(key)}: ${text}`;
  });
  if (parts.length === 0) return null;
  const text = parts.join("; ");
  return text.length > 240 ? `${text.slice(0, 239)}…` : text;
}

export function AuditLog({
  rows,
  adminId,
  filtered,
  compact = false,
}: {
  rows: AuditRow[];
  adminId: string;
  filtered: boolean;
  /** Compact overview mode hides the details column when narrow. */
  compact?: boolean;
}) {
  if (rows.length === 0) {
    return (
      <EmptyState
        art="none"
        title={filtered ? "No matching entries" : "No activity recorded"}
        message={filtered ? "No entries match this filter." : "Admin changes and data reads appear here."}
        action={
          filtered && (
            <Link href="/admin/audit" className={buttonClass({ variant: "secondary", size: "sm" })}>
              View all entries
            </Link>
          )
        }
      />
    );
  }
  return (
    <div className={TABLE_SHELL}>
      <table role="table" className={TABLE}>
        <thead role="rowgroup" className={THEAD}>
          <tr role="row">
            <th role="columnheader" scope="col" className={TH}>
              Time
            </th>
            <th role="columnheader" scope="col" className={TH}>
              Action
            </th>
            <th role="columnheader" scope="col" className={TH}>
              Actor
            </th>
            <th role="columnheader" scope="col" className={TH}>
              Target
            </th>
            {!compact && (
              <th role="columnheader" scope="col" className={TH}>
                Details
              </th>
            )}
          </tr>
        </thead>
        <tbody role="rowgroup" className={TBODY}>
          {rows.map((row) => {
            const details = compactDetails(row.details);
            const actor =
              row.actor_id === null ? "Deleted account" : row.actor_id === adminId ? "You" : shortId(row.actor_id);
            return (
              <tr role="row" key={row.id} className={TR}>
                <td role="cell" className={cn(TD, "whitespace-nowrap")}>
                  <time dateTime={row.created_at} className={cn(META, TABULAR)}>
                    {TIME.format(new Date(row.created_at))}
                  </time>
                </td>
                <td role="cell" className={cn(TD, "font-medium text-ink max-sm:order-first")}>
                  <span title={row.action}>{actionLabel(row.action)}</span>
                </td>
                <td role="cell" className={cn(TD, "whitespace-nowrap")}>
                  {row.actor_id && row.actor_id !== adminId ? (
                    <span title={row.actor_id} className={META}>
                      {actor}
                    </span>
                  ) : (
                    <span className={row.actor_id === adminId ? "text-ink" : "text-ink-3"}>{actor}</span>
                  )}
                </td>
                <td role="cell" className={cn(TD, !row.target_kind && !row.target_id && "max-sm:hidden")}>
                  {row.target_kind || row.target_id ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {row.target_kind && (
                        <StatusTag tone="muted">{TABLES[row.target_kind]?.label ?? words(row.target_kind)}</StatusTag>
                      )}
                      {row.target_id && (
                        <span title={row.target_id} className={META}>
                          {shortId(row.target_id)}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="sr-only">None</span>
                  )}
                </td>
                {!compact && (
                  <td role="cell" className={cn(TD, "max-w-[320px]", !details && "max-sm:hidden")}>
                    {details ? (
                      <span className="text-ink-2 [overflow-wrap:anywhere]">{details}</span>
                    ) : (
                      <span className="sr-only">None</span>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
