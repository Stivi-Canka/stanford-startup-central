"use client";

import { useActionState, useRef } from "react";
import { deleteUpdate } from "@/app/dashboard/startup/updates/actions";
import { APP_BUTTON } from "@/components/app/ui";
import type { ActionState } from "@/components/dashboard/founder/startup-model";
import { cn } from "@/lib/utils";

// "Delete" on an update, with a confirm step: a disclosure that opens a small
// panel with the real "Delete update" button. Works without JavaScript (it's a
// <details>); with it, Esc closes the panel and returns focus to "Delete".

const initialState: ActionState = { status: "idle" };

export function DeleteUpdateForm({ updateId, title }: { updateId: string; title: string }) {
  const [state, formAction, pending] = useActionState(deleteUpdate, initialState);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const summaryRef = useRef<HTMLElement>(null);

  return (
    <details
      ref={detailsRef}
      className="group min-w-0"
      onKeyDown={(e) => {
        if (e.key === "Escape" && detailsRef.current?.open) {
          e.preventDefault();
          detailsRef.current.open = false;
          summaryRef.current?.focus();
        }
      }}
    >
      <summary
        ref={summaryRef}
        className={cn(APP_BUTTON.ghost, "h-9 w-fit cursor-pointer list-none px-3 [&::-webkit-details-marker]:hidden [@media(pointer:coarse)]:h-11")}
      >
        <span className="group-open:hidden">
          Delete<span className="sr-only"> “{title}”</span>
        </span>
        <span className="hidden group-open:inline">
          Cancel<span className="sr-only">: keep “{title}”</span>
        </span>
      </summary>
      <form action={formAction} className="mt-2 grid max-w-md gap-3 rounded-sm border border-app-line-strong bg-app-raised p-4">
        <input type="hidden" name="update_id" value={updateId} />
        <p className="text-sm text-app-muted">
          Delete this update? It disappears from your dossier and from followers&apos; feeds. This can&apos;t be undone.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className={cn(APP_BUTTON.danger, "h-9 [@media(pointer:coarse)]:h-11")}>
            {pending ? "Deleting…" : "Delete update"}
          </button>
        </div>
        {state.status === "error" && (
          <p role="alert" className="text-sm text-app-danger">
            {state.message}
          </p>
        )}
      </form>
    </details>
  );
}
