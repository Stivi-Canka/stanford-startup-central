"use client";

import { Check, Copy, Link2, UserMinus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { createInvite, leaveTeam, removeMember, revokeInvite } from "@/app/actions/team";
import { buttonClass } from "@/components/paper/button";
import { INPUT } from "@/components/paper/field";
import { VerifiedBadge } from "@/components/paper/marks";
import { Monogram } from "@/components/paper/monogram";
import { RelativeTime } from "@/components/paper/relative-time";
import { useToast } from "@/components/paper/toast";
import { H3, META } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";
import type { OpenInvite, TeamMember } from "./connect-data";

// The founder's Team tab: who can edit the startup, and (for the owner) the
// one-time invite links. A new link is shown once, right after it is made:
// only its hash is stored.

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
  const [error, setError] = useState<string | null>(null);
  const linkId = useId();

  const run = (work: () => Promise<{ ok: boolean; error?: string }>, done?: string) => {
    setError(null);
    startTransition(async () => {
      const result = await work();
      if (!result.ok) {
        setError(result.error ?? "Something went wrong. Please try again.");
        return;
      }
      if (done) toast({ message: done, tone: "ok" });
      router.refresh();
    });
  };

  const makeLink = () => {
    setError(null);
    setCopied(false);
    startTransition(async () => {
      const result = await createInvite();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setLink({ url: result.url, expiresAt: result.expiresAt });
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
          Team
        </h2>
        <p className="mt-1 text-[15px] leading-[22px] text-ink-2">
          Everyone here can edit the listing, post updates and answer intro requests. Only the owner can invite, remove
          teammates or delete the startup.
        </p>
        <ul className="mt-5 divide-y divide-rule border-y border-rule">
          {members.map((m) => {
            const you = m.userId === viewerId;
            const name = m.name ?? (m.role === "owner" ? "Owner" : "Teammate");
            return (
              <li key={m.userId} className="flex flex-wrap items-center gap-3 py-3">
                <Monogram name={name} size="sm" tone="paper" />
                <div className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-semibold">
                    {name}
                    {you && <span className={META}>You</span>}
                    {m.verified && <VerifiedBadge compact />}
                  </span>
                  <span className={cn(META, "mt-0.5 block")}>
                    {m.role === "owner" ? "Owner" : "Editor"} · <RelativeTime date={m.joinedAt} prefix="Joined" />
                  </span>
                </div>
                {isOwner && m.role === "editor" && (
                  <button
                    type="button"
                    aria-disabled={pending || undefined}
                    onClick={() => run(() => removeMember(m.userId), `${name} was removed from the team`)}
                    className={buttonClass({ variant: "quiet", size: "xs" })}
                  >
                    <UserMinus aria-hidden="true" strokeWidth={1.5} />
                    Remove<span className="sr-only"> {name}</span>
                  </button>
                )}
                {!isOwner && you && (
                  <button
                    type="button"
                    aria-disabled={pending || undefined}
                    onClick={() => {
                      if (!window.confirm("Leave this startup's team? You'll lose access to edit it.")) return;
                      setError(null);
                      startTransition(async () => {
                        const result = await leaveTeam();
                        if (!result.ok) return setError(result.error);
                        toast({ message: "You left the team", tone: "ok" });
                        router.push("/dashboard");
                        router.refresh();
                      });
                    }}
                    className={buttonClass({ variant: "danger", size: "xs" })}
                  >
                    Leave team
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {isOwner && (
        <section aria-labelledby="team-invite-title">
          <h2 id="team-invite-title" className={H3}>
            Invite a teammate
          </h2>
          <p className="mt-1 text-[15px] leading-[22px] text-ink-2">
            Make a link and send it to them yourself. Each link works once and expires in 7 days.
          </p>
          {link ? (
            <div className="mt-4 rounded-paper border border-rule-strong bg-paper-sheet p-4">
              <label htmlFor={linkId} className={cn(META, "block")}>
                Copy it now: for safety it won&apos;t be shown again.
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
                {copied ? "Invite link copied" : ""}
              </span>
            </div>
          ) : null}
          <button
            type="button"
            onClick={makeLink}
            aria-disabled={pending || undefined}
            className={buttonClass({ variant: link ? "secondary" : "primary", loading: pending, className: "mt-4" })}
          >
            <Link2 aria-hidden="true" strokeWidth={1.5} />
            {link ? "Make another link" : "Make an invite link"}
          </button>

          {invites.length > 0 && (
            <div className="mt-8">
              <p className={META}>Open invite links</p>
              <ul className="mt-2 divide-y divide-rule border-y border-rule">
                {invites.map((invite) => (
                  <li key={invite.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                    <span className="text-sm leading-5 text-ink-2">
                      <RelativeTime date={invite.createdAt} prefix="Made" /> · expires{" "}
                      <RelativeTime date={invite.expiresAt} />
                    </span>
                    <button
                      type="button"
                      aria-disabled={pending || undefined}
                      onClick={() => run(() => revokeInvite(invite.id), "Invite link revoked")}
                      className={buttonClass({ variant: "quiet", size: "xs" })}
                    >
                      Revoke
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <p aria-live="polite" className={error ? "text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>
    </div>
  );
}
