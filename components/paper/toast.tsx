"use client";

import { AlertCircle, Check, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { EASE, FOCUS } from "./tokens";

// Toasts (DESIGN.md): brief, paper-styled floating confirmations and errors.
// Mounted once in app/layout.tsx via <ToastProvider>; components trigger them
// with useToast(). Always light paper & ink ([color-scheme:light]), even over
// the sky. Reduced-motion friendly (no slide when reduced motion is preferred).

export type ToastTone = "default" | "ok" | "danger";

export type ToastAction = {
  label: string;
  onClick: () => void;
};

export type ToastOptions = {
  /** Short, plain sentence describing what happened. */
  message: string;
  /** Optional secondary detail line. */
  description?: string;
  /** Visual and semantic tone. Default: "default". */
  tone?: ToastTone;
  /** Auto-dismiss delay in ms. Pass 0 or Infinity to persist until dismissed. */
  duration?: number;
  /** Optional inline action (e.g. "Undo", "View"). */
  action?: ToastAction;
};

export type ToastItem = ToastOptions & {
  id: string;
  tone: ToastTone;
  duration: number;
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
  danger: 6000,
};

const ToastContext = createContext<ToastContextValue | null>(null);

const TONE_BORDER: Record<ToastTone, string> = {
  default: "border-rule-strong",
  ok: "border-ok/50",
  danger: "border-danger/50",
};

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: string) => void }) {
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(item.duration);
  const startedAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (paused || item.duration <= 0 || !Number.isFinite(item.duration)) return;
    startedAtRef.current = Date.now();
    const timeoutId = window.setTimeout(() => onDismiss(item.id), Math.max(0, remainingRef.current));
    return () => {
      window.clearTimeout(timeoutId);
      if (startedAtRef.current !== null) {
        remainingRef.current = Math.max(0, remainingRef.current - (Date.now() - startedAtRef.current));
        startedAtRef.current = null;
      }
    };
  }, [paused, item.duration, item.id, onDismiss]);

  return (
    <div
      role={item.tone === "danger" ? "alert" : "status"}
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
        "pointer-events-auto relative flex items-start gap-3 rounded-paper border bg-paper-sheet px-4 py-3 text-ink shadow-menu [color-scheme:light]",
        "duration-200 ease-paper motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-reduce:animate-none",
        TONE_BORDER[item.tone],
      )}
    >
      {item.tone === "ok" && <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-ok" strokeWidth={1.5} />}
      {item.tone === "danger" && (
        <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-danger" strokeWidth={1.5} />
      )}
      {item.tone === "default" && <span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-ink" />}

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
              "mt-1.5 inline-flex items-center rounded-paper text-sm font-semibold text-ink underline decoration-rule-strong decoration-1 underline-offset-[3px] hover:decoration-gold-ink",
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
        onClick={() => onDismiss(item.id)}
        className={cn(
          "-mr-1.5 -mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-control text-ink-3 hover:bg-paper-wash hover:text-ink active:bg-paper-back [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11",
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

/** Provides toast notifications and renders the polite live viewport region. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(0);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clear = useCallback(() => {
    setToasts([]);
  }, []);

  const toast = useCallback((input: string | ToastOptions): string => {
    nextIdRef.current += 1;
    const id = `toast-${nextIdRef.current}`;
    const opts = typeof input === "string" ? { message: input } : input;
    const tone: ToastTone = opts.tone ?? "default";
    const duration = opts.duration ?? DEFAULT_DURATION[tone];
    const next: ToastItem = { ...opts, id, tone, duration };
    setToasts((prev) => [...prev.slice(-(MAX_TOASTS - 1)), next]);
    return id;
  }, []);

  const value = useMemo<ToastContextValue>(() => ({ toasts, toast, dismiss, clear }), [toasts, toast, dismiss, clear]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="region"
        aria-label="Notifications"
        aria-live="polite"
        aria-relevant="additions text"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 sm:bottom-6 sm:right-6"
      >
        {toasts.map((item) => (
          <ToastCard key={item.id} item={item} onDismiss={dismiss} />
        ))}
      </div>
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
