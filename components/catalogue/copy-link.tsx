"use client";

import { Check, Link2, Share } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { buttonClass } from "@/components/paper/button";
import { INPUT } from "@/components/paper/field";
import { useToast } from "@/components/paper/toast";
import { cn } from "@/lib/utils";

/** Phones and tablets with a share sheet: a coarse pointer and navigator.share. */
const COARSE = "(pointer: coarse)";
function subscribeCoarse(onChange: () => void) {
  const query = window.matchMedia(COARSE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const canShareNow = () => window.matchMedia(COARSE).matches && typeof navigator.share === "function";
/** The server (and the first client render) never assumes a share sheet. */
const noShare = () => false;

/**
 * Share or copy a link to this site's `path` (e.g. "/startups/acme"). On
 * phones and tablets with a share sheet it reads "Share" and opens it
 * (navigator.share with `title`). Otherwise it copies with the Clipboard API,
 * falls back to a hidden textarea and execCommand("copy"), and if both fail
 * shows the link selected in a field so it can be copied by hand. Announces
 * "Link copied" to screen readers.
 */
export function CopyLinkButton({
  path,
  title,
  className,
  iconLabel,
}: {
  path: string;
  title?: string;
  className?: string;
  /** Name the link destination when showing only the icon, e.g. "<startup name> profile". */
  iconLabel?: string;
}) {
  const { toast, dismiss } = useToast();
  const lastToast = useRef<ReturnType<typeof toast> | null>(null);
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const [url, setUrl] = useState("");
  const wrapRef = useRef<HTMLSpanElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const fieldId = useId();
  const share = useSyncExternalStore(subscribeCoarse, canShareNow, noShare);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (state === "manual") fieldRef.current?.focus();
  }, [state]);

  const copy = async () => {
    const full = new URL(path, window.location.origin).toString();
    if (share) {
      try {
        await navigator.share({ title, url: full });
        return;
      } catch (error) {
        // Dismissed: nothing to do. Refused (not allowed here): copy instead.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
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
      if (lastToast.current) dismiss(lastToast.current);
      lastToast.current = toast({ message: "Link copied", tone: "ok" });
      timer.current = window.setTimeout(() => setState("idle"), 2500);
    } else {
      setUrl(full);
      setState("manual");
    }
  };

  const idle = share ? "Share" : "Copy link";
  const action = state === "copied" ? "Link copied" : idle;
  const label = iconLabel && state !== "copied" ? (share ? "Share " : "Copy link to ") + iconLabel : action;
  return (
    <span ref={wrapRef} data-quiet-action="" className={cn("relative inline-flex min-w-0 max-w-full flex-col items-start gap-2", className)}>
      <button
        type="button"
        onClick={copy}
        title={iconLabel ? idle : undefined}
        aria-label={iconLabel ? label : undefined}
        className={cn(
          buttonClass({
            variant: "quiet",
            size: iconLabel ? "icon-sm" : "sm",
            className: iconLabel ? "group relative" : "min-w-[8.25rem] justify-start",
          }),
        )}
      >
        {state === "copied" ? (
          <Check aria-hidden="true" className="text-ok" strokeWidth={1.5} />
        ) : share ? (
          <Share aria-hidden="true" strokeWidth={1.5} />
        ) : (
          <Link2 aria-hidden="true" strokeWidth={1.5} />
        )}
        {iconLabel ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-full right-0 z-20 mb-1.5 whitespace-nowrap rounded-paper border border-rule-strong bg-paper-sheet px-2 py-0.5 font-mono text-xs font-medium leading-4 text-ink opacity-0 shadow-menu transition-opacity duration-120 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none [@media(pointer:coarse)]:hidden"
          >
            {/* The check and the toast confirm a copy; the tooltip keeps naming the action. */}
            {idle}
          </span>
        ) : (
          action
        )}
      </button>
      {state === "manual" && (
        <span data-copy-fallback="" className="flex max-w-full flex-col gap-1.5">
          <label htmlFor={fieldId} className="text-sm text-ink-2">
            Copy this link
          </label>
          <input
            ref={fieldRef}
            id={fieldId}
            readOnly
            value={url}
            onFocus={(e) => e.currentTarget.select()}
            className={cn(INPUT, "w-72 max-w-full font-mono text-base sm:text-xs")}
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
