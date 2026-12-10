import { ViewTransition } from "react";
import { cn } from "@/lib/utils";
import { FRAME, SHEET_PAD } from "./tokens";

// The sheet (DESIGN.md §5, §10): every page but the homepage lays its content
// on one paper sheet, centred over the sky.
//
// It's the view transition "sheet". React only runs enter and exit
// animations for a <ViewTransition> at the top of the page's tree (no DOM
// element above it), so PageShell renders it first, and the layers inside
// can't animate on their own when the whole page changes. Between two sheet
// pages the old and new sheets share the name, so they pair: one image over
// the other, cross-faded with the same curve, which keeps the identical paper
// exactly as it is and fades only the content that differs. From the homepage
// ("to-sheet") it rises in; back to it ("to-home") it sinks away. Pages inside
// one layout don't swap the sheet, so their content cross-fades with its own
// layer (SheetContent, in route templates and the catalogue's pages). CSS in
// app/globals.css.

/** Phones: full width, square edges, to the bottom of the page. Tablets and up: a 2px-radius sheet with sky on every side. */
const FRAME_BOX = cn(
  FRAME,
  "sheet-frame relative mt-2 flex min-h-[calc(100svh-4.5rem)] flex-col bg-paper text-ink shadow-page [color-scheme:light]",
  "sm:mb-8 sm:min-h-[calc(100svh-6.5rem)] sm:rounded-[2px]",
);

/**
 * A page's content inside the sheet, as its own view-transition layer, for
 * moves between pages that keep the sheet (the same layout). It must be the
 * first thing its page or template renders.
 */
export function SheetContent({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <ViewTransition enter="content-in" exit="content-out" default="none">
      <div className={cn("relative flex min-w-0 flex-1 flex-col", className)}>{children}</div>
    </ViewTransition>
  );
}

/** The sheet, padded to the page's content edge (20 / 32 / 48px; 32 / 40 / 48px at the top). Render it at the top of the page's tree. */
export function Sheet({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <ViewTransition
      name="sheet"
      share="sheet-swap"
      enter={{ "to-sheet": "sheet-rise", default: "none" }}
      exit={{ "to-home": "sheet-sink", default: "none" }}
      default="none"
    >
      <div className={cn(FRAME_BOX, className)}>
        <div className={cn(SHEET_PAD, "flex min-w-0 flex-1 flex-col pt-8 sm:pt-10 lg:pt-12")}>{children}</div>
      </div>
    </ViewTransition>
  );
}
