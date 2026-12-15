import { CalendarDays, ClipboardList, FilePen, Flag, ScrollText } from "lucide-react";
import Link from "next/link";
import { ADMIN_PATHS } from "@/components/admin/admin-shell";
import { BIG_NUMBER, FOCUS, H2, LINK } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// The admin overview's counts: one board-stock frame divided into four cells
// by hairlines (like the dashboard tiles), each a link to its section with a
// big dot-matrix number. Then a short list of what admins can do.

type Count = { value: number; capped: boolean } | null;

export type OverviewCounts = {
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
  /** One line under the number. */
  note: (n: number) => string;
};

const formatCount = (c: NonNullable<Count>) => `${c.value.toLocaleString("en-US")}${c.capped ? "+" : ""}`;

function CountCell({ cell }: { cell: Cell }) {
  const Icon = cell.icon;
  const n = cell.count?.value ?? 0;
  const attention = cell.count !== null && n > 0;
  return (
    <li className="border-b border-r border-rule-strong">
      <Link
        href={cell.href}
        className={cn(
          "group flex min-h-[168px] flex-col gap-3 p-5 transition-colors duration-120 ease-out hover:bg-paper-sheet active:bg-paper-wash",
          FOCUS,
          "focus-visible:-outline-offset-4",
        )}
      >
        <span className="flex items-center gap-2 text-[15px] font-semibold leading-5 text-ink decoration-1 underline-offset-[3px] group-hover:underline">
          <Icon aria-hidden className="size-5 shrink-0 text-ink-2" strokeWidth={1.5} />
          {cell.label}
        </span>
        <span className={cn(BIG_NUMBER, "mt-auto")}>{cell.count ? formatCount(cell.count) : "–"}</span>
        <span className="flex items-center gap-2 font-mono text-xs leading-4 text-ink-2">
          <span
            aria-hidden="true"
            className={cn("h-1.5 w-1.5 shrink-0 rounded-full", attention ? "bg-gold" : "ring-1 ring-inset ring-rule-strong")}
          />
          {cell.count ? cell.note(n) : "Couldn't count. Reload to try again."}
        </span>
      </Link>
    </li>
  );
}

export function OverviewTiles({ counts }: { counts: OverviewCounts }) {
  const cells: Cell[] = [
    {
      href: ADMIN_PATHS.moderation,
      icon: Flag,
      label: "Open reports",
      count: counts.reports,
      note: (n) => (n === 0 ? "Nothing to review" : "Waiting for a decision"),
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
      note: (n) => (n === 0 ? "None waiting" : "Not claimed by a founder yet"),
    },
  ];

  return (
    <div className="space-y-10 sm:space-y-12">
      <section aria-label="What needs attention">
        <div className="overflow-hidden rounded-paper border border-rule-strong bg-paper-board">
          <ul className="-mb-px -mr-px grid sm:grid-cols-2 lg:grid-cols-4">
            {cells.map((cell) => (
              <CountCell key={cell.label} cell={cell} />
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="admin-can" className="max-w-[66ch]">
        <h2 id="admin-can" className={H2}>
          What admins can do
        </h2>
        <ul className="mt-4 space-y-3 text-[15px] leading-[22px] text-ink-2">
          <li>
            <Link href={ADMIN_PATHS.events} className={cn(LINK, "font-semibold")}>
              Events
            </Link>
            : create Demo Days, VC Dinners, panels and site visits with their own questions, open applications, score
            and note each one with the other admins, set statuses and export the list.
          </li>
          <li>
            <Link href={ADMIN_PATHS.drafts} className={cn(LINK, "font-semibold")}>
              Draft dossiers
            </Link>
            : start a startup&apos;s dossier and send its founder a one-time claim link. Claiming creates the startup,
            unlisted, so the founder reviews it before it goes public.
          </li>
          <li>
            <Link href={ADMIN_PATHS.moderation} className={cn(LINK, "font-semibold")}>
              Moderation
            </Link>
            : read what members report, dismiss a report, or hide a startup or an update. Hidden content stays visible to
            its team, marked as hidden, until you restore it.
          </li>
          <li>
            <Link href={ADMIN_PATHS.audit} className={cn(LINK, "inline-flex items-center gap-1.5 font-semibold")}>
              <ScrollText aria-hidden="true" className="size-4" strokeWidth={1.5} />
              Audit log
            </Link>
            : every admin change, and every read of reports, applications and emails, is recorded with who did it and
            when.
          </li>
        </ul>
        <p className="mt-6 text-sm leading-5 text-ink-3">
          Admin access is set in the database by the club, never from the app. Contact details appear only where a task
          needs them.
        </p>
      </section>
    </div>
  );
}
