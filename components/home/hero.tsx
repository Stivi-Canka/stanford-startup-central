"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, ViewTransition } from "react";
import { AboutDialog } from "@/components/about/about-dialog";
import { SignMark } from "@/components/about/sign-mark";
import { buttonClass } from "@/components/paper/button";
import { FOCUS_SCENE } from "@/components/paper/tokens";
import { aboutSignRect, cellCssFor, type SignAvoid, type SignRect } from "@/components/skyline/renderer";
import type { SceneMode } from "@/components/skyline/scene-mode";
import { Skyline } from "@/components/skyline/skyline";
import { cappedDpr } from "@/components/skyline/still";
import { PageForm } from "@/lib/page-form";
import { SITE_NAME, SITE_TAGLINE, STUDENT_LED } from "@/lib/site";
import { cn } from "@/lib/utils";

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
 * The landing page: the full-screen Stanford scene with the heading, tagline,
 * the two actions and the student-led line in the dark strip at the bottom
 * left. On the plaza stands the About sign, drawn in the scene; a transparent
 * button sits exactly over it (aboutSignRect, kept in place by a
 * ResizeObserver) and opens the About panel from the sign. When the scene
 * can't draw the sign (the 2D still or the gradient), the button draws it
 * itself; when the framing leaves it out (phones, small windows), an About
 * button in the text block opens the same panel.
 *
 * `addStartup` is the "Add your startup" link, resolved on the server;
 * `about` is the panel's content (AboutPanel with heading `aboutHeadingId`).
 *
 * Page transitions (DESIGN.md §8): `scene` and `home-copy` are top-level named
 * `<ViewTransition>` layers keyed by html[data-vt] via `<PageForm form="home" />`.
 * Leaving for a masthead page collapses the scene into the masthead band while
 * the shared Backdrop glides its horizon and palms in sync. The art itself is untouched.
 */

export function Hero({
  addStartup,
  about,
  aboutHeadingId,
}: {
  addStartup: React.ReactNode;
  about: React.ReactNode;
  aboutHeadingId: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const dialogId = useId();
  const [box, setBox] = useState<Box | null>(null);
  const [cell, setCell] = useState<number | null>(null);
  const [mode, setMode] = useState<SceneMode>("loading");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const text = textRef.current;
    if (!root || !text) return;
    const measure = () => {
      const r = root.getBoundingClientRect();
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
    observer.observe(root);
    observer.observe(text);
    return () => observer.disconnect();
  }, []);

  // undefined: not measured yet. null: this framing has no sign.
  const sign: SignRect | null | undefined = box
    ? aboutSignRect(box.w, box.h, cell ?? estimateCell(box.w, box.h), box.avoid)
    : undefined;
  // The 2D still and the gradient don't draw the sign, so the button does.
  const drawsOwnSign = mode === "still" || mode === "backdrop";

  const openFrom = (event: React.MouseEvent<HTMLElement>) => {
    openerRef.current = event.currentTarget;
    setOpen(true);
  };
  const aboutLabel = `About ${SITE_NAME}`;

  return (
    <>
      <PageForm form="home" />

      {/* The scene, with a dark fade behind the text only. Top-level named
          ViewTransition layer so it collapses into the masthead or fades into
          a backdrop card on navigation (DESIGN.md §8). */}
      <ViewTransition name="scene" enter="auto" exit="auto" default="none">
        <div className="home-scene absolute inset-x-0 top-0 -z-10 h-svh min-h-[560px] overflow-hidden">
          <Skyline className="absolute inset-0" onModeChange={setMode} onCell={setCell} signAvoid={box?.avoid} />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_32%_at_0%_100%,#04060b_0%,rgba(4,6,11,0.82)_50%,transparent_100%)]"
          />
        </div>
      </ViewTransition>

      {/* The text block and the sign's button, over the scene, in the same box. */}
      <ViewTransition name="home-copy" enter="auto" exit="auto" default="none">
        <main ref={rootRef} id="main" tabIndex={-1} className="relative flex outline-none h-svh min-h-[560px] flex-col overflow-hidden text-paper-board [color-scheme:dark]">
          {/* Compact, so it fits in the dark strip below the buildings; the sign keeps clear of it. */}
          <div className="home-copy mt-auto px-5 pb-6 sm:px-10 sm:pb-7 lg:px-14">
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
                    aria-haspopup="dialog"
                    aria-expanded={open}
                    aria-controls={dialogId}
                    onClick={openFrom}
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
          </div>

          {/* After the text block, so Tab reaches the heading's actions first. Named
              like its caption, so speech users can say what they see. */}
          {sign && (
            <button
              type="button"
              aria-label="About"
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls={dialogId}
              onClick={openFrom}
              style={{
                left: sign.x + sign.width / 2 - Math.max(MIN_HIT, sign.width) / 2,
                top: sign.y + sign.height / 2 - Math.max(MIN_HIT, sign.height) / 2,
                width: Math.max(MIN_HIT, sign.width),
                height: Math.max(MIN_HIT, sign.height),
              }}
              className={cn(
                "group absolute z-10 cursor-pointer rounded-paper border border-[#e8c062]/30 bg-[#e8c062]/[0.04] shadow-[0_0_16px_rgb(232_192_98/0.16)] transition-[background-color,border-color,box-shadow] duration-200 ease-paper motion-reduce:transition-none",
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

          <AboutDialog id={dialogId} open={open} onClose={() => setOpen(false)} anchor={openerRef} labelledBy={aboutHeadingId}>
            {about}
          </AboutDialog>
        </main>
      </ViewTransition>
    </>
  );
}
