"use client";

import { Check, Copy, Link2 } from "lucide-react";
import Link from "next/link";
import { Fragment, useEffect, useId, useRef, useState, useTransition } from "react";
import { deleteDraft, makeClaimLink, revokeClaimLink, setDraftArchived } from "@/app/actions/admin-drafts";
import { TD, TR, TR_WIDE } from "@/components/admin/admin-table";
import { ConfirmDialog } from "@/components/dashboard/founder/confirm-dialog";
import { Button, buttonClass } from "@/components/paper/button";
import { INPUT } from "@/components/paper/field";
import { StatusTag } from "@/components/paper/marks";
import { useFocusHandoff } from "@/components/paper/removable-item";
import { useToast } from "@/components/paper/toast";
import { LINK, META, SMALL, TABULAR } from "@/components/paper/tokens";
import { formatAbsoluteDate } from "@/lib/dates";
import { safeHttpUrl } from "@/lib/intros";
import { reach } from "@/lib/reach";
import { displayHost, sectorLabel, stageLabel, startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { DraftForm, type DraftFields } from "./draft-form";

// One draft dossier table row in the admin drafts table: startup facts,
// StatusTag state, row actions, and expandable inline edit / one-time claim link.

export type DraftState =
  | { kind: "unclaimed" }
  | { kind: "active"; expiresAt: string }
  | { kind: "expired"; expiredAt: string }
  | { kind: "claimed"; claimedAt: string; slug: string | null }
  | { kind: "archived" };

export type DraftItem = DraftFields & { createdAt: string; state: DraftState };

function StateCell({ state }: { state: DraftState }) {
  const date = (iso: string) => (
    <time dateTime={iso} className={cn(META, TABULAR, "mt-1 block")}>
      {formatAbsoluteDate(iso)}
    </time>
  );
  switch (state.kind) {
    case "unclaimed":
      return <StatusTag tone="muted">No link</StatusTag>;
    case "active":
      return (
        <div>
          <StatusTag tone="ok">Link active</StatusTag>
          <span className={cn(META, TABULAR, "mt-1 block")}>
            Expires <time dateTime={state.expiresAt}>{formatAbsoluteDate(state.expiresAt)}</time>
          </span>
        </div>
      );
    case "expired":
      return (
        <div>
          <StatusTag tone="muted">Expired</StatusTag>
          {date(state.expiredAt)}
        </div>
      );
    case "claimed":
      return (
        <div>
          <StatusTag tone="ink">Claimed</StatusTag>
          {date(state.claimedAt)}
        </div>
      );
    case "archived":
      return <StatusTag tone="muted">Archived</StatusTag>;
  }
}

export function DraftRow({ draft }: { draft: DraftItem }) {
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [link, setLink] = useState<{ url: string; expiresAt: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const linkId = useId();
  const rowRef = useRef<HTMLTableRowElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  useFocusHandoff(rowRef, "drafts-title");

  // Editing swaps the row for a form and back: focus follows, first field, then Edit.
  useEffect(() => {
    if (editing) document.getElementById(`draft-${draft.id}-name`)?.focus();
    else if (wasEditing.current) editRef.current?.focus();
    wasEditing.current = editing;
  }, [editing, draft.id]);

  // The new link is what the button was for: take the reader to it.
  useEffect(() => {
    if (link) document.getElementById(linkId)?.focus();
  }, [link, linkId]);

  const { state } = draft;
  const open = state.kind !== "claimed";
  const canLink = state.kind === "unclaimed" || state.kind === "active" || state.kind === "expired";
  const website = safeHttpUrl(draft.website);
  const stage = stageLabel(draft.stage);
  const facts = [stage, ...draft.sectors.map(sectorLabel)].filter(Boolean).join(", ");

  const run = (work: () => Promise<{ ok: true } | { ok: false; error: string }>, done: string, after?: () => void) => {
    setError(null);
    startTransition(async () => {
      const result = await reach(work);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      after?.();
      toast({ message: done, tone: "ok" });
    });
  };

  const makeLink = () => {
    setError(null);
    setCopied(false);
    startTransition(async () => {
      const result = await reach(() => makeClaimLink(draft.id));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setLink({ url: result.url, expiresAt: result.expiresAt });
    });
  };

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
      toast({ message: "Link copied", tone: "ok" });
    } catch {
      const input = document.getElementById(linkId) as HTMLInputElement | null;
      input?.focus();
      input?.select();
    }
  };

  const remove = () => {
    setConfirmingDelete(false);
    run(() => deleteDraft(draft.id), "Draft deleted");
  };

  if (editing) {
    return (
      <tr role="row" className={TR_WIDE}>
        <td role="cell" colSpan={3} className="p-4 max-sm:block sm:p-5">
          <p className={cn(META, "mb-4 min-w-0 [overflow-wrap:anywhere]")}>Editing {draft.name}</p>
          <DraftForm draft={draft} onDone={() => setEditing(false)} onCancel={() => setEditing(false)} />
        </td>
      </tr>
    );
  }

  return (
    <Fragment>
      <tr ref={rowRef} role="row" className={TR}>
        <td role="cell" className={TD}>
          <div className="min-w-[200px] space-y-1">
            <p className="font-semibold text-ink [overflow-wrap:anywhere]">{draft.name}</p>
            <p className="text-ink-2 [overflow-wrap:anywhere]">{draft.one_liner}</p>
            {(facts || website) && (
              <p className={cn(META, "flex flex-wrap gap-x-4 gap-y-1")}>
                {facts && <span>{facts}</span>}
                {website && (
                  <a href={website} target="_blank" rel="noopener noreferrer nofollow ugc" className={LINK}>
                    {displayHost(website)}
                  </a>
                )}
              </p>
            )}
            {error && (
              <p role="alert" className={cn(SMALL, "pt-1 text-danger")}>
                {error}
              </p>
            )}
          </div>
        </td>
        <td role="cell" className={cn(TD, "whitespace-nowrap")}>
          <StateCell state={state} />
        </td>
        <td role="cell" className={cn(TD, "sm:text-right")}>
          <div className="inline-flex flex-wrap items-center gap-1.5 max-sm:gap-x-0.5 sm:flex-nowrap sm:justify-end">
            {open && canLink && (
              <Button variant="secondary" size="xs" onClick={makeLink} aria-disabled={pending || undefined}>
                <Link2 aria-hidden="true" strokeWidth={1.5} />
                {state.kind === "unclaimed" && !link ? "Claim link" : "New claim link"}
                <span className="sr-only"> for {draft.name}</span>
              </Button>
            )}
            {open && state.kind === "active" && (
              <Button
                variant="quiet"
                size="xs"
                aria-disabled={pending || undefined}
                onClick={() => run(() => revokeClaimLink(draft.id), "Claim link revoked", () => setLink(null))}
              >
                Revoke<span className="sr-only"> link for {draft.name}</span>
              </Button>
            )}
            {open && state.kind !== "archived" && (
              <Button
                variant="quiet"
                size="xs"
                ref={editRef}
                aria-disabled={pending || undefined}
                onClick={() => {
                  setError(null);
                  setEditing(true);
                }}
              >
                Edit<span className="sr-only"> {draft.name}</span>
              </Button>
            )}
            {open &&
              (state.kind === "archived" ? (
                <Button
                  variant="quiet"
                  size="xs"
                  aria-disabled={pending || undefined}
                  onClick={() => run(() => setDraftArchived(draft.id, false), "Draft restored")}
                >
                  Restore<span className="sr-only"> {draft.name}</span>
                </Button>
              ) : (
                <Button
                  variant="quiet"
                  size="xs"
                  aria-disabled={pending || undefined}
                  onClick={() => run(() => setDraftArchived(draft.id, true), "Draft archived", () => setLink(null))}
                >
                  Archive<span className="sr-only"> {draft.name}</span>
                </Button>
              ))}
            {open && (
              <Button
                variant="quiet"
                size="xs"
                aria-disabled={pending || undefined}
                onClick={() => setConfirmingDelete(true)}
                className="text-danger hover:text-danger"
              >
                Delete<span className="sr-only"> {draft.name}</span>
              </Button>
            )}
            {state.kind === "claimed" && state.slug && (
              <Link href={startupHref(state.slug)} className={buttonClass({ variant: "secondary", size: "xs" })}>
                View dossier<span className="sr-only"> for {draft.name}</span>
              </Link>
            )}
          </div>
          <ConfirmDialog
            open={confirmingDelete}
            title={`Delete ${draft.name}?`}
            message="This can't be undone."
            confirmLabel="Delete draft"
            danger
            onConfirm={remove}
            onClose={() => setConfirmingDelete(false)}
          />
        </td>
      </tr>

      {link && (
        <tr role="row" className={TR_WIDE}>
          <td role="cell" colSpan={3} className="px-4 py-3 max-sm:block">
            <label htmlFor={linkId} className={cn(SMALL, "block text-ink-2")}>
              Shown once. Expires {formatAbsoluteDate(link.expiresAt)}.
            </label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                id={linkId}
                readOnly
                value={link.url}
                onFocus={(e) => e.currentTarget.select()}
                className={cn(INPUT, "font-mono text-xs sm:text-xs")}
              />
              <Button variant={copied ? "secondary" : "primary"} size="sm" onClick={copy}>
                {copied ? <Check aria-hidden="true" strokeWidth={1.5} /> : <Copy aria-hidden="true" strokeWidth={1.5} />}
                {copied ? "Copied" : "Copy link"}
              </Button>
            </div>
          </td>
        </tr>
      )}
    </Fragment>
  );
}
