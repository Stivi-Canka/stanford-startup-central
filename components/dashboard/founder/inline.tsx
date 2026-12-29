"use client";

import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from "react";
import { FOCUS, META } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// The editor's inline fields (DESIGN.md): each value is typed where it shows,
// in the type it shows in, over a 1px dashed rule that says "editable". Hover
// darkens the rule; focus turns it solid ink plus the ring; an error turns it
// solid danger.

export const INLINE =
  "block w-full min-w-0 rounded-paper border-0 border-b border-dashed border-field bg-transparent px-0 py-0.5 text-ink placeholder:text-ink-3 transition-colors duration-120 ease-out hover:border-ink-2 focus-visible:border-solid focus-visible:border-ink aria-[invalid=true]:border-solid aria-[invalid=true]:border-danger disabled:cursor-not-allowed disabled:text-ink-3 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:py-2.5 " +
  FOCUS +
  " focus-visible:outline-offset-4";

/** Record values: UI 15/22. */
export const INLINE_VALUE = cn("text-base sm:text-[15px] leading-[22px]", INLINE);
/** Numbers in the record: tabular Schibsted Grotesk. */
export const INLINE_NUMBER = cn("font-sans text-base sm:text-[15px] leading-[22px] tabular-nums", INLINE);

/**
 * A one-line value that wraps like the text it becomes (the name, the
 * one-liner): a textarea that grows to its content, where Enter adds no line
 * break. The server folds any pasted line breaks into spaces.
 */
export const GrowingLine = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function GrowingLine({ className, onKeyDown, ...props }, forwarded) {
    const ref = useRef<HTMLTextAreaElement>(null);
    useImperativeHandle(forwarded, () => ref.current as HTMLTextAreaElement);
    useLayoutEffect(() => {
      const el = ref.current;
      if (!el) return;
      const fit = () => {
        el.style.height = "auto";
        el.style.height = `${el.scrollHeight}px`;
      };
      fit();
      const observer = new ResizeObserver(fit);
      observer.observe(el);
      return () => observer.disconnect();
    }, [props.value]);
    return (
      <textarea
        ref={ref}
        rows={1}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
          onKeyDown?.(event);
        }}
        className={cn("resize-none overflow-hidden", className)}
        {...props}
      />
    );
  },
);

/** One label/value row of the record, as the dossier draws it: a mono label column, then the value. */
export function EditRow({
  id,
  anchor,
  label,
  error,
  errorId,
  className,
  children,
}: {
  /** The control's id, so the label is a real <label>. */
  id?: string;
  /** The row's own id, for links into the editor (the listing checklist's STARTUP_CHECKLIST_HREFS). */
  anchor?: string;
  label: string;
  error?: string;
  errorId?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const Label = id ? "label" : "span";
  return (
    <div
      id={anchor}
      className={cn(
        "grid scroll-mt-24 grid-cols-[88px_minmax(0,1fr)] items-baseline gap-x-4 border-b border-rule py-3 sm:grid-cols-[112px_minmax(0,1fr)]",
        className,
      )}
    >
      <Label htmlFor={id} className={cn(META, "pt-[3px]")}>
        {label}
      </Label>
      <div className="min-w-0">
        {children}
        <InlineError id={errorId}>{error}</InlineError>
      </div>
    </div>
  );
}

/**
 * A field's error: Small 14 danger, linked from the field with aria-describedby.
 * The live region is always there, so an error that appears on blur is announced.
 */
export function InlineError({ id, children }: { id?: string; children?: React.ReactNode }) {
  return (
    <p id={id} aria-live="polite" className={cn("mt-1.5 text-sm leading-5 text-danger", !children && "hidden")}>
      {children}
    </p>
  );
}
