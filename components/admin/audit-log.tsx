import { EmptyState } from "@/components/paper/empty";
import { META } from "@/components/paper/tokens";
import type { Json } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

// The audit log's rows (/admin/audit), newest first: when, who (only "You" or
// a short id: other admins' names aren't readable under RLS), what, on what,
// and the compact details the database recorded (never content).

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

/** The details as one line of JSON, or null when there's nothing to show. */
function compactDetails(details: Json): string | null {
  if (details === null || details === undefined) return null;
  if (typeof details === "object" && !Array.isArray(details) && Object.keys(details).length === 0) return null;
  const text = JSON.stringify(details);
  return text.length > 300 ? `${text.slice(0, 299)}…` : text;
}

export function AuditLog({ rows, adminId, filtered }: { rows: AuditRow[]; adminId: string; filtered: boolean }) {
  if (rows.length === 0) {
    return (
      <EmptyState
        title={filtered ? "Nothing matches this filter" : "Nothing recorded yet"}
        message={filtered ? "Try another filter, or show everything." : "Admin changes and reads show up here."}
      />
    );
  }
  return (
    <ol className="border-t border-rule">
      {rows.map((row) => {
        const details = compactDetails(row.details);
        const actor = row.actor_id === null ? "Deleted account" : row.actor_id === adminId ? "You" : shortId(row.actor_id);
        return (
          <li
            key={row.id}
            className="grid gap-1.5 border-b border-rule py-4 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-6"
          >
            <p className={cn(META, "tabular-nums sm:pt-0.5")}>
              <time dateTime={row.created_at}>{TIME.format(new Date(row.created_at))}</time>
            </p>
            <div className="min-w-0">
              <p className="break-words text-[15px] font-semibold leading-[22px] text-ink">{row.action}</p>
              <dl className={cn(META, "mt-1 flex flex-wrap gap-x-4 gap-y-1")}>
                <div className="flex gap-1.5">
                  <dt>By</dt>
                  <dd className={row.actor_id === adminId ? "text-ink-2" : undefined}>
                    {row.actor_id && row.actor_id !== adminId ? <span title={row.actor_id}>{actor}</span> : actor}
                  </dd>
                </div>
                {row.target_kind && (
                  <div className="flex gap-1.5">
                    <dt>On</dt>
                    <dd>{row.target_kind}</dd>
                  </div>
                )}
                {row.target_id && (
                  <div className="flex gap-1.5">
                    <dt>Id</dt>
                    <dd title={row.target_id}>{shortId(row.target_id)}</dd>
                  </div>
                )}
              </dl>
              {details && (
                <p className="mt-2 break-all rounded-paper bg-paper-wash px-2 py-1 font-mono text-xs leading-5 text-ink-2">
                  {details}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
