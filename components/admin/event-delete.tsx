"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { deleteEvent } from "@/app/actions/admin-events";
import { Button } from "@/components/paper/button";
import { useToast } from "@/components/paper/toast";
import { GRID_12, H3 } from "@/components/paper/tokens";
import { reach } from "@/lib/reach";
import { cn } from "@/lib/utils";

// Delete event, at the end of the edit page: a quiet button that opens a
// confirm panel saying what goes with it (every application and review),
// then deletes and returns to the events list.

export function EventDelete({
  eventId,
  title,
  applicationCount,
  className,
}: {
  eventId: string;
  title: string;
  /** null when they couldn't be counted. */
  applicationCount: number | null;
  className?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const ids = useId();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  const panelId = `${ids}-panel`;

  useEffect(() => {
    if (open) confirmRef.current?.focus();
    else if (returnFocus.current) toggleRef.current?.focus();
    returnFocus.current = false;
  }, [open]);

  function close() {
    returnFocus.current = true;
    setOpen(false);
    setError(null);
  }

  function confirm() {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await reach(() => deleteEvent(eventId));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast({ message: "Event deleted", tone: "ok" });
      router.push("/admin/events");
    });
  }

  const applications =
    applicationCount === 0
      ? `This permanently deletes ${title}.`
      : applicationCount === null
        ? `This permanently deletes ${title} and any applications to it.`
        : `This permanently deletes ${title} and its ${applicationCount === 1 ? "application" : `${applicationCount.toLocaleString("en-US")} applications`}.`;

  return (
    <section aria-labelledby={`${ids}-heading`} className={cn(GRID_12, className)}>
      <div className="col-span-4 sm:col-span-8 lg:col-span-4">
        <h2 id={`${ids}-heading`} className={H3}>
          Delete
        </h2>
        <p className="mt-1 max-w-[36ch] text-sm leading-5 text-ink-2">Removes the event and its applications.</p>
      </div>
      <div className="col-span-4 sm:col-span-8 lg:col-span-8">
        {!open && (
          <Button
            ref={toggleRef}
            variant="danger"
            size="sm"
            aria-expanded={false}
            aria-controls={panelId}
            onClick={() => {
              setError(null);
              setOpen(true);
            }}
          >
            Delete event
          </Button>
        )}
        <div id={panelId} hidden={!open}>
          {open && (
            <div
              onKeyDown={(event) => {
                if (event.key === "Escape" && !pending) {
                  event.preventDefault();
                  close();
                }
              }}
              className="max-w-[640px] space-y-4 rounded-paper border border-rule-strong bg-paper-sheet p-5 duration-150 ease-out animate-in fade-in-0 slide-in-from-top-1 motion-reduce:animate-none"
            >
              <p className="text-sm leading-5 text-ink [overflow-wrap:anywhere]">
                {applications}
              </p>
              <p role="alert" className={error ? "text-sm leading-5 text-danger" : "sr-only"}>
                {error}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Button ref={confirmRef} variant="danger" loading={pending} loadingLabel="Deleting…" onClick={confirm}>
                  {error ? "Try again" : "Delete event"}
                </Button>
                <Button variant="quiet" aria-disabled={pending || undefined} onClick={close}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
