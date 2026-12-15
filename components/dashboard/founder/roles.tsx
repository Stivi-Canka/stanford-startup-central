"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { deleteRole, setRoleOpen, type RoleActionResult } from "@/app/actions/roles";
import { FOUNDER_INBOX_PATH } from "@/components/dashboard/founder/states";
import { buttonClass } from "@/components/paper/button";
import { PaperDialog } from "@/components/paper/dialog";
import { EmptyState } from "@/components/paper/empty";
import { PaperTag } from "@/components/paper/marks";
import { RelativeTime } from "@/components/paper/relative-time";
import { useToast } from "@/components/paper/toast";
import { H3, LINK, META, TOUCH_LINK } from "@/components/paper/tokens";
import { formatComp, formatEquity, roleAnchor, roleFacts, type StartupRole } from "@/lib/roles";
import { startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { RoleForm } from "./role-form";

// The founder dashboard's Roles tab: add a role, then edit, close, reopen or
// delete it. Open roles show on the dossier and the public Open roles board and
// add a Hiring badge to the startup's folder; applications arrive in the Inbox.

const applicantsLabel = (n: number) => (n === 1 ? "1 applicant" : `${n} applicants`);

export function RolesPanel({
  roles,
  applicants,
  slug,
  listed,
}: {
  roles: StartupRole[];
  /** Applications per role id. */
  applicants: Record<string, number>;
  slug: string;
  /** Whether the startup is listed (open roles are public only then). */
  listed: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<StartupRole | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const editTitleId = useId();
  const addTitleId = useId();
  const openCount = roles.filter((r) => r.is_open).length;

  const run = (roleId: string, work: () => Promise<RoleActionResult>, done: string) => {
    if (busyId) return;
    setError(null);
    setBusyId(roleId);
    startTransition(async () => {
      const result = await work();
      setBusyId(null);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast({ message: done, tone: "ok" });
      router.refresh();
    });
  };

  const saved = (message: string) => {
    setAdding(false);
    setEditing(null);
    setError(null);
    toast({ message, tone: "ok" });
    router.refresh();
  };

  const remove = (role: StartupRole) => {
    const count = applicants[role.id] ?? 0;
    const warning =
      count > 0
        ? `Delete "${role.title}"? Its ${applicantsLabel(count)} will be deleted too. This can't be undone. To stop new applications and keep them, close the role instead.`
        : `Delete "${role.title}"? Any applications to it will be deleted too. This can't be undone.`;
    if (!window.confirm(warning)) return;
    run(role.id, () => deleteRole(role.id), "Role deleted");
  };

  return (
    <div className="space-y-10">
      <section aria-labelledby="roles-title">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="min-w-0 max-w-xl">
            <h2 id="roles-title" className={H3}>
              Roles
            </h2>
            <p className="mt-1 text-[15px] leading-[22px] text-ink-2">
              Open roles show on your dossier and the public Open roles board, and add a Hiring badge to your startup.
              Applications arrive in your{" "}
              <Link href={FOUNDER_INBOX_PATH} className={LINK}>
                Inbox
              </Link>
              .
            </p>
            {!listed && roles.length > 0 && (
              <p className={cn(META, "mt-2")}>Your startup is hidden, so its roles aren&apos;t public right now.</p>
            )}
          </div>
          {!adding && roles.length > 0 && (
            <button type="button" onClick={() => setAdding(true)} className={buttonClass({ variant: "primary" })}>
              <Plus aria-hidden="true" strokeWidth={1.5} />
              Add a role
            </button>
          )}
        </div>

        {adding && (
          <section
            aria-labelledby={addTitleId}
            className="mt-6 rounded-paper border border-rule-strong bg-paper-board p-4 sm:p-5"
          >
            <h3 id={addTitleId} className={cn(H3, "mb-5")}>
              Add a role
            </h3>
            <RoleForm onDone={saved} onCancel={() => setAdding(false)} />
          </section>
        )}

        {roles.length === 0 ? (
          !adding && (
            <EmptyState
              className="mt-6"
              title="No roles yet"
              message="Add the first role you're hiring for. Students can apply from your dossier."
              action={
                <button type="button" onClick={() => setAdding(true)} className={buttonClass({ variant: "primary" })}>
                  <Plus aria-hidden="true" strokeWidth={1.5} />
                  Add a role
                </button>
              }
            />
          )
        ) : (
          <>
            <p className={cn(META, "mt-6")}>
              {openCount === 1 ? "1 open role" : `${openCount} open roles`}
              {roles.length > openCount ? `, ${roles.length - openCount} closed` : ""}
            </p>
            <ul className="mt-2 divide-y divide-rule border-y border-rule">
              {roles.map((role) => {
                const facts = roleFacts(role);
                const pay = [formatComp(role), formatEquity(role)].filter(Boolean).join(", ");
                const count = applicants[role.id] ?? 0;
                const busy = busyId === role.id;
                return (
                  <li key={role.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="min-w-0 break-words text-[15px] font-semibold leading-[22px] text-ink">
                          {role.title}
                        </h3>
                        <PaperTag tone={role.is_open ? "ok" : "muted"}>{role.is_open ? "Open" : "Closed"}</PaperTag>
                      </div>
                      {facts.length > 0 && <p className="mt-1 text-sm leading-5 text-ink-2">{facts.join(" · ")}</p>}
                      {pay && <p className="mt-0.5 text-sm leading-5 text-ink-2">{pay}</p>}
                      {role.description && (
                        <p className="mt-2 line-clamp-2 whitespace-pre-line break-words text-sm leading-5 text-ink-3">
                          {role.description}
                        </p>
                      )}
                      <p className={cn(META, "mt-2 flex flex-wrap items-center gap-x-3 gap-y-1")}>
                        {count > 0 ? (
                          <Link href={FOUNDER_INBOX_PATH} className={cn(LINK, TOUCH_LINK, "text-ink-2")}>
                            {applicantsLabel(count)}
                          </Link>
                        ) : (
                          <span>No applicants yet</span>
                        )}
                        <RelativeTime date={role.created_at} prefix="Added" />
                        {role.is_open && listed && (
                          <Link
                            href={`${startupHref(slug)}#${roleAnchor(role.id)}`}
                            className={cn(LINK, TOUCH_LINK, "text-ink-2")}
                          >
                            View on dossier<span className="sr-only">: {role.title}</span>
                          </Link>
                        )}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-1 sm:-mr-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setEditing(role);
                        }}
                        aria-disabled={busy || undefined}
                        className={buttonClass({ variant: "quiet", size: "xs" })}
                      >
                        <Pencil aria-hidden="true" strokeWidth={1.5} />
                        Edit<span className="sr-only"> {role.title}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          run(
                            role.id,
                            () => setRoleOpen(role.id, !role.is_open),
                            role.is_open ? "Role closed" : "Role reopened",
                          )
                        }
                        aria-disabled={busy || undefined}
                        className={buttonClass({ variant: "quiet", size: "xs", loading: busy })}
                      >
                        {role.is_open ? "Close" : "Reopen"}
                        <span className="sr-only"> {role.title}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(role)}
                        aria-disabled={busy || undefined}
                        className={buttonClass({ variant: "quiet", size: "xs", className: "text-danger hover:text-danger" })}
                      >
                        <Trash2 aria-hidden="true" strokeWidth={1.5} />
                        Delete<span className="sr-only"> {role.title}</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        <p aria-live="polite" className={error ? "mt-3 text-sm leading-5 text-danger" : "sr-only"}>
          {error}
        </p>
      </section>

      <PaperDialog open={editing !== null} onClose={() => setEditing(null)} labelledBy={editTitleId} size="md">
        {editing && (
          <div className="p-5 sm:p-8">
            <h2 id={editTitleId} className={cn(H3, "mb-5 pr-10")}>
              Edit role
            </h2>
            <RoleForm key={editing.id} role={editing} onDone={saved} onCancel={() => setEditing(null)} />
          </div>
        )}
      </PaperDialog>
    </div>
  );
}
