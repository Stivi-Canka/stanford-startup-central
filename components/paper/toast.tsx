"use client";

import { AlertCircle, Check, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { EASE, FOCUS } from "./tokens";

// Toasts (DESIGN.md §6.4): brief, paper-styled floating confirmations and errors.
// Mounted once in app/layout.tsx via <ToastProvider>; components trigger them
// with useToast(). Always light paper & ink ([color-scheme:light]), meeting
// WCAG AA contrast in both day and night tints. Reduced-motion friendly.
//
// Top-layer & modal-dialog stacking: native `<dialog>.showModal()` renders in
// the browser Top Layer above z-50 and marks all outside DOM inert. To keep
// toasts bright, un-dimmed and clickable when a modal dialog (such as
// DossierOverlay or PaperDialog) is open, ToastProvider portals into a single
// stable host element that is re-parented into the topmost open modal dialog
// (or document.body when none is open) and promoted via `popover="manual"`.

export type ToastTone = "default" | "ok" | "danger";

export type ToastAction = {
  label: string;
  onClick: () => void;
};

export type ToastOptions = (
  | {
      /** Short, plain sentence describing what happened. */
      message: string;
      /** Alias for `message` for convenience. */
      title?: string;
    }
  | {
      /** Short, plain sentence describing what happened. */
      title: string;
      /** Alias for `title`. */
      message?: string;
    }
) & {
  /** Optional secondary detail line. */
  description?: string;
  /** Visual and semantic tone. Default: "default". */
  tone?: ToastTone;
  /** Auto-dismiss delay in ms. Pass 0 or Infinity to persist until dismissed. */
  duration?: number;
  /** Optional inline action (e.g. "Retry", "Undo", "View"). */
  action?: ToastAction;
};

export type ToastItem = {
  id: string;
  message: string;
  description?: string;
  tone: ToastTone;
  duration: number;
  action?: ToastAction;
  /** Dismissed and fading out; removed once the exit has played. */
  leaving?: boolean;
};

export type ToastContextValue = {
  toasts: readonly ToastItem[];
  /** Show a toast and return its id. Accepts a message string or ToastOptions. */
  toast: (input: string | ToastOptions) => string;
  /** Dismiss a toast by id. */
  dismiss: (id: string) => void;
  /** Dismiss all active toasts. */
  clear: () => void;
};

const MAX_TOASTS = 4;
const DEFAULT_DURATION: Record<ToastTone, number> = {
  default: 4500,
  ok: 4000,
  danger: 6500,
};

/** The exit fade (DESIGN.md §8: quick, ease-in). None under reduced motion. */
const EXIT_MS = 120;

const ToastContext = createContext<ToastContextValue | null>(null);

// One hairline frame for neutral and positive toasts (the check carries the
// tone); errors keep a tinted edge so they read as errors at a glance.
const TONE_BORDER: Record<ToastTone, string> = {
  default: "border-rule-strong",
  ok: "border-rule-strong",
  danger: "border-danger/60",
};

/** Returns the topmost currently open modal `<dialog>`, or `null` when none is open. */
function findTopModalDialog(): HTMLDialogElement | null {
  const openDialogs = Array.from(document.querySelectorAll<HTMLDialogElement>("dialog[open]"));
  for (let i = openDialogs.length - 1; i >= 0; i -= 1) {
    const dialog = openDialogs[i];
    try {
      if (dialog.matches(":modal")) return dialog;
    } catch {
      // Fallback for browsers without `:modal` selector support.
      return dialog;
    }
  }
  return null;
}

/** Promotes a `popover="manual"` host to the top of the browser Top Layer (safe no-op if unsupported). */
function promoteHost(host: HTMLDivElement, forceReorder = false) {
  if (typeof host.showPopover !== "function") return;
  try {
    const isOpen = host.matches(":popover-open");
    if (isOpen && forceReorder && typeof host.hidePopover === "function") {
      host.hidePopover();
    }
    if (!host.matches(":popover-open")) {
      host.showPopover();
    }
  } catch {
    // Graceful fallback: fixed z-50 positioning inside the active modal dialog
    // or document.body still keeps toasts visible and interactive.
  }
}

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: string) => void }) {
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(item.duration);
  const startedAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (item.leaving || paused || item.duration <= 0 || !Number.isFinite(item.duration)) return;
    startedAtRef.current = Date.now();
    const timeoutId = window.setTimeout(() => onDismiss(item.id), Math.max(0, remainingRef.current));
    return () => {
      window.clearTimeout(timeoutId);
      if (startedAtRef.current !== null) {
        remainingRef.current = Math.max(0, remainingRef.current - (Date.now() - startedAtRef.current));
        startedAtRef.current = null;
      }
    };
  }, [item.leaving, paused, item.duration, item.id, onDismiss]);

  // A one-line toast centres its icon, text and close button; with a second
  // line or an action they align to the top, and the touch-size close button
  // pulls in so it doesn't push the card taller.
  const compact = !item.description && !item.action;

  return (
    <div
      // The viewport around it is a polite live region already; only errors interrupt.
      role={item.tone === "danger" ? "alert" : undefined}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onDismiss(item.id);
        }
      }}
      className={cn(
        "pointer-events-auto relative flex gap-3 rounded-paper border bg-paper-sheet px-4 py-3 text-ink shadow-menu [color-scheme:light]",
        compact ? "items-center" : "items-start",
        item.leaving
          ? "duration-120 ease-in motion-safe:animate-out motion-safe:fade-out-0 motion-safe:fill-mode-forwards"
          : "duration-200 ease-paper motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-reduce:animate-none",
        TONE_BORDER[item.tone],
      )}
    >
      {item.tone === "ok" && (
        <Check aria-hidden="true" className={cn("h-4 w-4 shrink-0 text-ok", !compact && "mt-0.5")} strokeWidth={1.5} />
      )}
      {item.tone === "danger" && (
        <AlertCircle aria-hidden="true" className={cn("h-4 w-4 shrink-0 text-danger", !compact && "mt-0.5")} strokeWidth={1.5} />
      )}
      {item.tone === "default" && (
        <span aria-hidden="true" className={cn("h-1.5 w-1.5 shrink-0 rounded-full bg-ink", !compact && "mt-[7px]")} />
      )}

      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-semibold leading-5 text-ink">{item.message}</p>
        {item.description && <p className="mt-0.5 break-words text-sm leading-5 text-ink-2">{item.description}</p>}
        {item.action && (
          <button
            type="button"
            onClick={() => {
              item.action?.onClick();
              onDismiss(item.id);
            }}
            className={cn(
              "mt-1.5 inline-flex items-center rounded-paper text-sm font-semibold text-ink underline decoration-field decoration-1 underline-offset-[3px] hover:decoration-gold-ink [@media(pointer:coarse)]:min-h-11",
              EASE,
              FOCUS,
            )}
          >
            {item.action.label}
          </button>
        )}
      </div>

      <button
        type="button"
        title="Dismiss"
        onClick={() => onDismiss(item.id)}
        className={cn(
          "-mr-1.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-control text-ink-2 hover:bg-paper-wash hover:text-ink active:bg-paper-back [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11",
          compact ? "-my-1 [@media(pointer:coarse)]:-my-2.5" : "-mt-1 [@media(pointer:coarse)]:-mt-2.5",
          EASE,
          FOCUS,
        )}
      >
        <X aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
        <span className="sr-only">Dismiss</span>
      </button>
    </div>
  );
}

/** Provides toast notifications and renders the polite live viewport region above dialogs. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const nextIdRef = useRef(0);

  const syncHostMount = useCallback((forceReorder = false) => {
    const el = hostRef.current;
    if (!el) return;
    const target = findTopModalDialog() ?? document.body;
    const moved = el.parentElement !== target;
    if (moved) {
      target.appendChild(el);
    }
    promoteHost(el, moved || forceReorder);
  }, []);

  // Create a single stable portal host on mount and keep it attached to the
  // topmost open modal <dialog> (or document.body) so toasts stay bright and
  // interactive even while a native modal dialog is open.
  useEffect(() => {
    const el = document.createElement("div");
    el.setAttribute("data-toast-host", "");
    el.setAttribute("popover", "manual");
    // Reset UA [popover] centering/borders/backgrounds while positioning fixed bottom-right.
    el.className =
      "pointer-events-none fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 left-auto top-auto z-50 m-0 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 overflow-visible border-0 bg-transparent p-0 text-ink print:hidden sm:bottom-6 sm:right-6";
    hostRef.current = el;
    setHost(el);

    const target = findTopModalDialog() ?? document.body;
    target.appendChild(el);
    promoteHost(el, false);

    const observer = new MutationObserver((records) => {
      let relevant = !el.isConnected;
      for (const record of records) {
        if (record.type === "attributes" && record.target instanceof HTMLDialogElement) {
          relevant = true;
          break;
        }
        if (record.type === "childList") {
          for (const node of [...record.addedNodes, ...record.removedNodes]) {
            if (node === el) continue;
            if (node instanceof HTMLDialogElement || (node instanceof Element && node.querySelector("dialog"))) {
              relevant = true;
              break;
            }
          }
          if (relevant) break;
        }
      }
      if (relevant) syncHostMount(true);
    });

    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["open"],
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      try {
        if (typeof el.hidePopover === "function" && el.matches(":popover-open")) {
          el.hidePopover();
        }
      } catch {
        // Ignore teardown popover errors.
      }
      el.remove();
      hostRef.current = null;
    };
  }, [syncHostMount]);

  // Whenever toasts appear, ensure the host is inside any open modal dialog
  // and open in the Top Layer.
  useEffect(() => {
    if (toasts.length > 0) {
      syncHostMount(false);
    }
  }, [toasts, syncHostMount]);

  // Dismissing marks the toast as leaving so it fades out (EXIT_MS), then
  // removes it; with reduced motion it goes at once.
  const dismiss = useCallback((id: string) => {
    const remove = () => setToasts((prev) => prev.filter((item) => item.id !== id));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      remove();
      return;
    }
    setToasts((prev) => prev.map((item) => (item.id === id ? { ...item, leaving: true } : item)));
    window.setTimeout(remove, EXIT_MS);
  }, []);

  const clear = useCallback(() => {
    setToasts([]);
  }, []);

  const toast = useCallback((input: string | ToastOptions): string => {
    nextIdRef.current += 1;
    const id = `toast-${nextIdRef.current}`;
    const opts = typeof input === "string" ? { message: input } : input;
    const message = (opts.message ?? opts.title ?? "").trim();
    const tone: ToastTone = opts.tone ?? "default";
    const duration = opts.duration ?? DEFAULT_DURATION[tone];
    const next: ToastItem = {
      id,
      message,
      description: opts.description,
      tone,
      duration,
      action: opts.action,
    };
    setToasts((prev) => [...prev.slice(-(MAX_TOASTS - 1)), next]);
    return id;
  }, []);

  const value = useMemo<ToastContextValue>(() => ({ toasts, toast, dismiss, clear }), [toasts, toast, dismiss, clear]);

  const viewport = (
    <div
      data-toast-region=""
      role="region"
      aria-label="Notifications"
      aria-live="polite"
      aria-relevant="additions text"
      className="flex flex-col gap-2"
    >
      {toasts.map((item) => (
        <ToastCard key={item.id} item={item} onDismiss={dismiss} />
      ))}
    </div>
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {host ? createPortal(viewport, host) : null}
    </ToastContext.Provider>
  );
}

/** Trigger or dismiss paper toasts from any client component inside <ToastProvider>. */
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
