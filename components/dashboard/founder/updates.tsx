"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useCallback, useEffect, useId, useRef, useState } from "react";
import { deleteUpdate, postUpdate, saveUpdate } from "@/app/dashboard/startup/updates/actions";
import type { ActionState } from "@/components/dashboard/founder/startup-model";
import {
  normalizeBody,
  validateUpdate,
  type UpdateField,
  type UpdateFormState,
} from "@/components/dashboard/founder/update-model";
import { Button, buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { StatusTag } from "@/components/paper/marks";
import { Field, Input, Textarea } from "@/components/paper/field";
import { useFocusFirstError } from "@/components/paper/form";
import { RelativeTime } from "@/components/paper/relative-time";
import { SaveRow } from "@/components/paper/save-row";
import { useToast } from "@/components/paper/toast";
import { BODY, H3, LINK, META } from "@/components/paper/tokens";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import { charLength } from "@/lib/startups";
import { UPDATE_BODY_MAX, UPDATE_TITLE_MAX, wasEdited } from "@/lib/updates";
import { cn } from "@/lib/utils";
import { FOUNDER_UPDATES_PATH } from "./states";

// Founder's Updates tab (DESIGN.md): composer on board stock, then the
// founder's updates newest first, each with inline Edit and Delete confirm.
// Actions answer with state rather than redirecting so interactions stay fluid.

export type EditorUpdate = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  updated_at: string;
  /** Hidden by moderators: only the team sees it, tagged. */
  moderation_hidden?: boolean;
};

const idleUpdate: UpdateFormState = { status: "idle" };
const idle: ActionState = { status: "idle" };

const cleanTitle = (value: string) => value.replace(/\s+/g, " ").trim();
const titleLength = (value: string) => charLength(cleanTitle(value));
const bodyLength = (value: string) => charLength(normalizeBody(value));

/** The date column of a row, as the dossier has it. From 560px the date takes its own column. */
const ROW =
  "grid scroll-mt-24 gap-1.5 border-b border-rule py-5 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-4";

export function UpdatesSection({
  enabled,
  updates,
  total,
  failed,
  staleSince,
  className,
}: {
  /** False until the startup exists: an empty state points to the editor instead. */
  enabled: boolean;
  updates: EditorUpdate[];
  total: number;
  failed?: boolean;
  /** The newest update's created_at when it's over 30 days old (worked out on the server), else null. */
  staleSince?: string | null;
  className?: string;
}) {
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);

  return (
    <section aria-labelledby={headingId} className={cn("min-w-0", className)}>
      <h2 id={headingId} ref={headingRef} tabIndex={-1} className="sr-only outline-none">
        Updates
      </h2>
      {enabled && staleSince && <StaleNotice since={staleSince} />}
      {enabled ? (
        <Composer disabled={false} />
      ) : (
        <EmptyState
          title="Create your listing"
          message="Create your startup listing to post progress updates."
          action={
            <Link href="/dashboard" className={buttonClass()}>
              Create your startup
            </Link>
          }
        />
      )}
      {enabled &&
        (failed ? (
          <div role="alert" className="mt-8 border-t border-rule pt-8">
            <EmptyState
              message="Couldn't load your updates."
              action={
                <a href={FOUNDER_UPDATES_PATH} className={buttonClass({ variant: "secondary" })}>
                  Try again
                </a>
              }
            />
          </div>
        ) : updates.length === 0 ? (
          <p className="mt-6 text-sm leading-5 text-ink-2">Your first update shows on your dossier and in followers&apos; feeds.</p>
        ) : (
          <UpdatesList updates={updates} total={total} headingRef={headingRef} />
        ))}
    </section>
  );
}

/** The composer's title field, which the stale-update notice's link focuses. */
const COMPOSER_TITLE_ID = "new-update-title";

/**
 * A quiet nudge above the composer when the newest update is over 30 days old.
 * Never mentions how many people follow (founders never see followers).
 */
function StaleNotice({ since }: { since: string }) {
  return (
    <p className="mb-6 rounded-paper border border-rule bg-paper-board px-4 py-3 text-sm leading-5 text-ink-2">
      Last update posted <RelativeTime date={since} />.{" "}
      <a
        href={`#${COMPOSER_TITLE_ID}`}
        onClick={(event) => {
          const field = document.getElementById(COMPOSER_TITLE_ID);
          if (!field) return;
          event.preventDefault();
          field.focus();
        }}
        className={cn(LINK, "font-medium")}
      >
        Post an update
      </a>
    </p>
  );
}

function Composer({ disabled }: { disabled: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const [state, formAction, pending] = useActionState(postUpdate, idleUpdate);
  const ids = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<UpdateField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  useFocusFirstError(formRef, state);

  const dirty = cleanTitle(title).length > 0 || normalizeBody(body).length > 0;
  useUnsavedChangesWarning(dirty);

  const lastStateRef = useRef(state);
  useEffect(() => {
    if (lastStateRef.current === state) return;
    lastStateRef.current = state;

    if (state.status === "posted") {
      setTitle("");
      setBody("");
      setFieldErrors({});
      setFormError(null);
      // SaveRow says "Update posted" in place, so no toast (DESIGN.md §6.7).
      setSavedMessage(state.message ?? "Update posted");
      router.refresh();
    } else if (state.status === "error") {
      setSavedMessage(null);
      const nextErrors = state.errors ?? {};
      if (Object.keys(nextErrors).length > 0) {
        setFieldErrors(nextErrors);
        setFormError(null);
      } else {
        setFieldErrors({});
        setFormError(state.message ?? "Couldn't post your update. Please try again.");
      }
      toast({ message: state.message ?? "Couldn't post your update. Please try again.", tone: "danger" });
    }
  }, [state, router, toast]);

  function clearField(field: UpdateField) {
    setSavedMessage(null);
    setFormError(null);
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function submitForm() {
    if (pending || disabled) return;
    const nextErrors = validateUpdate({ title: cleanTitle(title), body: normalizeBody(body) });
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setFormError(null);
      setSavedMessage(null);
      requestAnimationFrame(() => {
        formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']:enabled")?.focus();
      });
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setSavedMessage(null);
    const fd = new FormData();
    fd.set("title", title);
    fd.set("body", body);
    startTransition(() => formAction(fd));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitForm();
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      aria-busy={pending || undefined}
      className="rounded-paper border border-rule-strong bg-paper-board p-5"
    >
      <fieldset disabled={disabled} className="min-w-0 space-y-4">
        <legend className={cn(H3, "mb-1")}>New update</legend>
        {disabled && (
          <p className="text-[15px] leading-[22px] text-ink-2">
            Create your startup on the Startup tab first to post updates.
          </p>
        )}
        <Field id={COMPOSER_TITLE_ID} label="Title" count={titleLength(title)} max={UPDATE_TITLE_MAX} error={fieldErrors.title}>
          {(control) => (
            <Input
              {...control}
              name="title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                clearField("title");
              }}
              onBlur={() => {
                if (titleLength(title) > UPDATE_TITLE_MAX) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    title: `Keep the title to ${UPDATE_TITLE_MAX} characters or fewer.`,
                  }));
                }
              }}
              placeholder="What changed"
              autoComplete="off"
            />
          )}
        </Field>
        <Field
          id={`${ids}-body`}
          label="Details"
          count={bodyLength(body)}
          max={UPDATE_BODY_MAX}
          error={fieldErrors.body}
        >
          {(control) => (
            <Textarea
              {...control}
              name="body"
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                clearField("body");
              }}
              onBlur={() => {
                if (bodyLength(body) > UPDATE_BODY_MAX) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    body: `Keep the update to ${UPDATE_BODY_MAX.toLocaleString("en-US")} characters or fewer.`,
                  }));
                }
              }}
              className="min-h-28"
            />
          )}
        </Field>
        <SaveRow
          label="Post update"
          pendingLabel="Posting…"
          pending={pending}
          dirty={dirty}
          disabled={disabled}
          savedMessage={savedMessage}
          error={formError}
          onRetry={submitForm}
        />
      </fieldset>
    </form>
  );
}

function UpdatesList({
  updates,
  total,
  headingRef,
}: {
  updates: EditorUpdate[];
  total: number;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [deleteState, deleteAction, deleting] = useActionState(deleteUpdate, idle);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const lastDeleteIdRef = useRef<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  /** After an edit closes or a confirm is cancelled: the row whose Edit or Delete button takes focus back. */
  const refocus = useRef<{ id: string; button: "edit" | "delete" } | null>(null);
  const [deleted, setDeleted] = useState(0);

  const lastDeleteStateRef = useRef(deleteState);
  useEffect(() => {
    if (lastDeleteStateRef.current === deleteState) return;
    lastDeleteStateRef.current = deleteState;
    setDeletingId(null);
    if (deleteState.status === "success") {
      setConfirmId(null);
      lastDeleteIdRef.current = null;
      const text = deleteState.message ?? "Update deleted";
      setNotice({ tone: "ok", text });
      setDeleted((n) => n + 1);
      toast({ message: text, tone: "ok" });
      router.refresh();
    } else if (deleteState.status === "error") {
      const text = deleteState.message ?? "Couldn't delete the update. Please try again.";
      setNotice({ tone: "error", text });
      toast({ message: text, tone: "danger" });
    }
  }, [deleteState, router, toast]);

  // The deleted row is gone: put focus on the section's heading.
  useEffect(() => {
    if (deleted > 0) headingRef.current?.focus();
  }, [deleted, headingRef]);

  useEffect(() => {
    const target = refocus.current;
    if (!target) return;
    refocus.current = null;
    listRef.current?.querySelector<HTMLElement>(`[data-row="${target.id}"][data-action="${target.button}"]`)?.focus();
  }, [editingId, confirmId]);

  // Older links (/dashboard/startup/updates/<id>) arrive as #update-<id>: open that update's form.
  useEffect(() => {
    const match = /^#update-([0-9a-f-]{36})$/i.exec(window.location.hash);
    const id = match?.[1].toLowerCase();
    if (id && updates.some((u) => u.id === id)) {
      setEditingId(id);
      document.getElementById(`update-${id}`)?.scrollIntoView({ block: "start" });
    }
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const closeEdit = useCallback((id: string) => {
    refocus.current = { id, button: "edit" };
    setEditingId(null);
  }, []);

  function confirmDelete(id: string) {
    if (deleting) return;
    lastDeleteIdRef.current = id;
    setDeletingId(id);
    setNotice(null);
    const formData = new FormData();
    formData.set("update_id", id);
    startTransition(() => deleteAction(formData));
  }

  return (
    <>
      {notice?.tone === "error" ? (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <p className="text-sm leading-5 text-danger">{notice.text}</p>
          {lastDeleteIdRef.current && !deleting && (
            <Button
              type="button"
              variant="secondary"
              size="xs"
              onClick={() => {
                if (lastDeleteIdRef.current) confirmDelete(lastDeleteIdRef.current);
              }}
            >
              Retry
            </Button>
          )}
        </div>
      ) : (
        // The deleted row leaves, so the toast carries the visible answer; this
        // line only announces it.
        <p aria-live="polite" className="sr-only">
          {notice?.text}
        </p>
      )}
      <ol ref={listRef} className="mt-8 border-t border-rule">
        {updates.map((update) => {
          const editing = editingId === update.id;
          const confirming = confirmId === update.id;
          const busy = deleting && deletingId === update.id;
          return (
            <li key={update.id} id={`update-${update.id}`} className={ROW}>
              <p className={cn(META, "sm:pt-[5px]")}>
                <RelativeTime date={update.created_at} />
                {wasEdited(update) && <span className="ml-3 sm:ml-0 sm:mt-1 sm:block">Edited</span>}
              </p>
              <div className="min-w-0">
                {editing ? (
                  <EditUpdateForm update={update} onClose={closeEdit} />
                ) : (
                  <>
                    {update.moderation_hidden && (
                      <StatusTag tone="danger" className="mb-1.5">
                        Hidden by moderators
                      </StatusTag>
                    )}
                    <h3 className={cn(H3, "break-words")}>{update.title}</h3>
                    <p className={cn(BODY, "mt-1.5 max-w-[66ch] whitespace-pre-line break-words")}>{update.body}</p>
                    {confirming ? (
                      <div
                        role="group"
                        aria-label={`Delete “${update.title}”`}
                        className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-paper border border-rule bg-paper-board px-4 py-3 duration-150 ease-out animate-in fade-in-0 slide-in-from-top-1 motion-reduce:animate-none"
                        onKeyDown={(event) => {
                          if (event.key === "Escape" && !busy) {
                            event.preventDefault();
                            refocus.current = { id: update.id, button: "delete" };
                            setConfirmId(null);
                          }
                        }}
                      >
                        <p className="mr-auto text-sm leading-5 text-ink">Permanently delete this update?</p>
                        <span className="flex gap-2">
                          <Button
                            variant="quiet"
                            size="xs"
                            disabled={busy}
                            onClick={() => {
                              refocus.current = { id: update.id, button: "delete" };
                              setConfirmId(null);
                            }}
                          >
                            Cancel
                          </Button>
                          <ConfirmButton busy={busy} onClick={() => confirmDelete(update.id)} />
                        </span>
                      </div>
                    ) : (
                      <span className="-ml-2.5 mt-2 flex gap-1">
                        <Button
                          variant="quiet"
                          size="xs"
                          data-row={update.id}
                          data-action="edit"
                          onClick={() => {
                            setNotice(null);
                            setConfirmId(null);
                            setEditingId(update.id);
                          }}
                        >
                          Edit<span className="sr-only"> &ldquo;{update.title}&rdquo;</span>
                        </Button>
                        <Button
                          variant="quiet"
                          size="xs"
                          data-row={update.id}
                          data-action="delete"
                          className="text-danger hover:text-danger"
                          onClick={() => {
                            setNotice(null);
                            setConfirmId(update.id);
                          }}
                        >
                          Delete<span className="sr-only"> &ldquo;{update.title}&rdquo;</span>
                        </Button>
                      </span>
                    )}
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {total > updates.length && (
        <p className={cn(META, "mt-4")}>
          Showing the newest {updates.length} of {total.toLocaleString("en-US")}.
        </p>
      )}
    </>
  );
}

/** "Delete update", focused when the confirm opens. */
function ConfirmButton({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <Button
      ref={ref}
      variant="danger"
      size="xs"
      loading={busy}
      loadingLabel="Deleting…"
      onClick={() => !busy && onClick()}
    >
      Delete update
    </Button>
  );
}

function EditUpdateForm({ update, onClose }: { update: EditorUpdate; onClose: (id: string) => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const [state, formAction, pending] = useActionState(saveUpdate, idleUpdate);
  const ids = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(update.title);
  const [body, setBody] = useState(update.body);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<UpdateField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  useFocusFirstError(formRef, state);

  const dirty =
    cleanTitle(title) !== cleanTitle(update.title) || normalizeBody(body) !== normalizeBody(update.body);
  useUnsavedChangesWarning(dirty);

  useEffect(() => titleRef.current?.focus(), []);

  const lastStateRef = useRef(state);
  useEffect(() => {
    if (lastStateRef.current === state) return;
    lastStateRef.current = state;

    if (state.status === "saved") {
      toast({ message: "Update saved", tone: "ok" });
      router.refresh();
      onClose(update.id);
    } else if (state.status === "error") {
      const nextErrors = state.errors ?? {};
      if (Object.keys(nextErrors).length > 0) {
        setFieldErrors(nextErrors);
        setFormError(null);
      } else {
        setFieldErrors({});
        setFormError(state.message ?? "Couldn't save the update. Please try again.");
      }
      toast({ message: state.message ?? "Couldn't save the update. Please try again.", tone: "danger" });
    }
  }, [state, onClose, update.id, router, toast]);

  function clearField(field: UpdateField) {
    setFormError(null);
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function submitForm() {
    if (pending) return;
    const nextErrors = validateUpdate({ title: cleanTitle(title), body: normalizeBody(body) });
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setFormError(null);
      requestAnimationFrame(() => {
        formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']:enabled")?.focus();
      });
      return;
    }

    setFieldErrors({});
    setFormError(null);
    const fd = new FormData();
    fd.set("update_id", update.id);
    fd.set("title", title);
    fd.set("body", body);
    startTransition(() => formAction(fd));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitForm();
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      aria-busy={pending || undefined}
      aria-label={`Edit “${update.title}”`}
      className="space-y-4"
      onKeyDown={(event) => {
        if (event.key === "Escape" && !pending) {
          event.preventDefault();
          onClose(update.id);
        }
      }}
    >
      <input type="hidden" name="update_id" value={update.id} />
      <Field id={`${ids}-title`} label="Title" count={titleLength(title)} max={UPDATE_TITLE_MAX} error={fieldErrors.title}>
        {(control) => (
          <Input
            {...control}
            ref={titleRef}
            name="title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              clearField("title");
            }}
            onBlur={() => {
              const errs = validateUpdate({ title: cleanTitle(title), body: "ok" });
              if (errs.title) setFieldErrors((prev) => ({ ...prev, title: errs.title }));
            }}
            autoComplete="off"
          />
        )}
      </Field>
      <Field id={`${ids}-body`} label="Details" count={bodyLength(body)} max={UPDATE_BODY_MAX} error={fieldErrors.body}>
        {(control) => (
          <Textarea
            {...control}
            name="body"
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              clearField("body");
            }}
            onBlur={() => {
              const errs = validateUpdate({ title: "ok", body: normalizeBody(body) });
              if (errs.body) setFieldErrors((prev) => ({ ...prev, body: errs.body }));
            }}
            className="min-h-36"
          />
        )}
      </Field>
      <SaveRow
        label="Save update"
        size="sm"
        pending={pending}
        dirty={dirty}
        error={formError}
        onRetry={submitForm}
        secondaryAction={
          <Button variant="quiet" size="sm" disabled={pending} onClick={() => onClose(update.id)}>
            Cancel
          </Button>
        }
      />
    </form>
  );
}
