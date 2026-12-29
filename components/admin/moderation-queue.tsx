"use client";

import { EyeOff, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";
import { moderateReport, type ModerationDecision } from "@/app/actions/admin-moderation";
import { AdminPagination, clampPage, MODERATION_HEADING_ID, TABLE, TABLE_SHELL, TBODY, TD, TH, THEAD, TR, PHONE_ONLY } from "@/components/admin/admin-table";
import { Button, buttonClass } from "@/components/paper/button";
import { PaperDialog } from "@/components/paper/dialog";
import { EmptyState } from "@/components/paper/empty";
import { StatusTag, type StatusTagTone } from "@/components/paper/marks";
import { RelativeTime } from "@/components/paper/relative-time";
import { useFocusHandoff } from "@/components/paper/removable-item";
import { useToast } from "@/components/paper/toast";
import { H3, LINK, META, SMALL, TABULAR } from "@/components/paper/tokens";
import { REPORT_REASONS } from "@/lib/intros";
import { reach } from "@/lib/reach";
import { startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The moderation queue (/admin/moderation): unified operations table with
// StatusTag statuses, pagination, plain-text target previews, and confirmation
// dialog for hiding startups or updates.

const PAGE_SIZE = 25;

export type ReportItem = {
  id: string;
  targetKind: string;
  reason: string;
  note: string | null;
  status: string;
  createdAt: string;
  /** Reports on the same target, this one included. */
  sameTarget: number;
  startup: { name: string; slug: string; listed: boolean; hidden: boolean } | null;
  update: { title: string; body: string; hidden: boolean } | null;
  intro: { kind: string; note: string | null } | null;
};

const TARGET_LABEL: Record<string, string> = {
  startup: "Startup",
  update: "Update",
  intro_request: "Intro request",
};

const STATUS: Record<string, { label: string; tone: StatusTagTone }> = {
  open: { label: "Open", tone: "default" },
  dismissed: { label: "Dismissed", tone: "muted" },
  actioned: { label: "Hidden", tone: "ink" },
};

const reasonLabel = (reason: string) => REPORT_REASONS.find((r) => r.value === reason)?.title ?? "Other";

type HideDecision = "hide_startup" | "hide_update";

const SUCCESS: Record<ModerationDecision, string> = {
  dismiss: "Report dismissed",
  hide_startup: "Startup hidden",
  hide_update: "Update hidden",
  restore_startup: "Startup restored",
  restore_update: "Update restored",
};

function StartupState({ startup }: { startup: NonNullable<ReportItem["startup"]> }) {
  if (startup.hidden) return <StatusTag tone="danger">Hidden</StatusTag>;
  return startup.listed ? <StatusTag tone="ok">Listed</StatusTag> : <StatusTag tone="muted">Unlisted</StatusTag>;
}

function StartupName({ startup }: { startup: NonNullable<ReportItem["startup"]> }) {
  const name = startup.name.trim() || "Untitled startup";
  if (startup.listed && !startup.hidden && startup.slug) {
    return (
      <Link href={startupHref(startup.slug)} className={cn(LINK, "font-semibold [overflow-wrap:anywhere]")}>
        {name}
      </Link>
    );
  }
  return <span className="font-semibold text-ink [overflow-wrap:anywhere]">{name}</span>;
}

/** What the report points at, as plain text inside the Target cell. */
function TargetCell({ report }: { report: ReportItem }) {
  const { startup, update, intro } = report;
  const kindTag = <StatusTag tone="default">{TARGET_LABEL[report.targetKind] ?? "Report"}</StatusTag>;

  if (report.targetKind === "intro_request") {
    if (!intro) {
      return (
        <div className="space-y-1">
          {kindTag}
          <p className="text-ink-3">Intro request deleted.</p>
        </div>
      );
    }
    return (
      <div className="min-w-[200px] space-y-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {kindTag}
          <span className={META}>{intro.kind === "interest" ? "Student interest" : "Investor intro"}</span>
        </div>
        {startup && (
          <p className="text-ink-2 [overflow-wrap:anywhere]">
            To <StartupName startup={startup} />
          </p>
        )}
        {intro.note && (
          <p className="line-clamp-3 whitespace-pre-line text-ink-2 [overflow-wrap:anywhere]">{intro.note}</p>
        )}
      </div>
    );
  }

  if (report.targetKind === "update") {
    if (!update) {
      return (
        <div className="space-y-1">
          {kindTag}
          <p className="text-ink-3">Update deleted.</p>
        </div>
      );
    }
    return (
      <div className="min-w-[220px] space-y-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {kindTag}
          {update.hidden && <StatusTag tone="danger">Hidden</StatusTag>}
        </div>
        <p className="font-semibold text-ink [overflow-wrap:anywhere]">{update.title}</p>
        <p className="line-clamp-3 whitespace-pre-line text-ink-2 [overflow-wrap:anywhere]">{update.body}</p>
        {startup && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-ink-2">
            <StartupName startup={startup} />
            <StartupState startup={startup} />
          </div>
        )}
      </div>
    );
  }

  if (!startup) {
    return (
      <div className="space-y-1">
        {kindTag}
        <p className="text-ink-3">Startup deleted.</p>
      </div>
    );
  }
  return (
    <div className="min-w-[180px] space-y-1">
      <div className="flex flex-wrap items-center gap-1.5">
        {kindTag}
        <StartupState startup={startup} />
      </div>
      <p>
        <StartupName startup={startup} />
      </p>
    </div>
  );
}

function ReportRow({ report }: { report: ReportItem }) {
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<HideDecision | null>(null);
  const titleId = useId();
  const rowRef = useRef<HTMLTableRowElement>(null);
  useFocusHandoff(rowRef, MODERATION_HEADING_ID);
  const status = STATUS[report.status] ?? STATUS.open;
  const { startup, update } = report;
  const startupName = startup?.name.trim() || "this startup";
  // What a button acts on, for screen readers: the rows all have the same buttons.
  const reported = report.targetKind === "update" ? `“${update?.title ?? "deleted update"}”` : startupName;

  const decide = (decision: ModerationDecision) => {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await reach(() => moderateReport({ reportId: report.id, decision, slug: startup?.slug ?? null }));
      setConfirming(null);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast({ message: SUCCESS[decision], tone: "ok" });
    });
  };

  const startupActions = startup !== null && (report.targetKind === "startup" || report.targetKind === "update");
  const updateActions = update !== null && report.targetKind === "update";

  return (
    <tr ref={rowRef} role="row" className={TR}>
      <td role="cell" className={TD}>
        <TargetCell report={report} />
      </td>
      <td role="cell" className={TD}>
        <div className="min-w-[160px] max-w-[320px] space-y-1">
          <p className="font-semibold text-ink">{reasonLabel(report.reason)}</p>
          {report.note && (
            <blockquote className="whitespace-pre-line border-l-2 border-rule-strong pl-2.5 text-ink-2 [overflow-wrap:anywhere]">
              {report.note}
            </blockquote>
          )}
          {report.sameTarget > 1 && (
            <p className={cn(META, TABULAR)}>Reported {report.sameTarget.toLocaleString("en-US")} times</p>
          )}
          {error && (
            <p role="alert" className={cn(SMALL, "pt-1 text-danger")}>
              {error}
            </p>
          )}
        </div>
      </td>
      <td role="cell" className={cn(TD, "whitespace-nowrap")}>
        <StatusTag tone={status.tone}>{status.label}</StatusTag>
      </td>
      <td role="cell" className={cn(TD, "whitespace-nowrap text-ink-2")}>
        <span className={cn(META, PHONE_ONLY)}>Reported </span>
        <RelativeTime date={report.createdAt} className={META} />
      </td>
      <td role="cell" className={cn(TD, "sm:text-right")}>
        <div className="inline-flex flex-wrap items-center sm:justify-end gap-1.5">
          {report.status === "open" && (
            <Button variant="secondary" size="xs" aria-disabled={pending || undefined} onClick={() => decide("dismiss")}>
              <X aria-hidden="true" strokeWidth={1.5} />
              Dismiss<span className="sr-only"> the report on {reported}</span>
            </Button>
          )}
          {updateActions &&
            (update.hidden ? (
              <Button variant="secondary" size="xs" aria-disabled={pending || undefined} onClick={() => decide("restore_update")}>
                <RotateCcw aria-hidden="true" strokeWidth={1.5} />
                Restore update<span className="sr-only"> {reported}</span>
              </Button>
            ) : (
              <Button variant="danger" size="xs" aria-disabled={pending || undefined} onClick={() => setConfirming("hide_update")}>
                <EyeOff aria-hidden="true" strokeWidth={1.5} />
                Hide update<span className="sr-only"> {reported}</span>
              </Button>
            ))}
          {startupActions &&
            (startup.hidden ? (
              <Button variant="secondary" size="xs" aria-disabled={pending || undefined} onClick={() => decide("restore_startup")}>
                <RotateCcw aria-hidden="true" strokeWidth={1.5} />
                Restore startup<span className="sr-only"> {startupName}</span>
              </Button>
            ) : (
              <Button variant="danger" size="xs" aria-disabled={pending || undefined} onClick={() => setConfirming("hide_startup")}>
                <EyeOff aria-hidden="true" strokeWidth={1.5} />
                Hide startup<span className="sr-only"> {startupName}</span>
              </Button>
            ))}
        </div>

        <PaperDialog open={confirming !== null} onClose={() => setConfirming(null)} busy={pending} labelledBy={titleId} size="sm">
          {confirming && (
            // The layout of the founder ConfirmDialog (action first, quiet
            // Cancel), kept local for the action's loading state.
            <div className="p-5 text-left sm:p-6">
              <h2 id={titleId} className={cn(H3, "pr-10 [overflow-wrap:anywhere] [text-wrap:balance]")}>
                {confirming === "hide_startup" ? `Hide ${startupName}?` : "Hide this update?"}
              </h2>
              <p className={cn(SMALL, "mt-2 text-ink-2")}>
                {confirming === "hide_startup"
                  ? "Leaves public pages until restored. The team can't relist or delete it."
                  : "Leaves the dossier and feeds until restored. The team still sees it."}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button variant="danger" loading={pending} loadingLabel="Hiding…" onClick={() => decide(confirming)}>
                  {confirming === "hide_startup" ? "Hide startup" : "Hide update"}
                </Button>
                <Button variant="quiet" onClick={() => setConfirming(null)} aria-disabled={pending || undefined}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </PaperDialog>
      </td>
    </tr>
  );
}

export function ModerationQueue({
  reports,
  includeClosed,
  page: requestedPage = 1,
}: {
  reports: ReportItem[];
  includeClosed: boolean;
  page?: number;
}) {
  const ordered = includeClosed
    ? [...reports.filter((r) => r.status === "open"), ...reports.filter((r) => r.status !== "open")]
    : reports.filter((r) => r.status === "open");

  const { page, totalPages, start, end } = clampPage(requestedPage, ordered.length, PAGE_SIZE);
  const pageRows = ordered.slice(start, end);

  const hrefForPage = (p: number) => {
    const sp = new URLSearchParams();
    if (includeClosed) sp.set("all", "1");
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `/admin/moderation?${qs}` : "/admin/moderation";
  };

  if (ordered.length === 0) {
    return (
      <EmptyState
        art="none"
        title={includeClosed ? "No reports yet" : "No open reports"}
        message={includeClosed ? "Member reports appear here." : "No reports are waiting for review."}
        action={
          <Link href={includeClosed ? "/admin" : "/admin/moderation?all=1"} className={buttonClass({ variant: "secondary", size: "sm" })}>
            {includeClosed ? "Back to overview" : "See all reports"}
          </Link>
        }
      />
    );
  }

  return (
    <>
      <div className={TABLE_SHELL}>
        <table role="table" className={TABLE}>
          <thead role="rowgroup" className={THEAD}>
            <tr role="row">
              <th role="columnheader" scope="col" className={TH}>
                Target
              </th>
              <th role="columnheader" scope="col" className={TH}>
                Reason
              </th>
              <th role="columnheader" scope="col" className={TH}>
                Status
              </th>
              <th role="columnheader" scope="col" className={TH}>
                Reported
              </th>
              <th role="columnheader" scope="col" className={cn(TH, "sm:text-right")}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup" className={TBODY}>
            {pageRows.map((report) => (
              <ReportRow key={report.id} report={report} />
            ))}
          </tbody>
        </table>
      </div>
      <AdminPagination
        page={page}
        totalPages={totalPages}
        totalItems={ordered.length}
        pageSize={PAGE_SIZE}
        hrefForPage={hrefForPage}
      />
    </>
  );
}
