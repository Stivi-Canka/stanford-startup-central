"use client";

import Link from "next/link";
import { useEffect, useRef, useState, ViewTransition } from "react";
import { SignMark } from "@/components/about/sign-mark";
import { buttonClass } from "@/components/paper/button";
import { CONTAINER, FOCUS_SCENE } from "@/components/paper/tokens";
import { aboutSignRect, cellCssFor, type SignAvoid, type SignRect } from "@/components/skyline/renderer";
import type { SceneMode } from "@/components/skyline/scene-mode";
import { Skyline } from "@/components/skyline/skyline";
import { cappedDpr } from "@/components/skyline/still";
import { PageForm } from "@/lib/page-form";
import { SITE_NAME, SITE_TAGLINE, STUDENT_LED } from "@/lib/site";
import { cn } from "@/lib/utils";
import styles from "./landing.module.css";
import { ABOUT_SECTION_ID, scrollToAbout } from "./scroll-to-about";

/** The hero's size and its text block's reach from the bottom-left corner, in CSS px. */
type Box = { w: number; h: number; avoid: SignAvoid };

const sameBox = (a: Box, b: Box) =>
  Math.abs(a.w - b.w) < 0.5 &&
  Math.abs(a.h - b.h) < 0.5 &&
  a.avoid.width === b.avoid.width &&
  a.avoid.height === b.avoid.height;

/** The dot spacing the scene will most likely use, until it reports its own. */
function estimateCell(w: number, h: number) {
  return cellCssFor(w, cappedDpr(w, h, Math.min(window.devicePixelRatio || 1, 2)));
}

/** A touch target is at least this big, in CSS px. */
const MIN_HIT = 44;

/**
 * The landing page hero and document frame (DESIGN.md §2.1, §6.17):
 * - Full-screen Stanford halftone scene (`h-svh min-h-[560px]`) without pinning
 *   or dimming; pauses automatically off-screen via Skyline's IntersectionObserver.
 * - Heading, tagline, primary actions and student-led attribution at lower left,
 *   plus a quiet scroll cue clear of hero text and the plaza About sign.
 * - The plaza About sign (or fallback About button on phones) smoothly scrolls
 *   to the inline `#about` introduction and moves focus to its heading.
 * - `children` renders the below-hero introduction inside `<main id="main">`
 *   so the page preserves a single `<main>` landmark and the exact top-level
 *   named `<ViewTransition>` groups (`site-header`, `scene`, `home-copy`).
 */
export function Hero({
  addStartup,
  children,
}: {
  addStartup: React.ReactNode;
  children?: React.ReactNode;
}) {
  const heroRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [cell, setCell] = useState<number | null>(null);
  const [mode, setMode] = useState<SceneMode>("loading");

  useEffect(() => {
    const hero = heroRef.current;
    const text = textRef.current;
    if (!hero || !text) return;
    const measure = () => {
      const r = hero.getBoundingClientRect();
      const t = text.getBoundingClientRect();
      const next: Box = {
        w: r.width,
        h: r.height,
        avoid: { width: Math.ceil(t.right - r.left), height: Math.ceil(r.bottom - t.top) },
      };
      setBox((prev) => (prev && sameBox(prev, next) ? prev : next));
    };
    measure();
    // The hero resizes with the window; the text block also changes when the fonts load.
    const observer = new ResizeObserver(measure);
    observer.observe(hero);
    observer.observe(text);
    return () => observer.disconnect();
  }, []);

  // undefined: not measured yet. null: this framing has no sign.
  const sign: SignRect | null | undefined = box
    ? aboutSignRect(box.w, box.h, cell ?? estimateCell(box.w, box.h), box.avoid)
    : undefined;
  // The 2D still and the gradient don't draw the sign, so the button does.
  const drawsOwnSign = mode === "still" || mode === "backdrop";
  const aboutLabel = `About ${SITE_NAME}`;

  return (
    <>
      <PageForm form="home" />

      {/* The scene, with a dark fade behind the text and a subtle 32px bottom
          feather matching --hero-ground so the below-hero plaza joins with zero
          seam in both golden hour (#05060c) and night (#04060b). Top-level named
          ViewTransition layer (DESIGN.md §8). */}
      <ViewTransition name="scene" enter="auto" exit="auto" default="none">
        <div className="home-scene absolute inset-x-0 top-0 -z-10 h-svh min-h-[560px] overflow-hidden">
          <Skyline className="absolute inset-0" onModeChange={setMode} onCell={setCell} signAvoid={box?.avoid} />
          {/* The copy's dark ground: the lower part of the scene fades into --hero-ground,
              so the title sits on the art and the next section continues it with no band. */}
          {/* It starts above the measured copy block (60% down until the hero is measured),
              so on short phones the title never sits on bright, unshaded art. */}
          <div
            aria-hidden="true"
            style={
              {
                "--copy-top": box ? `${Math.round(box.h - box.avoid.height)}px` : "60%",
                background:
                  "linear-gradient(to bottom, rgb(var(--hero-ground-rgb) / 0) calc(var(--copy-top) - 180px), rgb(var(--hero-ground-rgb) / 0.62) var(--copy-top), rgb(var(--hero-ground-rgb) / 0.88) calc(var(--copy-top) + 140px), rgb(var(--hero-ground-rgb) / 1) 100%)",
              } as React.CSSProperties
            }
            className="pointer-events-none absolute inset-0"
          />
        </div>
      </ViewTransition>

      {/* The hero foreground and below-hero introduction inside one <main>. */}
      <ViewTransition name="home-copy" enter="auto" exit="auto" default="none">
        <main id="main" tabIndex={-1} className="outline-none">
          <section
            ref={heroRef}
            aria-label={SITE_NAME}
            className="relative flex h-svh min-h-[560px] flex-col overflow-hidden text-paper-board [color-scheme:dark]"
          >
            {/* The copy sits on the shared CONTAINER, so its left edge is the left edge of
                every section below; the scroll cue holds the container's right edge. */}
            <div
              className={cn(
                CONTAINER,
                "home-copy mt-auto flex flex-col gap-6 pb-6 sm:pb-10 lg:flex-row lg:items-end lg:justify-between lg:gap-10 lg:pb-14",
              )}
            >
              <div ref={textRef} className="w-fit max-w-full">
                <h1 className="font-dots text-[40px] font-bold leading-[0.95] text-paper-board [font-variation-settings:'ROND'_100] sm:text-[56px] lg:text-[64px]">
                  {SITE_NAME}
                </h1>
                <p className="mt-3 max-w-xl text-lg leading-7 text-paper-board/85 [text-wrap:pretty] sm:mt-4">{SITE_TAGLINE}</p>
                <div className="mt-5 flex flex-wrap items-center gap-2 max-[359px]:[&>a]:w-full min-[360px]:max-sm:[&>a]:flex-1 min-[360px]:max-sm:[&>a]:px-2 sm:mt-6 sm:gap-3">
                  <Link href="/startups" className={buttonClass({ scene: true })}>
                    Browse startups
                  </Link>
                  {addStartup}
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 sm:mt-4 sm:justify-start">
                  <p className="min-w-0 font-mono text-xs leading-4 text-paper-board/75 [text-wrap:balance]">{STUDENT_LED}</p>
                  {/* Where the framing has no sign. Hidden (but in place) until the hero is measured. */}
                  {sign === undefined || sign === null ? (
                    <button
                      type="button"
                      aria-label={aboutLabel}
                      onClick={() => scrollToAbout()}
                      className={cn(
                        "-mr-2 inline-flex min-h-11 shrink-0 items-center gap-2 rounded-control px-2 text-sm font-medium text-paper-board underline-offset-4 transition-colors duration-120 ease-out hover:text-paper-board hover:underline hover:decoration-[#e8c062]",
                        FOCUS_SCENE,
                        sign === undefined && "invisible",
                      )}
                    >
                      <SignMark variant="panel" className="h-4 w-[11px]" />
                      About
                    </button>
                  ) : null}
                </div>
              </div>

              {/* The scroll cue: a dotted track with a gold dot running down it (three
                  runs, then still; never under reduced motion). */}
              <a
                href={`#${ABOUT_SECTION_ID}`}
                aria-label="Scroll to the companies"
                title="Scroll to the companies"
                onClick={(event) => {
                  if (scrollToAbout()) event.preventDefault();
                }}
                className={cn(
                  "-mx-3 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center self-start rounded-control px-3 lg:self-end",
                  FOCUS_SCENE,
                )}
              >
                <span aria-hidden="true" className={styles.scrollTrack}>
                  <span className={styles.scrollDot} />
                </span>
              </a>
            </div>

            {/* After the text block, so Tab reaches the heading's actions first. Named
                like its caption, so speech users can say what they see. */}
            {sign && (
              <button
                type="button"
                aria-label="About"
                onClick={() => scrollToAbout()}
                style={{
                  left: sign.x + sign.width / 2 - Math.max(MIN_HIT, sign.width) / 2,
                  top: sign.y + sign.height / 2 - Math.max(MIN_HIT, sign.height) / 2,
                  width: Math.max(MIN_HIT, sign.width),
                  height: Math.max(MIN_HIT, sign.height),
                }}
                className={cn(
                  "group absolute z-10 cursor-pointer rounded-paper border border-transparent transition-[background-color,border-color,box-shadow] duration-200 ease-paper motion-reduce:transition-none",
                  "hover:border-[#e8c062]/75 hover:bg-[#e8c062]/[0.10] hover:shadow-[0_0_20px_rgb(232_192_98/0.28)]",
                  FOCUS_SCENE,
                )}
              >
                {drawsOwnSign && <SignMark variant="sign" className="h-full w-full" />}
                {/* A crisp label on hover and keyboard focus, so the sign reads as a control. */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-full left-1/2 mb-2.5 -translate-x-1/2 whitespace-nowrap rounded-paper border border-rule-strong bg-paper-sheet px-2 py-0.5 font-mono text-xs font-medium leading-4 text-ink opacity-0 shadow-scene transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
                >
                  About
                </span>
              </button>
            )}
          </section>

          {children}
        </main>
      </ViewTransition>
    </>
  );
}
