"use client";

import { ArrowUpRight, Ban, Check, FileText, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { answerIntro, blockRequester, getSharedResumeUrl, type IntroActionResult } from "@/app/actions/intros";
import { Button, buttonClass } from "@/components/paper/button";
import { LoadFailed } from "@/components/paper/load-failed";
import { ApprovedInvestorBadge, StatusTag, VerifiedBadge } from "@/components/paper/marks";
import { Monogram } from "@/components/paper/monogram";
import { RelativeTime } from "@/components/paper/relative-time";
import { RemovableItem } from "@/components/paper/removable-item";
import { useToast } from "@/components/paper/toast";
import { FOCUS, LABEL, LINK, META, SMALL, TABULAR } from "@/components/paper/tokens";
import { ReportButton } from "@/components/report-button";
import { interestLabel, introStatusLabel, safeHttpUrl, type RequesterSnapshot } from "@/lib/intros";
import {
  availabilityCommitmentLabel,
  investorCheckSizeLabel,
  investorStageLabel,
  investorTypeLabel,
  studentAffiliationLabel,
} from "@/lib/profiles";
import { reach } from "@/lib/reach";
import { sectorLabel } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { ConfirmDialog } from "./confirm-dialog";
import type { InboxRequest } from "./connect-data";

// The founder's Inbox: intro requests from investors and interest from
// students, newest first. Each card shows the summary the database took when
// the request was sent. Contact emails appear only once a request is accepted.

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
    <div className="grid grid-cols-[96px_1fr] gap-3 py-1 text-sm leading-5">
      <dt className={META}>{label}</dt>
      <dd className="min-w-0 text-ink [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

/** The requester's summary: an investor's firm and focus, or a student's studies and skills. */
export function RequesterSummary({ requester }: { requester: RequesterSnapshot }) {
  if (requester.role === "investor") {
    const inv = requester.investor ?? {};
    const firm = [inv.title, inv.firm_name].filter(Boolean).join(", ");
    const linkedin = safeHttpUrl(inv.linkedin_url);
    const website = safeHttpUrl(inv.firm_website);
    return (
      <dl>
        <Row label="Investor">{[investorTypeLabel(inv.investor_type), firm].filter(Boolean).join(" · ")}</Row>
        <Row label="Stages">{inv.stage_focus?.map(investorStageLabel).join(", ")}</Row>
        <Row label="Focus">{inv.industry_focus?.map(sectorLabel).join(", ")}</Row>
        <Row label="Checks">{investorCheckSizeLabel(inv.check_size)}</Row>
        <Row label="About">{inv.firm_description}</Row>
        {(linkedin || website) && (
          <Row label="Links">
            <span className="flex flex-wrap gap-x-4 gap-y-1">
              {linkedin && <ExternalLink href={linkedin}>LinkedIn</ExternalLink>}
              {website && <ExternalLink href={website}>Firm website</ExternalLink>}
            </span>
          </Row>
        )}
      </dl>
    );
  }
  const stu = requester.student ?? {};
  const studies = [studentAffiliationLabel(stu.stanford_affiliation), stu.major, stu.graduation_year ? `Class of ${stu.graduation_year}` : null]
    .filter(Boolean)
    .join(", ");
  const linkedin = safeHttpUrl(stu.linkedin_url);
  return (
    <dl>
      <Row label="Studies">{studies}</Row>
      <Row label="Headline">{stu.headline}</Row>
      <Row label="Skills">{stu.skills?.join(", ")}</Row>
      <Row label="Commitment">{availabilityCommitmentLabel(stu.availability_commitment)}</Row>
      {linkedin && (
        <Row label="LinkedIn">
          <ExternalLink href={linkedin}>Profile</ExternalLink>
        </Row>
      )}
    </dl>
  );
}

function statusTone(status: string) {
  return status === "accepted" ? "ok" : status === "declined" ? "muted" : "default";
}

function RequestCard({ request }: { request: InboxRequest }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [answering, setAnswering] = useState<"accept" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const r = request.requester;
  const name = r.name ?? (r.role === "investor" ? "An investor" : "A student");
  const what =
    request.kind === "intro" ? "Requested an intro" : `Interested in ${interestLabel(request.interest)?.toLowerCase() ?? "your startup"}`;

  const act = (work: () => Promise<IntroActionResult>, message: string) => {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await reach(work);
      setAnswering(null);
      if (!result.ok) return setError(result.error);
      toast({ message, tone: "ok" });
      router.refresh();
    });
  };

  const answer = (accept: boolean) => {
    if (pending) return;
    setAnswering(accept ? "accept" : "decline");
    act(() => answerIntro(request.id, accept), accept ? "Intro accepted. Emails shared" : "Marked Not now");
  };

  const openResume = () => {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await reach(() => getSharedResumeUrl(request.id));
      if (!result.ok) return setError(result.error);
      // Served as an attachment, so the page stays put; same-tab navigation
      // avoids pop-up blockers after the await.
      window.location.assign(result.url);
    });
  };

  return (
    <RemovableItem
      headingId="inbox-intros-title"
      className="rounded-paper border border-rule-strong bg-paper-sheet p-4 sm:p-5"
      id={`request-${request.id}`}
    >
      <div className="flex items-start gap-3">
        <Monogram name={name} size="sm" tone="paper" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-semibold leading-5">
            <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
            {r.verified && <VerifiedBadge compact />}
            {r.approved ? <ApprovedInvestorBadge /> : <span className={META}>{r.role === "investor" ? "Investor" : "Student"}</span>}
          </p>
          <p className={cn(META, "mt-1 flex flex-wrap gap-x-2")}>
            <span>{what}</span>
            <RelativeTime date={request.createdAt} />
          </p>
        </div>
        <StatusTag tone={statusTone(request.status)}>{introStatusLabel(request.status)}</StatusTag>
      </div>

      <div className="mt-3 border-t border-rule pt-3">
        <RequesterSummary requester={r} />
        {request.note && (
          <blockquote className="mt-3 whitespace-pre-line border-l-2 border-rule-strong pl-3 text-[15px] leading-[22px] text-ink [overflow-wrap:anywhere]">
            {request.note}
          </blockquote>
        )}
        {request.shareResume && (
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

      {request.status === "accepted" && (
        <div className="mt-4 rounded-paper bg-paper-wash p-3">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Check aria-hidden="true" className="size-4 text-ok" strokeWidth={1.5} />
            Intro accepted
          </p>
          {request.contact ? (
            <p className={cn(SMALL, "mt-1 text-ink-2")}>
              <a
                href={`mailto:${request.contact.requester}`}
                className={cn(LINK, "inline-flex items-center gap-1 [overflow-wrap:anywhere]")}
              >
                <Mail aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
                {request.contact.requester}
              </a>
            </p>
          ) : (
            <LoadFailed className="mt-1">Couldn&apos;t load their email.</LoadFailed>
          )}
          <p className={cn(SMALL, "mt-1 text-ink-2")}>They can see your email too.</p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {request.status === "pending" && (
          <>
            <Button
              size="sm"
              aria-disabled={pending || undefined}
              loading={answering === "accept"}
              loadingLabel="Accepting…"
              onClick={() => answer(true)}
            >
              Accept
            </Button>
            <Button
              variant="secondary"
              size="sm"
              aria-disabled={pending || undefined}
              loading={answering === "decline"}
              loadingLabel="Saving…"
              onClick={() => answer(false)}
            >
              Not now
            </Button>
          </>
        )}
        <span className="ml-auto flex items-center gap-1">
          <button
            type="button"
            aria-disabled={pending || undefined}
            aria-haspopup="dialog"
            onClick={() => {
              if (pending) return;
              setConfirmBlock(true);
            }}
            className={cn(buttonClass({ variant: "quiet", size: "xs" }), FOCUS)}
          >
            <Ban aria-hidden="true" strokeWidth={1.5} />
            Block
          </button>
          <ReportButton target="intro_request" targetId={request.id} label={`request from ${name}`} />
        </span>
      </div>
      <p aria-live="polite" className={error ? "mt-2 text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>
      <ConfirmDialog
        open={confirmBlock}
        title={`Block ${name}?`}
        message="They can't contact your startup again."
        confirmLabel="Block"
        danger
        onConfirm={() => {
          setConfirmBlock(false);
          act(() => blockRequester(request.id), `${name} is blocked`);
        }}
        onClose={() => setConfirmBlock(false)}
      />
    </RemovableItem>
  );
}

export function InboxPanel({ requests }: { requests: InboxRequest[] }) {
  if (requests.length === 0) {
    return (
      <p className={cn(SMALL, "mt-2 text-ink-2")}>None yet. Investors and interested students land here.</p>
    );
  }
  const open = requests.filter((r) => r.status === "pending");
  const answered = requests.filter((r) => r.status !== "pending");
  return (
    <div className="mt-6 space-y-10">
      {open.length > 0 && (
        <section aria-labelledby="inbox-open-title">
          {/* A mono label, so only Applications and Intro requests read as headings. */}
          <h3 id="inbox-open-title" className={cn(LABEL, "flex gap-2")}>
            Pending <span className={cn(TABULAR, "text-ink-3")}>{open.length}</span>
          </h3>
          {/* Accepting reveals the founder's own email to the requester: say so before they click. */}
          <p className={cn(SMALL, "mt-2 text-ink-2")}>Accepting shares your email.</p>
          <ul className="mt-4 space-y-4">
            {open.map((r) => (
              <RequestCard key={r.id} request={r} />
            ))}
          </ul>
        </section>
      )}
      {answered.length > 0 && (
        <section aria-labelledby="inbox-answered-title">
          <h3 id="inbox-answered-title" className={cn(LABEL, "flex gap-2")}>
            Answered <span className={cn(TABULAR, "text-ink-3")}>{answered.length}</span>
          </h3>
          <ul className="mt-4 space-y-4">
            {answered.map((r) => (
              <RequestCard key={r.id} request={r} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
