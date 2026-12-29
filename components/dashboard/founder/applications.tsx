"use client";

import { ArrowUpRight, Ban, Check, FileText, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { blockApplicant, getApplicationResumeUrl, setApplicationStatus, type ApplicantActionResult } from "@/app/actions/applicants";
import { buttonClass } from "@/components/paper/button";
import { LoadFailed } from "@/components/paper/load-failed";
import { StatusTag, VerifiedBadge } from "@/components/paper/marks";
import { Monogram } from "@/components/paper/monogram";
import { RelativeTime } from "@/components/paper/relative-time";
import { RemovableItem } from "@/components/paper/removable-item";
import { Select } from "@/components/paper/select";
import { useToast } from "@/components/paper/toast";
import { FOCUS, H3, LABEL, LINK, META, SMALL, TABULAR } from "@/components/paper/tokens";
import { safeHttpUrl } from "@/lib/intros";
import {
  availabilityCommitmentLabel,
  availabilityWhenLabel,
  studentAffiliationLabel,
  studentExpertiseLabel,
  workAuthorizationLabel,
  workLocationLabel,
} from "@/lib/profiles";
import { reach } from "@/lib/reach";
import { APPLICATION_STATUSES, applicationStatusLabel, type ApplicationStatus } from "@/lib/roles";
import { cn } from "@/lib/utils";
import type { InboxApplication } from "./applications-data";
import { ConfirmDialog } from "./confirm-dialog";
import { FOUNDER_ROLES_PATH } from "./states";

// Applications in the founder's Inbox, newest first. Each card shows the
// summary the database took when the student applied, a status control (New,
// Reviewing, Contacted, Not a fit) and, once contacted, the applicant's email.
// Work authorization and LinkedIn appear only when the applicant shared them.

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc" className={cn(LINK, "inline-flex items-center gap-1 text-sm")}>
      {children}
      <ArrowUpRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div className="grid grid-cols-[112px_1fr] gap-3 py-1 text-sm leading-5">
      <dt className={META}>{label}</dt>
      <dd className="min-w-0 text-ink [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

function statusTone(status: string) {
  return status === "contacted" ? "ok" : status === "not_a_fit" ? "muted" : "default";
}

const STATUS_DONE: Record<ApplicationStatus, string> = {
  new: "Moved back to New",
  reviewing: "Marked Reviewing",
  contacted: "Marked Contacted. Emails shared",
  not_a_fit: "Marked Not a fit",
};

function ApplicantSummary({ application }: { application: InboxApplication }) {
  const a = application.applicant;
  const studies = [studentAffiliationLabel(a.stanfordAffiliation), a.major, a.graduationYear ? `Class of ${a.graduationYear}` : null]
    .filter(Boolean)
    .join(", ");
  const availability = [availabilityWhenLabel(a.availabilityWhen), availabilityCommitmentLabel(a.availabilityCommitment)]
    .filter(Boolean)
    .join(", ");
  const linkedin = application.shareLinkedin ? safeHttpUrl(a.linkedinUrl) : null;
  const workAuthorization = application.shareWorkAuthorization ? workAuthorizationLabel(a.workAuthorization) : null;
  return (
    <dl>
      <Row label="Studies">{studies}</Row>
      <Row label="Headline">{a.headline}</Row>
      <Row label="Skills">{a.skills?.length ? a.skills.join(", ") : null}</Row>
      <Row label="Expertise">{a.expertise?.length ? a.expertise.map(studentExpertiseLabel).join(", ") : null}</Row>
      <Row label="Availability">{availability}</Row>
      <Row label="Work location">{workLocationLabel(a.workLocation)}</Row>
      <Row label="Work authorization">{workAuthorization}</Row>
      {linkedin && (
        <Row label="LinkedIn">
          <ExternalLink href={linkedin}>Profile</ExternalLink>
        </Row>
      )}
    </dl>
  );
}

function StatusControl({
  current,
  name,
  disabled,
  onChange,
}: {
  current: string;
  name: string;
  disabled: boolean;
  onChange: (status: ApplicationStatus) => void;
}) {
  const labelId = useId();
  return (
    <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 sm:w-auto">
      <span id={labelId} className={cn(LABEL, "basis-full sm:basis-auto")}>
        Status<span className="sr-only"> of {name}&apos;s application</span>
      </span>
      <div
        role="group"
        aria-labelledby={labelId}
        aria-busy={disabled || undefined}
        // Two even rows of two on phones (four segments don't fit one row in a
        // card), one row from 640px.
        className="grid w-full grid-cols-2 gap-0.5 rounded-control border border-rule-strong bg-paper-sheet p-0.5 sm:inline-flex sm:w-auto"
      >
        {APPLICATION_STATUSES.map((s) => {
          const selected = s.value === current;
          return (
            <button
              key={s.value}
              type="button"
              aria-pressed={selected}
              aria-disabled={disabled || undefined}
              onClick={() => {
                if (selected || disabled) return;
                onChange(s.value);
              }}
              className={cn(
                FOCUS,
                "inline-flex h-8 items-center justify-center gap-1.5 rounded-[4px] px-2.5 text-sm transition-colors duration-120 ease-out aria-disabled:cursor-wait [@media(pointer:coarse)]:h-11",
                selected ? "bg-ink font-semibold text-paper-board" : "text-ink-2 hover:bg-paper-wash hover:text-ink",
              )}
            >
              {selected && <Check aria-hidden="true" className="size-4" strokeWidth={1.5} />}
              {s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ApplicationCard({ application }: { application: InboxApplication }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const a = application.applicant;
  const name = a.name ?? "A student";

  const act = (work: () => Promise<ApplicantActionResult>, message: string) => {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await reach(work);
      if (!result.ok) return setError(result.error);
      toast({ message, tone: "ok" });
      router.refresh();
    });
  };

  const openResume = () => {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await reach(() => getApplicationResumeUrl(application.id));
      if (!result.ok) return setError(result.error);
      // Served as an attachment, so the page stays put; same-tab navigation
      // avoids pop-up blockers after the await.
      window.location.assign(result.url);
    });
  };

  const canOpenResume = application.shareResume && application.status !== "not_a_fit";

  return (
    <RemovableItem
      headingId="inbox-applications-title"
      className="rounded-paper border border-rule-strong bg-paper-sheet p-4 sm:p-5"
      id={`application-${application.id}`}
    >
      <div className="flex items-start gap-3">
        <Monogram name={name} size="sm" tone="paper" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-semibold leading-5">
            <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
            {a.verified && <VerifiedBadge compact />}
          </p>
          <p className={cn(META, "mt-1 flex flex-wrap gap-x-2")}>
            <span className="[overflow-wrap:anywhere]">Applied for {application.roleTitle}</span>
            <RelativeTime date={application.createdAt} />
          </p>
        </div>
        <StatusTag tone={statusTone(application.status)}>{applicationStatusLabel(application.status)}</StatusTag>
      </div>

      <div className="mt-3 border-t border-rule pt-3">
        <ApplicantSummary application={application} />
        {application.note && (
          <blockquote className="mt-3 whitespace-pre-line border-l-2 border-rule-strong pl-3 text-[15px] leading-[22px] text-ink [overflow-wrap:anywhere]">
            {application.note}
          </blockquote>
        )}
        {canOpenResume && (
          <button
            type="button"
            onClick={openResume}
            aria-disabled={pending || undefined}
            className={buttonClass({ variant: "secondary", size: "xs", className: "mt-3" })}
          >
            <FileText aria-hidden="true" strokeWidth={1.5} />
            Download shared resume
          </button>
        )}
      </div>

      {application.status === "contacted" && (
        <div className="mt-4 rounded-paper bg-paper-wash p-3">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Check aria-hidden="true" className="size-4 text-ok" strokeWidth={1.5} />
            Applicant contact
          </p>
          {application.applicantEmail ? (
            <p className="mt-1 text-sm leading-5 text-ink-2">
              <a href={`mailto:${application.applicantEmail}`} className={cn(LINK, "inline-flex items-center gap-1 [overflow-wrap:anywhere]")}>
                <Mail aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
                {application.applicantEmail}
              </a>
            </p>
          ) : (
            <LoadFailed className="mt-1">Couldn&apos;t load their email.</LoadFailed>
          )}
          <p className={cn(SMALL, "mt-1 text-ink-2")}>They see the email of whoever marked them Contacted.</p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <StatusControl
          current={application.status}
          name={name}
          disabled={pending}
          onChange={(status) => act(() => setApplicationStatus(application.id, status), STATUS_DONE[status])}
        />
        <button
          type="button"
          aria-disabled={pending || undefined}
          aria-haspopup="dialog"
          onClick={() => {
            if (pending) return;
            setConfirmBlock(true);
          }}
          className={cn(buttonClass({ variant: "quiet", size: "xs" }), "ml-auto")}
        >
          <Ban aria-hidden="true" strokeWidth={1.5} />
          Block
        </button>
      </div>
      <p aria-live="polite" className={error ? "mt-2 text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>
      <ConfirmDialog
        open={confirmBlock}
        title={`Block ${name}?`}
        message="They can't apply or contact your startup again."
        confirmLabel="Block"
        danger
        onConfirm={() => {
          setConfirmBlock(false);
          act(() => blockApplicant(application.id), `${name} is blocked`);
        }}
        onClose={() => setConfirmBlock(false)}
      />
    </RemovableItem>
  );
}

const ALL_ROLES = "all";

export function ApplicationsPanel({
  applications,
  hiring,
}: {
  applications: InboxApplication[];
  /** Whether the startup has an open role (what the empty line offers next). */
  hiring: boolean;
}) {
  // The filter lives in the URL (?role=), so the Roles tab can link to one role's applicants.
  const params = useSearchParams();
  const requested = params.get("role");
  const roles = Array.from(new Map(applications.map((a) => [a.roleId, a.roleTitle])).entries());
  const filter = roles.find(([id]) => id === requested)?.[0] ?? ALL_ROLES;
  const setRoleFilter = (roleId: string) =>
    window.history.replaceState(null, "", roleId === ALL_ROLES ? window.location.pathname : `?role=${roleId}`);
  const shown = filter === ALL_ROLES ? applications : applications.filter((a) => a.roleId === filter);
  const newCount = applications.filter((a) => a.status === "new").length;

  return (
    <section aria-labelledby="inbox-applications-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="inbox-applications-title" className={H3}>
          Applications
          {newCount > 0 && <span className={cn(SMALL, TABULAR, "ml-2 font-normal text-ink-3")}>{newCount} new</span>}
        </h2>
        {roles.length > 1 && (
          <Select
            label="Role"
            value={filter}
            onChange={(e) => setRoleFilter(e.target.value)}
            options={[{ value: ALL_ROLES, label: "All roles" }, ...roles.map(([value, label]) => ({ value, label }))]}
            className="w-full sm:w-64"
          />
        )}
      </div>
      {applications.length === 0 ? (
        <p className={cn(SMALL, "mt-2 text-ink-2")}>
          None yet.{" "}
          <Link href={FOUNDER_ROLES_PATH} className={LINK}>
            {hiring ? "Manage roles" : "Add a role"}
          </Link>
        </p>
      ) : (
        <>
          <p className={cn(SMALL, "mt-2 text-ink-2")}>Contacted and Not a fit notify the applicant. Contacted shares your email.</p>
          <ul className="mt-4 space-y-4">
            {shown.map((a) => (
              <ApplicationCard key={a.id} application={a} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
