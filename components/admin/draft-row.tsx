"use client";

import { Archive, ArchiveRestore, Check, Copy, Link2, Link2Off, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { deleteDraft, makeClaimLink, revokeClaimLink, setDraftArchived } from "@/app/actions/admin-drafts";
import { buttonClass } from "@/components/paper/button";
import { INPUT } from "@/components/paper/field";
import { useToast } from "@/components/paper/toast";
import { LINK, META, TOUCH_LINK } from "@/components/paper/tokens";
import { formatAbsoluteDate } from "@/lib/dates";
import { safeHttpUrl } from "@/lib/intros";
import { displayHost, sectorLabel, stageLabel, startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { DraftForm, type DraftFields } from "./draft-form";

// One draft dossier in the admin list: its facts, where its claim link stands
// and what an admin can do next. A new claim link is shown once, right after
// it is made: only its hash is stored, so it can never be shown again.

export type DraftState =
  | { kind: "unclaimed" }
  | { kind: "active"; expiresAt: string }
  | { kind: "expired"; expiredAt: string }
  | { kind: "claimed"; claimedAt: string; slug: string | null }
  | { kind: "archived" };

export type DraftItem = DraftFields & { createdAt: string; state: DraftState };

function StateLine({ state }: { state: DraftState }) {
  const date = (iso: string) => <time dateTime={iso}>{formatAbsoluteDate(iso)}</time>;
  switch (state.kind) {
    case "unclaimed":
      return <span className="text-ink-2">Unclaimed, no link yet</span>;
    case "active":
      return (
        <span className="inline-flex items-center gap-1.5 text-ok">
          <Link2 aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Link active, expires {date(state.expiresAt)}</span>
        </span>
      );
    case "expired":
      return (
        <span className="inline-flex items-center gap-1.5 text-ink-2">
          <Link2Off aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Link expired {date(state.expiredAt)}</span>
        </span>
      );
    case "claimed":
      return (
        <span className="inline-flex items-center gap-1.5 text-ink">
          <Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Claimed {date(state.claimedAt)}</span>
        </span>
      );
    case "archived":
      return (
        <span className="inline-flex items-center gap-1.5 text-ink-2">
          <Archive aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Archived</span>
        </span>
      );
  }
}

export function DraftRow({ draft }: { draft: DraftItem }) {
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [link, setLink] = useState<{ url: string; expiresAt: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const linkId = useId();

  const { state } = draft;
  const open = state.kind !== "claimed";
  const canLink = state.kind === "unclaimed" || state.kind === "active" || state.kind === "expired";
  const website = safeHttpUrl(draft.website);
  const stage = stageLabel(draft.stage);
  const facts = [stage, ...draft.sectors.map(sectorLabel)].filter(Boolean).join(", ");

  const run = (work: () => Promise<{ ok: true } | { ok: false; error: string }>, done: string, after?: () => void) => {
    setError(null);
    startTransition(async () => {
      const result = await work();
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
      const result = await makeClaimLink(draft.id);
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
    if (!window.confirm(`Delete the draft for ${draft.name}? Its claim link stops working. This can't be undone.`)) return;
    run(() => deleteDraft(draft.id), "Draft deleted");
  };

  if (editing) {
    return (
      <li className="py-6">
        <p className={cn(META, "mb-4 min-w-0 [overflow-wrap:anywhere]")}>Editing {draft.name}</p>
        <DraftForm draft={draft} onDone={() => setEditing(false)} onCancel={() => setEditing(false)} />
      </li>
    );
  }

  return (
    <li className="py-5">
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="min-w-0 text-[17px] font-semibold leading-6 text-ink [overflow-wrap:anywhere]">
          {draft.name}
        </h3>
        <p className="min-w-0 text-[15px] leading-[22px] text-ink-2 [overflow-wrap:anywhere]">{draft.one_liner}</p>
        {(facts || website) && (
          <p className={cn(META, "mt-1 flex flex-wrap gap-x-4 gap-y-1")}>
            {facts && <span>{facts}</span>}
            {website && (
              <a href={website} target="_blank" rel="noopener noreferrer nofollow ugc" className={LINK}>
                {displayHost(website)}
              </a>
            )}
          </p>
        )}
        <p className="mt-2 font-mono text-xs leading-4">
          <StateLine state={state} />
        </p>
      </div>

      {link && (
        <div className="mt-4 rounded-paper border border-rule-strong bg-paper-sheet p-4">
          <label htmlFor={linkId} className={cn(META, "block")}>
            Copy it now and send it yourself: for safety it won&apos;t be shown again. It works once and expires{" "}
            {formatAbsoluteDate(link.expiresAt)}.
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              id={linkId}
              readOnly
              value={link.url}
              onFocus={(e) => e.currentTarget.select()}
              className={cn(INPUT, "font-mono text-sm sm:text-sm")}
            />
            <button type="button" onClick={copy} className={buttonClass({ variant: copied ? "secondary" : "primary" })}>
              {copied ? <Check aria-hidden="true" strokeWidth={1.5} /> : <Copy aria-hidden="true" strokeWidth={1.5} />}
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
          <span aria-live="polite" className="sr-only">
            {copied ? "Claim link copied" : ""}
          </span>
        </div>
      )}

      {open && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {canLink && (
            <button
              type="button"
              onClick={makeLink}
              aria-disabled={pending || undefined}
              className={buttonClass({ variant: "secondary", size: "xs" })}
            >
              <Link2 aria-hidden="true" strokeWidth={1.5} />
              {state.kind === "unclaimed" && !link ? "Make claim link" : "Make a new link"}
              <span className="sr-only"> for {draft.name}</span>
            </button>
          )}
          {state.kind === "active" && (
            <button
              type="button"
              aria-disabled={pending || undefined}
              onClick={() => run(() => revokeClaimLink(draft.id), "Claim link revoked", () => setLink(null))}
              className={buttonClass({ variant: "quiet", size: "xs" })}
            >
              <Link2Off aria-hidden="true" strokeWidth={1.5} />
              Revoke link<span className="sr-only"> for {draft.name}</span>
            </button>
          )}
          {state.kind !== "archived" && (
            <button
              type="button"
              aria-disabled={pending || undefined}
              onClick={() => {
                setError(null);
                setEditing(true);
              }}
              className={buttonClass({ variant: "quiet", size: "xs" })}
            >
              <Pencil aria-hidden="true" strokeWidth={1.5} />
              Edit<span className="sr-only"> {draft.name}</span>
            </button>
          )}
          {state.kind === "archived" ? (
            <button
              type="button"
              aria-disabled={pending || undefined}
              onClick={() => run(() => setDraftArchived(draft.id, false), "Draft restored")}
              className={buttonClass({ variant: "quiet", size: "xs" })}
            >
              <ArchiveRestore aria-hidden="true" strokeWidth={1.5} />
              Unarchive<span className="sr-only"> {draft.name}</span>
            </button>
          ) : (
            <button
              type="button"
              aria-disabled={pending || undefined}
              onClick={() => run(() => setDraftArchived(draft.id, true), "Draft archived", () => setLink(null))}
              className={buttonClass({ variant: "quiet", size: "xs" })}
            >
              <Archive aria-hidden="true" strokeWidth={1.5} />
              Archive<span className="sr-only"> {draft.name}</span>
            </button>
          )}
          <button
            type="button"
            aria-disabled={pending || undefined}
            onClick={remove}
            className={buttonClass({ variant: "danger", size: "xs" })}
          >
            <Trash2 aria-hidden="true" strokeWidth={1.5} />
            Delete<span className="sr-only"> {draft.name}</span>
          </button>
        </div>
      )}

      {state.kind === "claimed" && state.slug && (
        <Link href={startupHref(state.slug)} className={cn(LINK, TOUCH_LINK, "mt-3 inline-block text-sm leading-5")}>
          View the dossier<span className="sr-only"> for {draft.name}</span>
        </Link>
      )}

      <p aria-live="polite" className={error ? "mt-3 text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>
    </li>
  );
}
