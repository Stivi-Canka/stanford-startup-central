"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useId, useLayoutEffect, useRef, useState } from "react";
import { openedFromCatalogue, restoreOpenerFocus } from "@/components/catalogue/opener";
import { CAT_FOCUS } from "@/components/catalogue/styles";
import { CATALOGUE_PATH } from "@/lib/catalogue";
import { cn } from "@/lib/utils";
import styles from "./dossier-overlay.module.css";

// The dossier as an overlay over the catalogue (app/startups/@modal/(.)[slug]).
// Only that intercepted route imports this, so the catalogue never loads it
// up front.
//
// A native modal <dialog>: showModal() makes everything behind it inert,
// keeps focus inside, and blurs the page through ::backdrop. Esc, the close
// button and a click outside the sheet all close it with a history step back
// to the catalogue (or, if the catalogue isn't the previous entry, a push to
// it); the browser's back button closes it too, because that changes the URL.
// Focus returns to the folder that opened it.
//
// Next.js keeps recently visited routes mounted but hidden (React Activity),
// so opening runs in a layout effect that also runs again when the route is
// shown again, and its cleanup closes the dialog when the route is hidden.

/** Lets the content, which streams in later, name the dialog (see OverlayTitle). */
const TitleContext = createContext<(id: string | null) => void>(() => {});

/** Lock page scrolling behind the dialog, keeping the scrollbar's space. */
function lockScroll(): () => void {
  const root = document.documentElement;
  const saved = { overflow: root.style.overflow, paddingRight: root.style.paddingRight };
  const gap = window.innerWidth - root.clientWidth;
  root.style.overflow = "hidden";
  if (gap > 0) root.style.paddingRight = `${gap}px`;
  return () => {
    root.style.overflow = saved.overflow;
    root.style.paddingRight = saved.paddingRight;
  };
}

export function DossierOverlay({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const pressedOutside = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const [titleId, setTitleId] = useState<string | null>(null);
  const fallbackTitleId = useId();

  /** Leave the overlay's URL: back to the catalogue entry, or to the catalogue. */
  const leave = useCallback(() => {
    if (openedFromCatalogue() && window.history.length > 1) router.back();
    else router.push(CATALOGUE_PATH, { scroll: false });
  }, [router]);

  /** Close with the exit animation, then leave. */
  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    const dialog = dialogRef.current;
    if (dialog) dialog.dataset.state = "closing";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(leave, reduced ? 120 : 180);
  }, [leave]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    closing.current = false;
    delete dialog.dataset.state;
    if (!dialog.open) {
      try {
        dialog.showModal();
      } catch {
        dialog.setAttribute("open", "");
      }
    }
    dialog.scrollTop = 0;
    const unlock = lockScroll();
    return () => {
      // Hidden or unmounted: close for real, so nothing behind stays inert.
      closing.current = true;
      window.clearTimeout(timer.current);
      unlock();
      if (dialog.open) dialog.close();
      restoreOpenerFocus();
    };
  }, []);

  return (
    <TitleContext.Provider value={setTitleId}>
      <dialog
        ref={dialogRef}
        aria-modal="true"
        aria-labelledby={titleId ?? fallbackTitleId}
        className={styles.dialog}
        onCancel={(event) => {
          // Esc: run our own close (animation, then history).
          event.preventDefault();
          close();
        }}
        onClose={(event) => {
          // The browser closed it without a cancel event (repeated Esc): just leave.
          // A close event queued by our own cleanup (dialog.close() when the route is
          // hidden, or React's second effect pass in development) can arrive after the
          // effect has opened the dialog again. It's stale: ignore it, or the overlay
          // would leave the moment it opened.
          if (closing.current || event.currentTarget.open) return;
          closing.current = true;
          leave();
        }}
        onPointerDown={(event) => {
          pressedOutside.current = event.target === stageRef.current || event.target === dialogRef.current;
        }}
        onClick={(event) => {
          const outside = event.target === stageRef.current || event.target === dialogRef.current;
          if (outside && pressedOutside.current) close();
          pressedOutside.current = false;
        }}
      >
        <span id={fallbackTitleId} hidden>
          Startup dossier
        </span>
        <div ref={stageRef} className={styles.stage}>
          <div className={styles.sheet}>
            <div className="sticky top-0 z-30 flex h-0 justify-end">
              <button
                type="button"
                onClick={close}
                className={cn(
                  "mr-3 mt-3 inline-flex h-11 w-11 items-center justify-center rounded-md bg-[#0e1322]/85 text-[#efe6d2] ring-1 ring-inset ring-[#8a93a8]/60 backdrop-blur-sm transition-colors hover:bg-[#151b2b] hover:text-white sm:mr-4 sm:mt-[2.75rem]",
                  CAT_FOCUS,
                )}
              >
                <X aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
                <span className="sr-only">Close</span>
              </button>
            </div>
            <div aria-hidden="true" className={styles.cover} />
            {children}
          </div>
        </div>
      </dialog>
    </TitleContext.Provider>
  );
}

/** Rendered with the loaded dossier: names the dialog after its heading. */
export function OverlayTitle({ id }: { id: string }) {
  const setTitleId = useContext(TitleContext);
  useLayoutEffect(() => {
    setTitleId(id);
    return () => setTitleId(null);
  }, [id, setTitleId]);
  return null;
}
