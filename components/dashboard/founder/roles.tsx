"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { deleteRole, setRoleOpen, type RoleActionResult } from "@/app/actions/roles";
import { FOUNDER_INBOX_PATH } from "@/components/dashboard/founder/states";
import { buttonClass } from "@/components/paper/button";
import { PaperDialog } from "@/components/paper/dialog";
import { EmptyState } from "@/components/paper/empty";
import { Facts } from "@/components/paper/facts";
import { StatusTag } from "@/components/paper/marks";
import { RelativeTime } from "@/components/paper/relative-time";
import { RemovableItem } from "@/components/paper/removable-item";
import { useToast } from "@/components/paper/toast";
import { H3, LABEL, LINK, META, SMALL, TABULAR, TOUCH_LINK } from "@/components/paper/tokens";
import { reach } from "@/lib/reach";
import { formatComp, formatEquity, roleAnchor, roleFacts, type StartupRole } from "@/lib/roles";
import { startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { ConfirmDialog } from "./confirm-dialog";
import { RoleForm } from "./role-form";

// The founder dashboard's Roles tab: add a role, then edit, close, reopen or
// delete it. Open roles show on the dossier and the public Open roles board and
// add a Hiring badge to the startup's folder; applications arrive in the Inbox.

const applicantsLabel = (n: number) => (n === 1 ? "1 applicant" : `${n} applicants`);
const applicationsLabel = (n: number) => (n === 1 ? "1 application" : `${n} applications`);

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
  // The role whose Delete is waiting for the confirm dialog.
  const [deleting, setDeleting] = useState<StartupRole | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  // Whether the open form has changes, and whether closing it is waiting for an answer.
  const [formDirty, setFormDirty] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const addRef = useRef<HTMLButtonElement>(null);
  const returnToAdd = useRef(false);
  const editTitleId = useId();
  const addTitleId = useId();
  const openCount = roles.filter((r) => r.is_open).length;

  // The add form is gone: the button that opened it is back, and takes focus.
  useEffect(() => {
    if (adding || !returnToAdd.current) return;
    returnToAdd.current = false;
    addRef.current?.focus();
  }, [adding]);

  const closeForm = () => {
    returnToAdd.current = adding;
    setAdding(false);
    setEditing(null);
    setFormDirty(false);
  };
  /** True when the form may close; otherwise asks about the changes first. */
  const mayClose = () => {
    if (!formDirty) return true;
    setDiscarding(true);
    return false;
  };

  const run = (roleId: string, work: () => Promise<RoleActionResult>, done: string) => {
    if (busyId) return;
    setError(null);
    setBusyId(roleId);
    startTransition(async () => {
      const result = await reach(work);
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
    closeForm();
    setError(null);
    toast({ message, tone: "ok" });
    router.refresh();
  };

  const remove = (role: StartupRole) => {
    setDeleting(null);
    run(role.id, () => deleteRole(role.id), "Role deleted");
  };
  const deletingCount = deleting ? (applicants[deleting.id] ?? 0) : 0;

  return (
    <div className="space-y-10">
      <section aria-labelledby="roles-title">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="min-w-0 max-w-xl">
            <h2 id="roles-title" className={H3}>
              Roles
            </h2>
            <p className={cn(SMALL, "mt-1 text-ink-2")}>
              Shown on your dossier and Open roles. Applicants land in{" "}
              <Link href={FOUNDER_INBOX_PATH} className={LINK}>
                Inbox
              </Link>
              .
            </p>
            {!listed && roles.length > 0 && (
              <p className={cn(SMALL, "mt-2 text-ink-3")}>Unlisted, so roles aren&apos;t public.</p>
            )}
          </div>
          {!adding && roles.length > 0 && (
            <button ref={addRef} type="button" onClick={() => setAdding(true)} className={buttonClass({ variant: "primary" })}>
              <Plus aria-hidden="true" strokeWidth={1.5} />
              Add a role
            </button>
          )}
        </div>

        {adding && (
          <section
            aria-labelledby={addTitleId}
            className="mt-6 rounded-paper border border-rule-strong bg-paper-board p-4 duration-150 ease-out animate-in fade-in-0 slide-in-from-top-1 motion-reduce:animate-none sm:p-5"
          >
            <h3 id={addTitleId} className={cn(H3, "mb-5")}>
              Add a role
            </h3>
            <RoleForm onDone={saved} onDirtyChange={setFormDirty} onCancel={() => mayClose() && closeForm()} />
          </section>
        )}

        {roles.length === 0 ? (
          !adding && (
            <EmptyState
              className="mt-6"
              title="No roles yet"
              message="Add an open role so students can apply from your dossier."
              action={
                <button ref={addRef} type="button" onClick={() => setAdding(true)} className={buttonClass({ variant: "primary" })}>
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
            {/* No rule under the list: the cofounder section below opens with its own. */}
            <ul className="mt-2 divide-y divide-rule border-t border-rule">
              {roles.map((role) => {
                const facts = roleFacts(role);
                const pay = [formatComp(role), formatEquity(role)].filter(Boolean).join(" · ");
                const count = applicants[role.id] ?? 0;
                const busy = busyId === role.id;
                return (
                  <RemovableItem
                    key={role.id}
                    headingId="roles-title"
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className={cn(H3, "min-w-0 break-words [text-wrap:balance]")}>{role.title}</h3>
                        <StatusTag tone={role.is_open ? "ok" : "muted"}>{role.is_open ? "Open" : "Closed"}</StatusTag>
                      </div>
                      <Facts items={facts} className={cn(LABEL, "mt-1.5 text-ink-3")} />
                      {pay && <p className={cn(LABEL, TABULAR, "mt-1 text-ink-2")}>{pay}</p>}
                      {role.description && (
                        <p className="mt-2 line-clamp-2 whitespace-pre-line break-words text-sm leading-5 text-ink-3">
                          {role.description}
                        </p>
                      )}
                      <p className={cn(META, "mt-2 flex flex-wrap items-center gap-x-3 gap-y-1")}>
                        {count > 0 ? (
                          <Link href={`${FOUNDER_INBOX_PATH}?role=${role.id}`} className={cn(LINK, TOUCH_LINK, "text-ink-2")}>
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
                    {/* Quiet buttons carry 10px of padding: pull them onto the text edge. */}
                    <div className="-ml-2.5 flex shrink-0 flex-wrap gap-1 sm:-mr-2.5 sm:ml-0">
                      <button
                        type="button"
                        onClick={() => {
                          if (busyId) return;
                          setError(null);
                          setEditing(role);
                        }}
                        aria-disabled={busyId !== null || undefined}
                        className={buttonClass({ variant: "quiet", size: "xs" })}
                      >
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
                        aria-disabled={busyId !== null || undefined}
                        className={buttonClass({ variant: "quiet", size: "xs", loading: busy })}
                      >
                        {role.is_open ? "Close" : "Reopen"}
                        <span className="sr-only"> {role.title}</span>
                      </button>
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        onClick={() => {
                          if (busyId) return;
                          setError(null);
                          setDeleting(role);
                        }}
                        aria-disabled={busyId !== null || undefined}
                        className={buttonClass({ variant: "quiet", size: "xs", className: "text-danger hover:text-danger" })}
                      >
                        Delete<span className="sr-only"> {role.title}</span>
                      </button>
                    </div>
                  </RemovableItem>
                );
              })}
            </ul>
          </>
        )}

        <p aria-live="polite" className={error ? "mt-3 text-sm leading-5 text-danger" : "sr-only"}>
          {error}
        </p>
      </section>

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete ${deleting?.title ?? "this role"}?`}
        message={
          deletingCount > 0
            ? `Deletes ${applicationsLabel(deletingCount)}. Close it to keep them.`
            : "This can't be undone."
        }
        confirmLabel="Delete role"
        danger
        onConfirm={() => deleting && remove(deleting)}
        onClose={() => setDeleting(null)}
      />

      <ConfirmDialog
        open={discarding}
        title="Discard your changes?"
        confirmLabel="Discard"
        danger
        onConfirm={() => {
          setDiscarding(false);
          closeForm();
        }}
        onClose={() => setDiscarding(false)}
      />

      <PaperDialog
        open={editing !== null}
        onClose={closeForm}
        mayClose={mayClose}
        labelledBy={editTitleId}
        size="md"
      >
        {editing && (
          <div className="p-5 sm:p-8">
            <h2 id={editTitleId} className={cn(H3, "mb-5 pr-10")}>
              Edit role
            </h2>
            <RoleForm
              role={editing}
              onDone={saved}
              onDirtyChange={setFormDirty}
              onCancel={() => mayClose() && closeForm()}
            />
          </div>
        )}
      </PaperDialog>
    </div>
  );
}
