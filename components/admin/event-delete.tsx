"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { deleteEvent } from "@/app/actions/admin-events";
import { Button } from "@/components/paper/button";
import { useToast } from "@/components/paper/toast";
import { H3 } from "@/components/paper/tokens";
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
  applicationCount: number;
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
      const result = await deleteEvent(eventId);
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
      ? "It has no applications yet."
      : `Its ${applicationCount === 1 ? "application" : `${applicationCount.toLocaleString("en-US")} applications`} and every review of ${applicationCount === 1 ? "it" : "them"} go with it.`;

  return (
    <section aria-labelledby={`${ids}-heading`} className={className}>
      <h2 id={`${ids}-heading`} className={cn(H3, "mb-2")}>
        Delete event
      </h2>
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
            className="max-w-[640px] space-y-4 rounded-paper border border-danger/40 bg-paper-sheet p-5"
          >
            <p className="text-[15px] leading-[22px] text-ink [overflow-wrap:anywhere]">
              This deletes {title} for everyone. {applications} It can&apos;t be undone.
            </p>
            <p role="alert" className={error ? "text-sm leading-5 text-danger" : "sr-only"}>
              {error}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button ref={confirmRef} variant="danger" loading={pending} loadingLabel="Deleting…" onClick={confirm}>
                {error ? "Try again" : "Delete event"}
              </Button>
              <Button variant="quiet" disabled={pending} onClick={close}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
