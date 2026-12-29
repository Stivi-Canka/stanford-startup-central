import { BadgeCheck, CalendarDays, ClipboardList, FilePen, Flag, Plus } from "lucide-react";
import Link from "next/link";
import { ADMIN_PATHS } from "@/components/admin/admin-shell";
import { AuditLog, type AuditRow } from "@/components/admin/audit-log";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { BIG_NUMBER, FOCUS, H2, H3, SMALL, TABULAR } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// Admin overview: five real-count Schibsted Grotesk stat tiles, direct quick
// actions, and a compact table of the 10 most recent audit log entries.

type Count = { value: number; capped: boolean } | null;

export type OverviewCounts = {
  investors: Count;
  reports: Count;
  events: Count;
  applications: Count;
  drafts: Count;
};

type Cell = {
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean }>;
  label: string;
  count: Count;
  note: (n: number) => string;
};

const formatCount = (c: NonNullable<Count>) => `${c.value.toLocaleString("en-US")}${c.capped ? "+" : ""}`;

function CountCell({ cell }: { cell: Cell }) {
  const Icon = cell.icon;
  const n = cell.count?.value ?? 0;
  return (
    <li className="border-b border-r border-rule-strong max-lg:first:col-span-2">
      <Link
        href={cell.href}
        className={cn(
          "group flex min-h-[148px] flex-col gap-3 p-4 transition-colors sm:p-5 duration-120 ease-out hover:bg-paper-sheet active:bg-paper-wash",
          FOCUS,
          "focus-visible:-outline-offset-4",
        )}
      >
        <span className="flex items-center gap-2 text-sm font-semibold leading-5 text-ink decoration-1 underline-offset-[3px] group-hover:underline">
          <Icon aria-hidden className="size-4 shrink-0 text-ink-2 max-sm:hidden" strokeWidth={1.5} />
          {cell.label}
        </span>
        {cell.count !== null ? (
          <span className={cn(BIG_NUMBER, TABULAR, "mt-auto")}>{formatCount(cell.count)}</span>
        ) : (
          <span className={cn(H3, "mt-auto text-danger")}>Unavailable</span>
        )}
        <span className={cn(SMALL, "text-ink-2")}>
          {cell.count !== null ? cell.note(n) : "Reload to retry."}
        </span>
      </Link>
    </li>
  );
}

export function OverviewTiles({
  counts,
  recentActivity,
  recentError,
  adminId,
}: {
  counts: OverviewCounts;
  recentActivity: AuditRow[];
  recentError: boolean;
  adminId: string;
}) {
  const cells: Cell[] = [
    {
      href: ADMIN_PATHS.approvals,
      icon: BadgeCheck,
      label: "Investors to approve",
      count: counts.investors,
      note: (n) => (n === 0 ? "None waiting" : "Awaiting a decision"),
    },
    {
      href: ADMIN_PATHS.moderation,
      icon: Flag,
      label: "Open reports",
      count: counts.reports,
      note: (n) => (n === 0 ? "None open" : "Awaiting a decision"),
    },
    {
      href: ADMIN_PATHS.events,
      icon: CalendarDays,
      label: "Upcoming events",
      count: counts.events,
      note: (n) => (n === 0 ? "None scheduled" : "Published or draft"),
    },
    {
      href: ADMIN_PATHS.events,
      icon: ClipboardList,
      label: "New applications",
      count: counts.applications,
      note: (n) => (n === 0 ? "All reviewed" : "Awaiting review"),
    },
    {
      href: ADMIN_PATHS.drafts,
      icon: FilePen,
      label: "Unclaimed drafts",
      count: counts.drafts,
      note: (n) => (n === 0 ? "None waiting" : "Awaiting a claim"),
    },
  ];

  return (
    <div className="space-y-10 sm:space-y-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className={H2}>Operations</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/events/new" className={buttonClass({ size: "sm" })}>
            <Plus aria-hidden="true" strokeWidth={1.5} />
            New event
          </Link>
          <Link href="/admin/drafts#new-draft" className={buttonClass({ variant: "secondary", size: "sm" })}>
            <FilePen aria-hidden="true" strokeWidth={1.5} />
            New draft dossier
          </Link>
        </div>
      </div>

      <section aria-label="Operations summary">
        <div className="overflow-hidden rounded-paper border border-rule-strong bg-paper-board">
          <ul className="-mb-px -mr-px grid grid-cols-2 lg:grid-cols-5">
            {cells.map((cell) => (
              <CountCell key={cell.label} cell={cell} />
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="recent-activity">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 id="recent-activity" className={H2}>
            Recent activity
          </h2>
          <Link href={ADMIN_PATHS.audit} className={buttonClass({ variant: "secondary", size: "xs" })}>
            View audit log
          </Link>
        </div>
        {recentError ? (
          <EmptyState art="none" title="Activity unavailable" message="Reload the page to try again." />
        ) : (
          <AuditLog rows={recentActivity} adminId={adminId} filtered={false} compact />
        )}
      </section>
    </div>
  );
}
