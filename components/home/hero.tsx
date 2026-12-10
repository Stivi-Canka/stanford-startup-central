"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, ViewTransition } from "react";
import { AboutDialog } from "@/components/about/about-dialog";
import { SignMark } from "@/components/about/sign-mark";
import { TO_SHEET } from "@/components/nav/styles";
import { buttonClass } from "@/components/paper/button";
import { FOCUS_SCENE } from "@/components/paper/tokens";
import { aboutSignRect, cellCssFor, type SignAvoid, type SignRect } from "@/components/skyline/renderer";
import type { SceneMode } from "@/components/skyline/scene-mode";
import { Skyline } from "@/components/skyline/skyline";
import { cappedDpr } from "@/components/skyline/still";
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

/** View-transition classes for the scene and the text block (DESIGN.md §10; CSS in app/globals.css). */
const SCENE_VT = { enter: { "to-home": "home-scene-in", default: "none" }, exit: { "to-sheet": "home-scene-out", default: "none" } };
const COPY_VT = { enter: { "to-home": "home-copy-in", default: "none" }, exit: { "to-sheet": "home-copy-out", default: "none" } };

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
 * Page transitions (DESIGN.md §10): the scene (with the dark fade behind the
 * text), the text block and the sign are view-transition layers. Leaving for
 * any other page ("to-sheet"), the text eases down and fades, and the scene
 * sinks away from the top down, leaving the muted sky backdrop behind;
 * coming back ("to-home") reverses it. The art itself is untouched.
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
      {/* The scene, with a dark fade behind the text only. Its own layer at the
          top of the page's tree, so it can sink away or rise in when the page
          changes (DESIGN.md §10). */}
      <ViewTransition {...SCENE_VT} default="none">
        <div className="home-scene absolute inset-x-0 top-0 -z-10 h-svh min-h-[560px] overflow-hidden">
          <Skyline className="absolute inset-0" onModeChange={setMode} onCell={setCell} signAvoid={box?.avoid} />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_32%_at_0%_100%,#04060b_0%,rgba(4,6,11,0.82)_50%,transparent_100%)]"
          />
        </div>
      </ViewTransition>

      {/* The text block and the sign's button, over the scene, in the same box. */}
      <ViewTransition {...COPY_VT} default="none">
        <main ref={rootRef} className="relative flex h-svh min-h-[560px] flex-col overflow-hidden text-paper-board [color-scheme:dark]">
          {/* Compact, so it fits in the dark strip below the buildings; the sign keeps clear of it. */}
          <div className="home-copy mt-auto px-5 pb-6 sm:px-10 sm:pb-7 lg:px-14">
            <div ref={textRef} className="w-fit max-w-full">
              <h1 className="font-dots text-[40px] font-bold leading-[0.95] text-paper-board [font-variation-settings:'ROND'_100] sm:text-[56px] lg:text-[64px]">
                {SITE_NAME}
              </h1>
              <p className="mt-4 max-w-xl text-lg leading-7 text-paper-board/[0.72]">{SITE_TAGLINE}</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link href="/startups" transitionTypes={TO_SHEET} className={buttonClass({ scene: true })}>
                  Browse startups
                </Link>
                {addStartup}
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="font-mono text-xs leading-4 text-paper-board/60">{STUDENT_LED}</p>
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
                      "-mx-2 -my-3.5 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-xs font-medium text-paper-board/80 underline-offset-4 transition-colors duration-120 ease-out hover:text-paper-board hover:underline hover:decoration-[#e8c062]",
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
              aria-label="About this site"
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
                "group absolute z-10 rounded-sm transition-colors duration-200",
                "hover:bg-[#e8c062]/[0.06] hover:[outline-style:solid] hover:outline-1 hover:outline-offset-2 hover:outline-[#e8c062]/40",
                FOCUS_SCENE,
              )}
            >
              {drawsOwnSign && <SignMark variant="sign" className="h-full w-full" />}
              {/* A small caption on hover and keyboard focus, so the sign reads as a control. */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-full left-1/2 mb-3 -translate-x-1/2 whitespace-nowrap rounded-[2px] bg-paper-sheet px-2 py-1 text-xs font-semibold text-ink opacity-0 shadow-scene transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
              >
                About this site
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
