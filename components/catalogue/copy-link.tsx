"use client";

import { Check, Link2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { CAT_BUTTON_SECONDARY } from "@/components/catalogue/styles";
import { cn } from "@/lib/utils";

/**
 * Copy a link to this site's `path` (e.g. "/startups/acme"). Uses the
 * Clipboard API, falls back to a hidden textarea and execCommand("copy"), and
 * if both fail shows the link selected in a field so it can be copied by hand.
 * Announces "Link copied" to screen readers.
 */
export function CopyLinkButton({ path, className }: { path: string; className?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const [url, setUrl] = useState("");
  const wrapRef = useRef<HTMLSpanElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const fieldId = useId();

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (state === "manual") fieldRef.current?.select();
  }, [state]);

  const copy = async () => {
    const full = new URL(path, window.location.origin).toString();
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(full);
        copied = true;
      }
    } catch {
      // Not allowed here (permissions, an insecure origin): try the fallback.
    }
    if (!copied && wrapRef.current) copied = copyWithTextarea(full, wrapRef.current);

    window.clearTimeout(timer.current);
    if (copied) {
      setState("copied");
      timer.current = window.setTimeout(() => setState("idle"), 2500);
    } else {
      setUrl(full);
      setState("manual");
    }
  };

  return (
    <span ref={wrapRef} className={cn("relative inline-flex flex-col items-start gap-2", className)}>
      <button type="button" onClick={copy} className={cn(CAT_BUTTON_SECONDARY, "min-w-[8.75rem]")}>
        {state === "copied" ? <Check aria-hidden="true" strokeWidth={1.75} /> : <Link2 aria-hidden="true" strokeWidth={1.75} />}
        {state === "copied" ? "Link copied" : "Copy link"}
      </button>
      <span role="status" className="sr-only">
        {state === "copied" ? "Link copied" : ""}
      </span>
      {state === "manual" && (
        <span className="flex flex-col gap-1.5">
          <label htmlFor={fieldId} className="text-sm text-zinc-300">
            Couldn&apos;t copy automatically. Copy this link:
          </label>
          <input
            ref={fieldRef}
            id={fieldId}
            readOnly
            value={url}
            onFocus={(e) => e.currentTarget.select()}
            className="h-10 w-72 max-w-full rounded-md border border-white/40 bg-black/30 px-3 font-mono text-xs text-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
          />
        </span>
      )}
    </span>
  );
}

/**
 * The old way: select text in a temporary textarea and copy it. The textarea
 * goes inside `host` (not <body>), because inside a modal dialog everything
 * outside the dialog is inert and can't be selected.
 */
function copyWithTextarea(text: string, host: HTMLElement): boolean {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.setAttribute("aria-hidden", "true");
  area.style.position = "absolute";
  area.style.opacity = "0";
  area.style.pointerEvents = "none";
  area.style.left = "0";
  area.style.top = "0";
  host.appendChild(area);
  const active = document.activeElement as HTMLElement | null;
  try {
    area.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
    active?.focus({ preventScroll: true });
  }
}
