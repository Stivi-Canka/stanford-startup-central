"use client";

import { Check, X } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";
import { decideInvestor } from "@/app/actions/admin-accounts";
import { AdminPagination, APPROVALS_HEADING_ID, clampPage, PHONE_ONLY, TABLE, TABLE_SHELL, TBODY, TD, TH, THEAD, TR } from "@/components/admin/admin-table";
import { Button, buttonClass } from "@/components/paper/button";
import { PaperDialog } from "@/components/paper/dialog";
import { EmptyState } from "@/components/paper/empty";
import { Field, Textarea } from "@/components/paper/field";
import { StatusTag, VerifiedBadge, type StatusTagTone } from "@/components/paper/marks";
import { RelativeTime } from "@/components/paper/relative-time";
import { useFocusHandoff } from "@/components/paper/removable-item";
import { useToast } from "@/components/paper/toast";
import { H3, LINK, META, SMALL } from "@/components/paper/tokens";
import { safeHttpUrl } from "@/lib/intros";
import { codePointLength, investorTypeLabel } from "@/lib/profiles";
import { reach } from "@/lib/reach";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 25;
const REASON_MAX = 500;

export type InvestorApplicationItem = {
  id: string;
  email: string;
  name: string | null;
  verified: boolean;
  attempt: number;
  /** The details are null only on applications made for people who joined before approvals. */
  firm: string | null;
  title: string | null;
  type: string | null;
  linkedin: string | null;
  website: string | null;
  status: string;
  reason: string | null;
  createdAt: string;
  decidedAt: string | null;
};

const STATUS: Record<string, { label: string; tone: StatusTagTone }> = {
  pending: { label: "Pending", tone: "default" },
  approved: { label: "Approved", tone: "ok" },
  declined: { label: "Declined", tone: "muted" },
};

function OutLink({ href, children }: { href: string | null; children: React.ReactNode }) {
  const url = safeHttpUrl(href);
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer nofollow ugc" className={LINK}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function ApplicationRow({ item }: { item: InvestorApplicationItem }) {
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [deciding, setDeciding] = useState<"approve" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [reason, setReason] = useState("");
  const titleId = useId();
  const rowRef = useRef<HTMLTableRowElement>(null);
  useFocusHandoff(rowRef, APPROVALS_HEADING_ID);
  const name = item.name?.trim() || item.email;
  const status = STATUS[item.status] ?? STATUS.pending;
  const place = [item.title, item.firm].filter(Boolean).join(", ");
  const type = investorTypeLabel(item.type);

  function decide(decision: "approve" | "decline") {
    if (pending) return;
    setError(null);
    setDeciding(decision);
    startTransition(async () => {
      const result = await reach(() => decideInvestor({ applicationId: item.id, decision, reason }));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDeclineOpen(false);
      toast({ message: decision === "approve" ? `${name} approved` : `${name} declined`, tone: "ok" });
    });
  }

  return (
    <tr ref={rowRef} role="row" className={TR}>
      <td role="cell" className={TD}>
        <div className="min-w-[180px] space-y-1">
          <p className="flex flex-wrap items-center gap-2 font-semibold text-ink [overflow-wrap:anywhere]">
            {name}
            {item.verified && <VerifiedBadge compact />}
          </p>
          {item.name?.trim() && <p className="text-ink-2 [overflow-wrap:anywhere]">{item.email}</p>}
        </div>
      </td>
      <td role="cell" className={TD}>
        <div className="min-w-[180px] max-w-[320px] space-y-1">
          <p className="text-ink [overflow-wrap:anywhere]">{place || "No firm given"}</p>
          <p className={cn(SMALL, "text-ink-2")}>{type ?? "No type given"}</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <OutLink href={item.linkedin}>LinkedIn</OutLink>
            <OutLink href={item.website}>Website</OutLink>
          </p>
        </div>
      </td>
      <td role="cell" className={TD}>
        <div className="max-w-[260px] space-y-1">
          <StatusTag tone={status.tone}>{status.label}</StatusTag>
          {item.attempt > 1 && <p className={META}>Second application</p>}
          {item.reason && <p className="text-ink-2 [overflow-wrap:anywhere]">{item.reason}</p>}
        </div>
      </td>
      <td role="cell" className={cn(TD, "whitespace-nowrap text-ink-2")}>
        <span className={cn(META, PHONE_ONLY)}>{item.decidedAt ? "Decided " : "Applied "}</span>
        <RelativeTime date={item.decidedAt ?? item.createdAt} className={META} />
      </td>
      <td role="cell" className={cn(TD, "sm:text-right", item.status !== "pending" && "max-sm:hidden")}>
        {item.status === "pending" && (
          <div className="inline-flex flex-wrap items-center gap-1.5 sm:justify-end">
            <Button
              size="xs"
              loading={pending && deciding === "approve"}
              loadingLabel="Approving…"
              aria-disabled={(pending && deciding !== "approve") || undefined}
              onClick={() => decide("approve")}
            >
              <Check aria-hidden="true" strokeWidth={1.5} />
              Approve
              <span className="sr-only"> {name}</span>
            </Button>
            <Button
              variant="secondary"
              size="xs"
              aria-disabled={pending || undefined}
              onClick={() => {
                setError(null);
                setDeclineOpen(true);
              }}
            >
              <X aria-hidden="true" strokeWidth={1.5} />
              Decline
              <span className="sr-only"> {name}</span>
            </Button>
          </div>
        )}
        <p role="alert" className={error && !declineOpen ? cn(SMALL, "mt-1.5 text-danger") : "sr-only"}>
          {declineOpen ? null : error}
        </p>
        <PaperDialog open={declineOpen} onClose={() => setDeclineOpen(false)} busy={pending} labelledBy={titleId} size="sm">
          <form
            className="p-5 text-left sm:p-6"
            onSubmit={(event) => {
              event.preventDefault();
              decide("decline");
            }}
          >
            <h2 id={titleId} className={cn(H3, "pr-10 [overflow-wrap:anywhere] [text-wrap:balance]")}>
              Decline {name}?
            </h2>
            <p className={cn(SMALL, "mt-2 text-ink-2")}>
              {item.attempt > 1 ? "This was their last application." : "They can apply once more, after 30 days."}
            </p>
            <Field
              id={`reason-${item.id}`}
              label="Reason"
              tag="Optional"
              hint="They'll see it."
              count={codePointLength(reason)}
              max={REASON_MAX}
              error={declineOpen ? error : null}
              className="mt-4"
            >
              {(control) => (
                <Textarea
                  {...control}
                  name="reason"
                  autoComplete="off"
                  value={reason}
                  maxLength={REASON_MAX}
                  onChange={(event) => {
                    setReason(event.target.value);
                    setError(null);
                  }}
                  className="min-h-24"
                />
              )}
            </Field>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button type="submit" variant="danger" loading={pending} loadingLabel="Declining…">
                Decline
              </Button>
              <Button variant="quiet" onClick={() => setDeclineOpen(false)} aria-disabled={pending || undefined}>
                Cancel
              </Button>
            </div>
          </form>
        </PaperDialog>
      </td>
    </tr>
  );
}

/** Investor applications: who they say they are, their links, and Approve or Decline. */
export function InvestorQueue({
  items,
  includeDecided,
  page: requestedPage,
}: {
  items: InvestorApplicationItem[];
  includeDecided: boolean;
  page: number;
}) {
  if (items.length === 0) {
    return (
      <EmptyState
        art="none"
        title={includeDecided ? "No applications yet" : "No one waiting"}
        message={includeDecided ? "Investor applications appear here." : "New investor applications appear here."}
        action={
          <Link href={includeDecided ? "/admin" : "/admin/approvals?all=1"} className={buttonClass({ variant: "secondary", size: "sm" })}>
            {includeDecided ? "Back to overview" : "See all applications"}
          </Link>
        }
      />
    );
  }
  const { page, totalPages, start, end } = clampPage(requestedPage, items.length, PAGE_SIZE);
  const hrefForPage = (p: number) => {
    const params = new URLSearchParams();
    if (includeDecided) params.set("all", "1");
    if (p > 1) params.set("page", String(p));
    const query = params.toString();
    return query ? `/admin/approvals?${query}` : "/admin/approvals";
  };
  return (
    <>
      <div className={TABLE_SHELL}>
        <table role="table" className={TABLE}>
          <thead role="rowgroup" className={THEAD}>
            <tr role="row">
              {["Applicant", "Investor", "Status", includeDecided ? "When" : "Applied"].map((heading) => (
                <th key={heading} role="columnheader" scope="col" className={TH}>
                  {heading}
                </th>
              ))}
              <th role="columnheader" scope="col" className={cn(TH, "sm:text-right")}>
                Decision
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup" className={TBODY}>
            {items.slice(start, end).map((item) => (
              <ApplicationRow key={item.id} item={item} />
            ))}
          </tbody>
        </table>
      </div>
      <AdminPagination
        page={page}
        totalPages={totalPages}
        totalItems={items.length}
        pageSize={PAGE_SIZE}
        hrefForPage={hrefForPage}
      />
    </>
  );
}
