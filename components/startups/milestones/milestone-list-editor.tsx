"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import {
  addMilestone,
  removeMilestone,
  updateMilestone,
  type MilestoneFormState,
  type RemoveMilestoneState,
} from "@/app/startups/[id]/milestones/actions";
import { MILESTONE_FOCUS, MilestoneForm } from "@/components/startups/milestones/milestone-form";
import { Button } from "@/components/ui/button";
import { MAX_MILESTONES, dateToMonth, formatMonth, milestoneKindLabel, type Milestone } from "@/lib/milestones";
import { cn } from "@/lib/utils";

// The owner's view of a startup's journey on its edit page: the milestones,
// oldest first, each with Edit (in place) and Remove (with an inline confirm),
// and a form to add one. The page re-renders with the new list after each
// change (the actions revalidate it); this keeps focus and announcements sensible.

export type EditableMilestone = Pick<Milestone, "id" | "kind" | "title" | "details" | "happened_on">;

const ADD_PREFIX = "milestone-new";
const editButtonId = (id: string) => `milestone-${id}-edit`;
const removeInitial: RemoveMilestoneState = { status: "idle" };
const GHOST = cn("text-zinc-300 hover:bg-white/10 hover:text-white", MILESTONE_FOCUS);

export function MilestoneListEditor({
  startupId,
  milestones,
  maxMonth,
}: {
  startupId: string;
  /** Oldest first. */
  milestones: EditableMilestone[];
  /** The latest month accepted ("2026-12"). */
  maxMonth: string;
}) {
  const addAction = useMemo(() => addMilestone.bind(null, startupId), [startupId]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  // Where focus goes next (applied once rendered). An object, so asking again for the same place still works.
  const [focusRequest, setFocusRequest] = useState<{ id: string } | null>(null);
  // A removal in flight: once the list comes back without it, announce it and move focus on.
  const [removal, setRemoval] = useState<{ id: string; title: string; focusId: string } | null>(null);
  if (removal && !milestones.some((m) => m.id === removal.id)) {
    setRemoval(null);
    setAnnouncement(`Removed “${removal.title}” from the journey.`);
    setFocusRequest({ id: removal.focusId });
  }

  useEffect(() => {
    if (focusRequest) document.getElementById(focusRequest.id)?.focus();
  }, [focusRequest]);

  // Links to /startups/[id]/edit#journey: the section streams in after the
  // page loads, so scroll to it once it's here.
  useEffect(() => {
    if (window.location.hash === "#journey") document.getElementById("journey")?.scrollIntoView();
  }, []);

  const full = milestones.length >= MAX_MILESTONES;

  return (
    <div>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {milestones.length > 0 ? (
        <ol className="divide-y divide-white/10 border-y border-white/10" aria-label="Milestones, oldest first">
          {milestones.map((m, i) => (
            <MilestoneRow
              key={m.id}
              startupId={startupId}
              milestone={m}
              maxMonth={maxMonth}
              editing={editingId === m.id}
              onEdit={() => setEditingId(m.id)}
              onCancelEdit={() => {
                setEditingId(null);
                setFocusRequest({ id: editButtonId(m.id) });
              }}
              onSaved={(state) => {
                setEditingId(null);
                setAnnouncement(state.message ?? "Saved.");
                setFocusRequest({ id: editButtonId(m.id) });
              }}
              onRemoving={() => {
                // Next the following milestone, else the one before, else the add form.
                const neighbour = milestones[i + 1] ?? milestones[i - 1];
                setRemoval({
                  id: m.id,
                  title: m.title,
                  focusId: neighbour ? editButtonId(neighbour.id) : `${ADD_PREFIX}-kind`,
                });
              }}
            />
          ))}
        </ol>
      ) : (
        <p className="rounded-xl border border-dashed border-white/15 px-4 py-5 text-sm text-zinc-300">
          No milestones yet. Start with the month you founded it, then add the steps since: first users, a
          launch, a round, a key hire.
        </p>
      )}

      <div className="mt-8">
        <MilestoneForm
          action={addAction}
          idPrefix={ADD_PREFIX}
          legend="Add a milestone"
          mode="add"
          maxMonth={maxMonth}
          disabled={full}
          onSuccess={(state) => setAnnouncement(state.message ?? "")}
        />
        {full && (
          <p className="mt-3 text-sm text-zinc-400">
            That&apos;s the most a journey can hold ({MAX_MILESTONES}). Remove one to add another.
          </p>
        )}
      </div>
    </div>
  );
}

function MilestoneRow({
  startupId,
  milestone,
  maxMonth,
  editing,
  onEdit,
  onCancelEdit,
  onSaved,
  onRemoving,
}: {
  startupId: string;
  milestone: EditableMilestone;
  maxMonth: string;
  editing: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onSaved: (state: MilestoneFormState) => void;
  onRemoving: () => void;
}) {
  const { id, kind, title, details, happened_on } = milestone;
  const updateAction = useMemo(() => updateMilestone.bind(null, startupId, id), [startupId, id]);
  const removeAction = useMemo(() => removeMilestone.bind(null, startupId, id), [startupId, id]);
  const [removeState, removeFormAction, removing] = useActionState(removeAction, removeInitial);

  const [confirming, setConfirming] = useState(false);
  const [focusTarget, setFocusTarget] = useState<{ el: "confirm" | "remove" } | null>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const removeRef = useRef<HTMLButtonElement>(null);

  // If removing failed, step back out of the confirm and say why (next to Remove).
  const [seenRemoveState, setSeenRemoveState] = useState(removeState);
  if (removeState !== seenRemoveState) {
    setSeenRemoveState(removeState);
    if (removeState.status === "error") {
      setConfirming(false);
      setFocusTarget({ el: "remove" });
    }
  }

  useEffect(() => {
    if (!focusTarget) return;
    (focusTarget.el === "confirm" ? confirmRef : removeRef).current?.focus();
  }, [focusTarget]);

  function cancelConfirm() {
    setConfirming(false);
    setFocusTarget({ el: "remove" });
  }

  if (editing) {
    return (
      <li className="py-5">
        <p className="mb-4 text-sm text-zinc-300">
          Editing <span className="font-medium text-white">{title}</span>
        </p>
        <MilestoneForm
          action={updateAction}
          idPrefix={`milestone-${id}`}
          legend={`Edit “${title}”`}
          mode="edit"
          maxMonth={maxMonth}
          initialValues={{ kind, month: dateToMonth(happened_on), title, details: details ?? "" }}
          onSuccess={onSaved}
          onCancel={onCancelEdit}
          className="rounded-xl border border-white/10 bg-white/[0.02] p-4"
        />
      </li>
    );
  }

  return (
    <li className="py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <p className="text-xs text-zinc-400">
            <time dateTime={dateToMonth(happened_on)}>{formatMonth(happened_on)}</time>
            <span aria-hidden="true"> · </span>
            <span className="sr-only">, </span>
            {milestoneKindLabel(kind)}
          </p>
          <p className="mt-1 break-words font-medium text-zinc-100">{title}</p>
          {details && <p className="mt-1 whitespace-pre-line break-words text-sm text-zinc-300">{details}</p>}
        </div>

        {confirming ? (
          <form
            action={removeFormAction}
            onSubmit={onRemoving}
            onKeyDown={(e) => {
              if (e.key === "Escape" && !removing) {
                e.preventDefault();
                cancelConfirm();
              }
            }}
            className="flex shrink-0 flex-wrap items-center gap-2"
          >
            <span className="text-sm text-zinc-300">Remove this milestone?</span>
            <Button
              ref={confirmRef}
              type="submit"
              size="sm"
              variant="destructive"
              disabled={removing}
              className={MILESTONE_FOCUS}
            >
              {removing ? "Removing…" : "Confirm remove"}
              <span className="sr-only"> “{title}”</span>
            </Button>
            <Button type="button" size="sm" variant="ghost" disabled={removing} onClick={cancelConfirm} className={GHOST}>
              Keep it
            </Button>
          </form>
        ) : (
          <div className="flex shrink-0 items-center gap-1 sm:-mr-2">
            <Button id={editButtonId(id)} type="button" size="sm" variant="ghost" onClick={onEdit} className={GHOST}>
              <Pencil aria-hidden="true" />
              Edit<span className="sr-only"> “{title}”</span>
            </Button>
            <Button
              ref={removeRef}
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setConfirming(true);
                setFocusTarget({ el: "confirm" });
              }}
              className={GHOST}
            >
              <Trash2 aria-hidden="true" />
              Remove<span className="sr-only"> “{title}”</span>
            </Button>
          </div>
        )}
      </div>
      <p aria-live="polite" className="text-sm text-red-300 empty:hidden">
        {removeState.status === "error" ? removeState.message : ""}
      </p>
    </li>
  );
}
