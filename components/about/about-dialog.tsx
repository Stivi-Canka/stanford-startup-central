"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { EASE_IN, EASE_OUT, prefersReducedMotion, useModalDialog } from "@/components/nav/dialog";
import { type NavVariant } from "@/components/nav/styles";
import { buttonClass } from "@/components/paper/button";
import { cn } from "@/lib/utils";

const MARGIN = 16;   // CSS px kept clear at the viewport's edges
const GAP = 12;      // between the trigger and the panel

// The plaque is a paper sheet in every context (DESIGN.md §6.13, §8): on the
// scene it's the first paper a visitor touches. Scrim matches DESIGN.md §6.13.
const PANEL = "rounded-[2px] bg-paper-sheet text-ink shadow-scene [color-scheme:light]";
const SCRIM: Record<NavVariant, string> = {
  scene: "bg-[rgb(14_13_12/0.48)]",
  paper: "bg-[rgb(14_13_12/0.48)]",
};
const CLOSE = cn(buttonClass({ variant: "quiet", size: "icon" }), "absolute right-2 top-2");

/**
 * Where the panel goes: above its trigger if it fits (the hero's sign, the
 * hero's About button), else to its left, else below, else centred. Returns
 * the panel's top left and the point it unfolds from (the trigger), all in
 * CSS px.
 */
function placement(panel: HTMLElement, anchor: DOMRect | null) {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const w = panel.offsetWidth;
  const h = panel.offsetHeight;
  const clampX = (x: number) => Math.min(Math.max(x, MARGIN), Math.max(MARGIN, vw - w - MARGIN));
  const clampY = (y: number) => Math.min(Math.max(y, MARGIN), Math.max(MARGIN, vh - h - MARGIN));
  let left = clampX((vw - w) / 2);
  let top = clampY((vh - h) / 2);
  if (!anchor || anchor.width + anchor.height === 0) return { left, top, originX: w / 2, originY: h / 2 };

  const cx = anchor.left + anchor.width / 2;
  let fromY = anchor.top + anchor.height / 2;
  if (anchor.top - GAP - h >= MARGIN) {
    top = anchor.top - GAP - h;
    left = clampX(cx - w / 2);
    fromY = anchor.top;
  } else if (anchor.left - GAP - w >= MARGIN) {
    left = anchor.left - GAP - w;
    top = clampY(anchor.bottom - h);
  } else if (anchor.bottom + GAP + h <= vh - MARGIN) {
    top = anchor.bottom + GAP;
    left = clampX(cx - w / 2);
    fromY = anchor.bottom;
  }
  return { left, top, originX: cx - left, originY: fromY - top };
}

/**
 * The About panel as a dialog that unfolds from its trigger like a plaque
 * opening (a short scale and tilt from the trigger; a fade with reduced
 * motion). Focus moves into it and stays there; Esc, the close button or a
 * click outside closes it, and focus returns to the trigger. Following a link
 * inside calls `onNavigate` (default: close). `children` is the content,
 * normally <AboutPanel>, whose heading id is `labelledBy`.
 */
export function AboutDialog({
  id,
  open,
  onClose,
  onNavigate,
  anchor,
  labelledBy,
  variant = "scene",
  children,
}: {
  id: string;
  open: boolean;
  onClose: () => void;
  onNavigate?: () => void;
  /** The trigger: where the panel unfolds from and where focus returns. */
  anchor: React.RefObject<HTMLElement | null>;
  labelledBy: string;
  variant?: NavVariant;
  children: React.ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);

  const place = () => {
    const panel = panelRef.current;
    if (!panel) return;
    const p = placement(panel, anchor.current?.getBoundingClientRect() ?? null);
    panel.style.left = `${p.left}px`;
    panel.style.top = `${p.top}px`;
    panel.style.transformOrigin = `${p.originX}px ${p.originY}px`;
  };

  const ref = useModalDialog({
    open,
    onClose,
    returnFocus: () => anchor.current,
    onOpen: () => {
      const panel = panelRef.current;
      const content = contentRef.current;
      const scrim = scrimRef.current;
      if (!panel || !content || !scrim) return;
      for (const el of [panel, content, scrim]) el.getAnimations().forEach((a) => a.cancel());
      place();
      panel.focus({ preventScroll: true });
      if (prefersReducedMotion()) {
        panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
        scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
        return;
      }
      // The plaque swings up from flat and grows out of the trigger; its text
      // fades in once it's mostly open.
      panel.animate(
        [
          { opacity: 0, transform: "perspective(1200px) rotateX(68deg) scale(0.16, 0.08)" },
          { opacity: 1, offset: 0.3 },
          { opacity: 1, transform: "none" },
        ],
        { duration: 440, easing: EASE_OUT },
      );
      content.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], { duration: 440 });
      scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: EASE_OUT });
    },
    exit: () => {
      const panel = panelRef.current;
      const scrim = scrimRef.current;
      if (!panel || !scrim) return null;
      const reduce = prefersReducedMotion();
      const duration = reduce ? 120 : 200;
      scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration, easing: EASE_IN, fill: "forwards" });
      return panel.animate(
        reduce
          ? [{ opacity: 1 }, { opacity: 0 }]
          : [
              { opacity: 1, transform: "none" },
              { opacity: 0, transform: "perspective(1200px) rotateX(50deg) scale(0.3, 0.14)" },
            ],
        { duration, easing: EASE_IN, fill: "forwards" },
      );
    },
  });

  // Keep it beside its trigger while the window changes size.
  useEffect(() => {
    if (!open) return;
    const onResize = () => place();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // `place` only reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <dialog
      ref={ref}
      id={id}
      aria-labelledby={labelledBy}
      aria-modal="true"
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden border-0 bg-transparent p-0 text-inherit backdrop:bg-transparent"
    >
      {/* A click outside the panel lands on the scrim and closes it. */}
      <div ref={scrimRef} aria-hidden="true" className={cn("absolute inset-0", SCRIM[variant])} onClick={onClose} />
      <div
        ref={panelRef}
        tabIndex={-1}
        onClick={(event) => {
          if ((event.target as Element).closest("a[href]")) (onNavigate ?? onClose)();
        }}
        className={cn(
          "absolute left-4 top-4 max-h-[calc(100dvh-2rem)] w-[min(26rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain p-6 focus:outline-none sm:p-7",
          PANEL,
        )}
      >
        <button type="button" onClick={onClose} className={CLOSE}>
          <X aria-hidden="true" strokeWidth={1.5} />
          <span className="sr-only">Close</span>
        </button>
        <div ref={contentRef}>{children}</div>
      </div>
    </dialog>
  );
}
