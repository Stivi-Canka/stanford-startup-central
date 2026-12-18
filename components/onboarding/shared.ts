"use client";

import { useEffect, useRef, type RefObject } from "react";
import { CARD_TITLE, SMALL } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

/**
 * The step heading: focusable from script so a step change can land on it
 * (spread STEP_TITLE_PROPS on the h1), without a ring since it isn't a control.
 */
export const STEP_TITLE_PROPS = { tabIndex: -1, "data-step-title": "" } as const;
export const STEP_TITLE = cn(CARD_TITLE, "text-balance focus:outline-none");

/** The one supporting line under a step heading. */
export const STEP_LEDE = cn(SMALL, "mt-2.5 text-pretty text-ink-2");

/** Each step's form fades and rises 4px in, so swapping steps doesn't jump (off under reduced motion). */
export const STEP_ENTER = "duration-200 ease-out motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1";

/** Room kept above the card when a new step scrolls it back into view. */
const SCROLL_CLEARANCE = 20;

/**
 * After Continue or Back the clicked button unmounts and focus would fall to
 * <body>. On every step change after the first render, move focus to the new
 * step's heading, and bring the card's top back into view when the page was
 * scrolled past it (a tall step would otherwise open mid-form). A step change
 * caused by a save error leaves focus to the invalid field instead.
 */
export function useStepFocus(step: number, containerRef: RefObject<HTMLElement | null>) {
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const frame = requestAnimationFrame(() => {
      const container = containerRef.current;
      if (!container || container.querySelector("[aria-invalid='true']")) return;
      container.querySelector<HTMLElement>("[data-step-title]")?.focus({ preventScroll: true });
      const card = container.closest("main") ?? container;
      const top = card.getBoundingClientRect().top;
      if (top < SCROLL_CLEARANCE) {
        const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: Math.max(0, window.scrollY + top - SCROLL_CLEARANCE), behavior: smooth ? "smooth" : "auto" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [step, containerRef]);
}

/**
 * While a step saves or uploads, Back and Skip are disabled but keep their
 * look, only dimmed, instead of flashing to the dashed unavailable style.
 */
export const SAVING_SECONDARY = "disabled:border-solid disabled:border-ink disabled:text-ink disabled:opacity-60";
export const SAVING_QUIET = "disabled:border-0 disabled:text-ink-2 disabled:opacity-60";

/**
 * Back is a quiet button: pull it out by its padding so its label sits on the
 * content edge. Phones pull it out less, so its focus ring keeps a few px of
 * paper inside the card's 20px padding.
 */
export const BACK_BUTTON = "-ml-3 justify-self-start sm:-ml-4";
