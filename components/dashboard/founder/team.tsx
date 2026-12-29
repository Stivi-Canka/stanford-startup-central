"use client";

import { Check, Copy, Crown, Link2, UserMinus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, useTransition } from "react";
import { createInvite, leaveTeam, removeMember, revokeInvite, type TeamResult } from "@/app/actions/team";
import { transferStartupOwnership } from "@/app/actions/team-ownership";
import { Button, buttonClass } from "@/components/paper/button";
import { PaperDialog } from "@/components/paper/dialog";
import { INPUT } from "@/components/paper/field";
import { VerifiedBadge } from "@/components/paper/marks";
import { Monogram } from "@/components/paper/monogram";
import { RelativeTime } from "@/components/paper/relative-time";
import { RemovableItem } from "@/components/paper/removable-item";
import { useToast } from "@/components/paper/toast";
import { H3, META, SMALL } from "@/components/paper/tokens";
import { reach } from "@/lib/reach";
import { cn } from "@/lib/utils";
import { ConfirmDialog } from "./confirm-dialog";
import type { OpenInvite, TeamMember } from "./connect-data";

// The founder's Team tab: who can edit the startup, and (for the owner) the
// one-time invite links. A new link is shown once, right after it is made:
// only its hash is stored. The owner can hand the startup to an editor ("Make
// owner", confirmed in a small dialog) and becomes an editor.

type Section = "members" | "invites";

function SectionError({ children }: { children: string | null }) {
  return (
    <p aria-live="polite" className={children ? "mt-3 text-sm leading-5 text-danger" : "sr-only"}>
      {children}
    </p>
  );
}

export function TeamPanel({
  members,
  invites,
  viewerId,
  isOwner,
}: {
  members: TeamMember[];
  invites: OpenInvite[];
  viewerId: string;
  isOwner: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [link, setLink] = useState<{ url: string; expiresAt: string } | null>(null);
  const [copied, setCopied] = useState(false);
  // Shown under the section it happened in.
  const [error, setError] = useState<{ section: Section; text: string } | null>(null);
  const [making, setMaking] = useState(false);
  const linkId = useId();
  const handoverTitleId = useId();
  // The editor the owner is about to hand the startup to (the confirm dialog).
  const [handover, setHandover] = useState<{ userId: string; name: string } | null>(null);
  const [handing, startHanding] = useTransition();
  const [removing, setRemoving] = useState<{ userId: string; name: string } | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);

  // A new link takes focus, already selected: it's shown only once.
  useEffect(() => {
    if (link) document.getElementById(linkId)?.focus();
  }, [link, linkId]);

  const leave = () => {
    setConfirmLeave(false);
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await reach(() => leaveTeam());
      if (!result.ok) return setError({ section: "members", text: result.error });
      toast({ message: "You left the team", tone: "ok" });
      router.push("/dashboard");
      router.refresh();
    });
  };

  const run = (section: Section, work: () => Promise<TeamResult>, done: string) => {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await reach(work);
      if (!result.ok) return setError({ section, text: result.error });
      toast({ message: done, tone: "ok" });
      router.refresh();
    });
  };

  const makeLink = () => {
    if (pending) return;
    setError(null);
    setCopied(false);
    setMaking(true);
    startTransition(async () => {
      const result = await reach(() => createInvite());
      setMaking(false);
      if (!result.ok) return setError({ section: "invites", text: result.error });
      setLink({ url: result.url, expiresAt: result.expiresAt });
      router.refresh();
    });
  };

  const confirmHandover = () => {
    if (!handover || handing) return;
    const { userId, name } = handover;
    setError(null);
    startHanding(async () => {
      const result = await reach(() => transferStartupOwnership(userId));
      setHandover(null);
      if (!result.ok) return setError({ section: "members", text: result.error });
      setLink(null);
      toast({ message: `${name} is now the owner`, tone: "ok" });
      router.refresh();
    });
  };

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
    } catch {
      document.getElementById(linkId)?.focus();
      (document.getElementById(linkId) as HTMLInputElement | null)?.select();
    }
  };

  return (
    <div className="space-y-10">
      <section aria-labelledby="team-members-title">
        <h2 id="team-members-title" className={H3}>
          Members
        </h2>
        <p className={cn(SMALL, "mt-1 text-ink-2")}>Everyone can edit. The owner manages access.</p>
        <ul className="mt-5 divide-y divide-rule border-y border-rule">
          {members.map((m) => {
            const you = m.userId === viewerId;
            const name = m.name ?? (m.role === "owner" ? "Owner" : "Teammate");
            return (
              <RemovableItem key={m.userId} headingId="team-members-title" className="flex flex-wrap items-center gap-3 py-3">
                <Monogram name={name} size="sm" tone="paper" />
                <div className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-semibold">
                    <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
                    {you && <span className={META}>You</span>}
                    {m.verified && <VerifiedBadge compact />}
                  </span>
                  <span className={cn(META, "mt-0.5 block")}>
                    {m.role === "owner" ? "Owner" : "Editor"} · <RelativeTime date={m.joinedAt} prefix="Joined" />
                  </span>
                </div>
                {isOwner && m.role === "editor" && (
                  <span className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      aria-disabled={pending || handing || undefined}
                      aria-haspopup="dialog"
                      onClick={() => {
                        if (pending || handing) return;
                        setError(null);
                        setHandover({ userId: m.userId, name });
                      }}
                      className={buttonClass({ variant: "quiet", size: "xs" })}
                    >
                      <Crown aria-hidden="true" strokeWidth={1.5} />
                      Make owner<span className="sr-only"> {name}</span>
                    </button>
                    <button
                      type="button"
                      aria-disabled={pending || handing || undefined}
                      aria-haspopup="dialog"
                      onClick={() => {
                        if (pending || handing) return;
                        setError(null);
                        setRemoving({ userId: m.userId, name });
                      }}
                      className={buttonClass({ variant: "quiet", size: "xs" })}
                    >
                      <UserMinus aria-hidden="true" strokeWidth={1.5} />
                      Remove<span className="sr-only"> {name}</span>
                    </button>
                  </span>
                )}
                {!isOwner && you && (
                  <button
                    type="button"
                    aria-disabled={pending || undefined}
                    aria-haspopup="dialog"
                    onClick={() => {
                      if (pending) return;
                      setConfirmLeave(true);
                    }}
                    className={buttonClass({ variant: "danger", size: "xs" })}
                  >
                    Leave team
                  </button>
                )}
              </RemovableItem>
            );
          })}
        </ul>
        <SectionError>{error?.section === "members" ? error.text : null}</SectionError>
      </section>

      {isOwner && (
        <section aria-labelledby="team-invite-title">
          <h2 id="team-invite-title" className={H3}>
            Invite a teammate
          </h2>
          <p className={cn(SMALL, "mt-1 text-ink-2")}>One-time link, valid for 7 days.</p>
          {link ? (
            <div className="mt-4 rounded-paper border border-rule-strong bg-paper-sheet p-4 duration-150 ease-out animate-in fade-in-0 slide-in-from-top-1 motion-reduce:animate-none">
              <label htmlFor={linkId} className={cn(SMALL, "block text-ink-2")}>
                Shown once. Copy it now.
              </label>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input
                  id={linkId}
                  readOnly
                  value={link.url}
                  onFocus={(e) => e.currentTarget.select()}
                  className={cn(INPUT, "font-mono text-xs sm:text-xs")}
                />
                <button type="button" onClick={copy} className={buttonClass({ variant: copied ? "secondary" : "primary" })}>
                  {copied ? <Check aria-hidden="true" strokeWidth={1.5} /> : <Copy aria-hidden="true" strokeWidth={1.5} />}
                  {copied ? "Copied" : "Copy link"}
                </button>
              </div>
              <span aria-live="polite" className="sr-only">
                {copied ? "Invite link copied" : ""}
              </span>
            </div>
          ) : null}
          <Button
            variant={link ? "secondary" : "primary"}
            onClick={makeLink}
            loading={making}
            loadingLabel="Creating…"
            className="mt-4"
          >
            <Link2 aria-hidden="true" strokeWidth={1.5} />
            {link ? "Create another link" : "Create invite link"}
          </Button>
          <SectionError>{error?.section === "invites" ? error.text : null}</SectionError>

          {invites.length > 0 && (
            <div className="mt-8">
              <p className={META}>Open invite links</p>
              <ul className="mt-2 divide-y divide-rule border-y border-rule">
                {invites.map((invite) => (
                  <RemovableItem
                    key={invite.id}
                    headingId="team-invite-title"
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                  >
                    <span className="text-sm leading-5 text-ink-2">
                      <RelativeTime date={invite.createdAt} prefix="Made" /> · expires{" "}
                      <RelativeTime date={invite.expiresAt} />
                    </span>
                    <button
                      type="button"
                      aria-disabled={pending || undefined}
                      onClick={() => run("invites", () => revokeInvite(invite.id), "Invite link revoked")}
                      className={buttonClass({ variant: "quiet", size: "xs" })}
                    >
                      Revoke
                      <span className="sr-only">
                        {" "}
                        the link that expires <RelativeTime date={invite.expiresAt} />
                      </span>
                    </button>
                  </RemovableItem>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {!isOwner && (
        <ConfirmDialog
          open={confirmLeave}
          title="Leave the team?"
          message="Your updates stay with the startup."
          confirmLabel="Leave team"
          danger
          onConfirm={leave}
          onClose={() => setConfirmLeave(false)}
        />
      )}

      {isOwner && (
        <ConfirmDialog
          open={removing !== null}
          title={`Remove ${removing?.name ?? "this teammate"}?`}
          message="They can't edit your startup anymore. Their updates stay."
          confirmLabel="Remove"
          danger
          onConfirm={() => {
            const gone = removing;
            setRemoving(null);
            if (gone) run("members", () => removeMember(gone.userId), "Teammate removed");
          }}
          onClose={() => setRemoving(null)}
        />
      )}

      {isOwner && (
        <PaperDialog
          open={handover !== null}
          onClose={() => setHandover(null)}
          busy={handing}
          labelledBy={handoverTitleId}
          size="sm"
        >
          <div className="p-5 sm:p-6">
            <h2 id={handoverTitleId} className={cn(H3, "pr-10 [overflow-wrap:anywhere]")}>
              Make {handover?.name ?? "this teammate"} the owner?
            </h2>
            <p className={cn(SMALL, "mt-2 text-ink-2")}>
              You stay on as an editor.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button variant="primary" loading={handing} loadingLabel="Handing over…" onClick={confirmHandover}>
                Make owner
              </Button>
              <Button variant="quiet" disabled={handing} onClick={() => setHandover(null)}>
                Cancel
              </Button>
            </div>
          </div>
        </PaperDialog>
      )}
    </div>
  );
}
