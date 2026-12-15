"use client";

import { EyeOff, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { moderateReport, type ModerationDecision } from "@/app/actions/admin-moderation";
import { buttonClass } from "@/components/paper/button";
import { PaperDialog } from "@/components/paper/dialog";
import { EmptyState } from "@/components/paper/empty";
import { PaperTag, type PaperTagTone } from "@/components/paper/marks";
import { RelativeTime } from "@/components/paper/relative-time";
import { useToast } from "@/components/paper/toast";
import { H2, H3, LABEL, LINK, META } from "@/components/paper/tokens";
import { REPORT_REASONS } from "@/lib/intros";
import { startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The moderation queue (/admin/moderation): one card per report with what it
// points at, rendered as plain text, and the decisions that apply to it.
// Hiding asks for confirmation first; every decision goes through
// moderateReport (admin_moderate), which checks the allowlist again.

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

const STATUS: Record<string, { label: string; tone: PaperTagTone }> = {
  open: { label: "Open", tone: "default" },
  dismissed: { label: "Dismissed", tone: "muted" },
  actioned: { label: "Action taken", tone: "ok" },
};

const reasonLabel = (reason: string) => REPORT_REASONS.find((r) => r.value === reason)?.title ?? "Something else";
const reportsOnThis = (n: number) => (n === 1 ? "1 report on this" : `${n.toLocaleString("en-US")} reports on this`);

type HideDecision = "hide_startup" | "hide_update";

const SUCCESS: Record<ModerationDecision, string> = {
  dismiss: "Report dismissed",
  hide_startup: "Startup hidden",
  hide_update: "Update hidden",
  restore_startup: "Startup restored. Its team can list it again.",
  restore_update: "Update restored",
};

function StartupState({ startup }: { startup: NonNullable<ReportItem["startup"]> }) {
  if (startup.hidden) return <PaperTag tone="danger">Hidden</PaperTag>;
  return startup.listed ? <PaperTag tone="ok">Listed</PaperTag> : <PaperTag tone="muted">Unlisted</PaperTag>;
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
  return <span className="font-semibold [overflow-wrap:anywhere]">{name}</span>;
}

/** What the report points at, as plain text. */
function Target({ report }: { report: ReportItem }) {
  const { startup, update, intro } = report;
  if (report.targetKind === "intro_request") {
    if (!intro) return <p className="text-sm leading-5 text-ink-2">The intro request was deleted.</p>;
    return (
      <div className="space-y-2">
        <p className={LABEL}>{intro.kind === "interest" ? "Interest from a student" : "Intro request from an investor"}</p>
        {startup && (
          <p className="min-w-0 text-sm leading-5 text-ink-2 [overflow-wrap:anywhere]">
            Sent to <StartupName startup={startup} />
          </p>
        )}
        {intro.note ? (
          <p className="whitespace-pre-line text-[15px] leading-[22px] text-ink [overflow-wrap:anywhere]">{intro.note}</p>
        ) : (
          <p className="text-sm leading-5 text-ink-3">No note.</p>
        )}
      </div>
    );
  }
  if (report.targetKind === "update") {
    if (!update) return <p className="text-sm leading-5 text-ink-2">The update was deleted.</p>;
    return (
      <div className="space-y-2">
        <p className="flex flex-wrap items-center gap-2">
          <span className={LABEL}>Update</span>
          {update.hidden && <PaperTag tone="danger">Hidden</PaperTag>}
        </p>
        <h3 className={cn(H3, "min-w-0 [overflow-wrap:anywhere]")}>{update.title}</h3>
        <p className="max-w-[66ch] whitespace-pre-line text-[15px] leading-[22px] text-ink [overflow-wrap:anywhere]">{update.body}</p>
        {startup && (
          <p className="flex flex-wrap items-center gap-2 pt-1 text-sm leading-5 text-ink-2">
            <span className="min-w-0 [overflow-wrap:anywhere]">
              Posted by <StartupName startup={startup} />
            </span>
            <StartupState startup={startup} />
          </p>
        )}
      </div>
    );
  }
  if (!startup) return <p className="text-sm leading-5 text-ink-2">The startup was deleted.</p>;
  return (
    <p className="flex min-w-0 flex-wrap items-center gap-2 text-[15px] leading-[22px]">
      <StartupName startup={startup} />
      <StartupState startup={startup} />
    </p>
  );
}

function ReportCard({ report }: { report: ReportItem }) {
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<HideDecision | null>(null);
  const titleId = useId();
  const status = STATUS[report.status] ?? STATUS.open;
  const { startup, update } = report;
  const startupName = startup?.name.trim() || "this startup";

  const decide = (decision: ModerationDecision) => {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await moderateReport({ reportId: report.id, decision, slug: startup?.slug ?? null });
      setConfirming(null);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      // The action revalidates /admin, so the queue re-renders with the new state.
      toast({ message: SUCCESS[decision], tone: "ok" });
    });
  };

  const startupActions = startup !== null && (report.targetKind === "startup" || report.targetKind === "update");
  const updateActions = update !== null && report.targetKind === "update";
  const quietDanger = buttonClass({ variant: "danger", size: "xs" });
  const secondary = buttonClass({ variant: "secondary", size: "xs" });

  return (
    <li className="rounded-paper border border-rule-strong bg-paper-sheet p-4 sm:p-5">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2">
            <PaperTag>{TARGET_LABEL[report.targetKind] ?? "Report"}</PaperTag>
            <span className="font-semibold leading-5 text-ink">{reasonLabel(report.reason)}</span>
          </p>
          <p className={cn(META, "mt-1.5 flex flex-wrap gap-x-3 gap-y-1")}>
            <RelativeTime date={report.createdAt} prefix="Reported" />
            <span>{reportsOnThis(report.sameTarget)}</span>
          </p>
        </div>
        <PaperTag tone={status.tone}>{status.label}</PaperTag>
      </div>

      {report.note && (
        <div className="mt-3">
          <p className={LABEL}>Reporter&apos;s note</p>
          <blockquote className="mt-1 whitespace-pre-line border-l-2 border-rule-strong pl-3 text-[15px] leading-[22px] text-ink [overflow-wrap:anywhere]">
            {report.note}
          </blockquote>
        </div>
      )}

      <div className="mt-4 rounded-paper border border-rule bg-paper-wash p-3 sm:p-4">
        <Target report={report} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {report.status === "open" && (
          <button type="button" aria-disabled={pending || undefined} onClick={() => decide("dismiss")} className={secondary}>
            <X aria-hidden="true" strokeWidth={1.5} />
            Dismiss
          </button>
        )}
        {updateActions &&
          (update.hidden ? (
            <button type="button" aria-disabled={pending || undefined} onClick={() => decide("restore_update")} className={secondary}>
              <RotateCcw aria-hidden="true" strokeWidth={1.5} />
              Restore update
            </button>
          ) : (
            <button
              type="button"
              aria-disabled={pending || undefined}
              onClick={() => setConfirming("hide_update")}
              className={quietDanger}
            >
              <EyeOff aria-hidden="true" strokeWidth={1.5} />
              Hide update
            </button>
          ))}
        {startupActions &&
          (startup.hidden ? (
            <button type="button" aria-disabled={pending || undefined} onClick={() => decide("restore_startup")} className={secondary}>
              <RotateCcw aria-hidden="true" strokeWidth={1.5} />
              Restore startup
            </button>
          ) : (
            <button
              type="button"
              aria-disabled={pending || undefined}
              onClick={() => setConfirming("hide_startup")}
              className={quietDanger}
            >
              <EyeOff aria-hidden="true" strokeWidth={1.5} />
              Hide startup
            </button>
          ))}
      </div>
      <p aria-live="polite" className={error ? "mt-2 text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>

      <PaperDialog open={confirming !== null} onClose={() => !pending && setConfirming(null)} labelledBy={titleId} size="sm">
        {confirming && (
          <div className="space-y-5 p-5 sm:p-8">
            <div className="min-w-0 pr-10">
              <h2 id={titleId} className={cn(H3, "[overflow-wrap:anywhere]")}>
                {confirming === "hide_startup" ? `Hide ${startupName}?` : "Hide this update?"}
              </h2>
              <p className="mt-1 text-[15px] leading-[22px] text-ink-2">
                {confirming === "hide_startup"
                  ? "It leaves the catalogue and its dossier stops being public. Its team keeps access but can't list it again or delete it until you restore it."
                  : "It disappears from the dossier and from feeds. The startup's team still sees it, marked as hidden, and can't delete it."}
              </p>
              <p className="mt-2 text-sm leading-5 text-ink-3">The report is marked as action taken. You can restore it later.</p>
            </div>
            <div className="flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirming(null)}
                disabled={pending}
                className={buttonClass({ variant: "secondary" })}
              >
                Cancel
              </button>
              <button
                type="button"
                aria-disabled={pending || undefined}
                onClick={() => decide(confirming)}
                className={buttonClass({ variant: "danger", loading: pending })}
              >
                {confirming === "hide_startup" ? "Hide startup" : "Hide update"}
              </button>
            </div>
          </div>
        )}
      </PaperDialog>
    </li>
  );
}

function ReportList({ reports }: { reports: ReportItem[] }) {
  return (
    <ul className="space-y-4">
      {reports.map((report) => (
        <ReportCard key={report.id} report={report} />
      ))}
    </ul>
  );
}

export function ModerationQueue({ reports, includeClosed }: { reports: ReportItem[]; includeClosed: boolean }) {
  const open = reports.filter((r) => r.status === "open");
  const closed = reports.filter((r) => r.status !== "open");

  if (reports.length === 0) {
    return (
      <EmptyState
        title={includeClosed ? "No reports yet" : "No open reports"}
        message={
          includeClosed
            ? "When members report a startup, an update or an intro request, it shows up here."
            : "Nothing is waiting for a decision. Closed reports are under All reports."
        }
      />
    );
  }

  if (!includeClosed) return <ReportList reports={open} />;

  return (
    <div className="space-y-10">
      <section aria-labelledby="reports-open">
        <h2 id="reports-open" className={cn(H2, "mb-4")}>
          Open <span className="font-mono text-base font-normal tabular-nums text-ink-3">{open.length}</span>
        </h2>
        {open.length > 0 ? (
          <ReportList reports={open} />
        ) : (
          <p className="text-[15px] leading-[22px] text-ink-2">Nothing is waiting for a decision.</p>
        )}
      </section>
      {closed.length > 0 && (
        <section aria-labelledby="reports-closed">
          <h2 id="reports-closed" className={cn(H2, "mb-4")}>
            Closed <span className="font-mono text-base font-normal tabular-nums text-ink-3">{closed.length}</span>
          </h2>
          <ReportList reports={closed} />
        </section>
      )}
    </div>
  );
}
