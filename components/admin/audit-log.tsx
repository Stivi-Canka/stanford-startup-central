import { TABLE, TABLE_SHELL, TD, TH, THEAD, TR } from "@/components/admin/admin-table";
import { EmptyState } from "@/components/paper/empty";
import { StatusTag } from "@/components/paper/marks";
import { META, TABULAR } from "@/components/paper/tokens";
import type { Json } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

// The audit log table (/admin/audit and /admin overview), newest first:
// when, action, actor ("You" or short id), target kind/id, and compact JSON details.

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
        message={filtered ? "Try another filter or view all entries." : "Admin changes and data reads appear here."}
      />
    );
  }
  return (
    <div className={TABLE_SHELL}>
      <table className={TABLE}>
        <thead className={THEAD}>
          <tr>
            <th scope="col" className={TH}>
              Time
            </th>
            <th scope="col" className={TH}>
              Action
            </th>
            <th scope="col" className={TH}>
              Actor
            </th>
            <th scope="col" className={TH}>
              Target
            </th>
            {!compact && (
              <th scope="col" className={TH}>
                Details
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const details = compactDetails(row.details);
            const actor =
              row.actor_id === null ? "Deleted account" : row.actor_id === adminId ? "You" : shortId(row.actor_id);
            return (
              <tr key={row.id} className={TR}>
                <td className={cn(TD, "whitespace-nowrap")}>
                  <time dateTime={row.created_at} className={cn(META, TABULAR)}>
                    {TIME.format(new Date(row.created_at))}
                  </time>
                </td>
                <td className={cn(TD, "font-medium text-ink [overflow-wrap:anywhere]")}>{row.action}</td>
                <td className={cn(TD, "whitespace-nowrap")}>
                  {row.actor_id && row.actor_id !== adminId ? (
                    <span title={row.actor_id} className={META}>
                      {actor}
                    </span>
                  ) : (
                    <span className={row.actor_id === adminId ? "text-ink" : "text-ink-3"}>{actor}</span>
                  )}
                </td>
                <td className={TD}>
                  {row.target_kind || row.target_id ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {row.target_kind && <StatusTag tone="muted">{row.target_kind}</StatusTag>}
                      {row.target_id && (
                        <span title={row.target_id} className={META}>
                          {shortId(row.target_id)}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-ink-3">None</span>
                  )}
                </td>
                {!compact && (
                  <td className={cn(TD, "max-w-[320px]")}>
                    {details ? (
                      <code className="block break-all rounded-paper bg-paper-wash px-2 py-1 font-mono text-xs leading-4 text-ink-2">
                        {details}
                      </code>
                    ) : (
                      <span className="text-ink-3">None</span>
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
