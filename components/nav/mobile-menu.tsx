"use client";

import { Info, Menu, X } from "lucide-react";
import Link from "next/link";
import { FOCUS, TOUCH_LINK } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";
import { usePathname } from "next/navigation";
import { Suspense, useCallback, useEffect, useId, useRef, useState } from "react";
import { AboutDialog } from "@/components/about/about-dialog";
import { ABOUT_HEADING_ID, ABOUT_SECTION_ID, scrollToAbout } from "@/components/home/scroll-to-about";
import { EventsNavLink } from "@/components/events/events-nav-link";
import { RolesNavLink } from "@/components/roles/roles-nav-link";
import { SkyModeToggle } from "@/components/sky-mode-toggle";
import { DISCLAIMER } from "@/lib/site";
import { EASE_IN, EASE_OUT, prefersReducedMotion, useModalDialog } from "./dialog";
import { NavLink } from "./nav-link";
import { SiteName } from "./site-name";
import { HEADER_ROW, ICON_BUTTON, MENU_ITEM, MENU_ROW, type NavVariant } from "./styles";

/** Calls `onChange` when the path changes (not on first render). */
function OnRouteChange({ onChange }: { onChange: () => void }) {
  const path = usePathname();
  const last = useRef(path);
  useEffect(() => {
    if (path === last.current) return;
    last.current = path;
    onChange();
  }, [path, onChange]);
  return null;
}

// The menu is a paper sheet in both tones (DESIGN.md §6.1, §8): visitors on
// the scene meet the same paper they'll find on the Print pages.
/**
 * The phone header's menu (below lg): a button that opens a full-screen menu
 * with Browse startups, `account` (Sign in, or Dashboard, Settings and Sign
 * out; server-rendered <li>s), About (the About panel, `about`, as a dialog
 * over the menu) and, on marketing pages, the day/night switch.
 *
 * A modal dialog: focus moves in and stays, Esc or the close button closes it
 * and focus returns to the menu button, the page doesn't scroll behind it, and
 * it closes on a route change, when a link is followed, on sign out, and when
 * the screen widens past lg.
 */
export function MobileMenu({
  variant,
  home = false,
  showSkyToggle,
  account,
  about,
  aboutHeadingId,
  className,
}: {
  variant: NavVariant;
  home?: boolean;
  showSkyToggle: boolean;
  account: React.ReactNode;
  about: React.ReactNode;
  aboutHeadingId: string;
  className?: string;
}) {
  const menuId = useId();
  const aboutId = useId();
  const [open, setOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const aboutRef = useRef<HTMLButtonElement>(null);
  const scrollAboutOnCloseRef = useRef(false);
  const close = useCallback(() => setOpen(false), []);
  const closeAbout = useCallback(() => setAboutOpen(false), []);
  const closeAll = useCallback(() => {
    setAboutOpen(false);
    setOpen(false);
  }, []);

  const ref = useModalDialog({
    open,
    onClose: close,
    returnFocus: () => {
      if (scrollAboutOnCloseRef.current) {
        scrollAboutOnCloseRef.current = false;
        const target = document.getElementById(ABOUT_HEADING_ID) ?? document.getElementById(ABOUT_SECTION_ID);
        if (target) return target;
      }
      return buttonRef.current;
    },
    onOpen: (dialog) => {
      const body = bodyRef.current;
      dialog.getAnimations().forEach((a) => a.cancel());
      body?.getAnimations().forEach((a) => a.cancel());
      closeRef.current?.focus({ preventScroll: true });
      if (prefersReducedMotion()) {
        dialog.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
        return;
      }
      dialog.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: EASE_OUT });
      body?.animate([{ transform: "translateY(12px)" }, { transform: "none" }], { duration: 220, easing: EASE_OUT });
    },
    exit: (dialog) =>
      dialog.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: prefersReducedMotion() ? 120 : 160,
        easing: EASE_IN,
        fill: "forwards",
      }),
  });

  // The menu button is hidden from lg up, so the menu closes if the screen widens.
  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => {
      if (wide.matches) closeAll();
    };
    wide.addEventListener("change", onWide);
    return () => wide.removeEventListener("change", onWide);
  }, [open, closeAll]);


  return (
    <div className={className}>
      <button
        ref={buttonRef}
        type="button"
        title="Menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(true)}
        className={ICON_BUTTON[variant]}
      >
        <Menu aria-hidden="true" strokeWidth={1.5} />
        <span className="sr-only">Menu</span>
      </button>

      <dialog
        ref={ref}
        id={menuId}
        aria-label="Menu"
        aria-modal="true"
        // Following a link or signing out closes the menu right away.
        onClick={(event) => {
          if ((event.target as Element).closest("a[href]")) closeAll();
        }}
        onSubmit={closeAll}
        className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden border-0 bg-paper p-0 text-ink [color-scheme:light] backdrop:bg-transparent"
      >
        <div ref={bodyRef} className="absolute inset-0 flex flex-col overflow-y-auto overscroll-contain">
          {/* The header row again, so the close button sits where the menu button was. */}
          <div className={`${HEADER_ROW} shrink-0`}>
            <SiteName variant="paper" />
            <button
              ref={closeRef}
              type="button"
              title="Close menu"
              onClick={close}
              className={ICON_BUTTON.paper}
            >
              <X aria-hidden="true" strokeWidth={1.5} />
              <span className="sr-only">Close menu</span>
            </button>
          </div>

          <nav aria-label="Main" className="flex-1 px-5 pb-8 pt-4 sm:px-8">
            <ul className="flex flex-col border-t border-rule">
              <li>
                <NavLink href="/startups" section="startups" className={MENU_ITEM.base} currentClassName={MENU_ITEM.current}>
                  Browse startups
                </NavLink>
              </li>
              <li>
                <RolesNavLink className={MENU_ITEM.base} currentClassName={MENU_ITEM.current} />
              </li>
              <li>
                <EventsNavLink className={MENU_ITEM.base} currentClassName={MENU_ITEM.current} />
              </li>
              {account}
            </ul>
            <ul className="mt-6 flex flex-col">
              <li>
                <button
                  ref={aboutRef}
                  type="button"
                  aria-haspopup={home ? undefined : "dialog"}
                  aria-expanded={home ? undefined : aboutOpen}
                  aria-controls={home ? undefined : aboutId}
                  onClick={() => {
                    if (home) {
                      scrollAboutOnCloseRef.current = true;
                      close();
                      window.requestAnimationFrame(() => scrollToAbout({ focus: false }));
                      return;
                    }
                    setAboutOpen(true);
                  }}
                  className={MENU_ROW.base}
                >
                  <Info aria-hidden="true" strokeWidth={1.5} />
                  About
                </button>
              </li>
              {showSkyToggle && (
                <li>
                  <SkyModeToggle variant="menu" />
                </li>
              )}
            </ul>
          </nav>

          <p className="px-5 pb-8 text-xs leading-5 text-ink-3 sm:px-8">
            {DISCLAIMER}{" "}
            <Link
              href="/privacy"
              className={cn(
                "rounded-paper text-ink-2 underline decoration-rule-strong underline-offset-4 hover:text-ink",
                FOCUS,
                TOUCH_LINK,
              )}
            >
              Privacy
            </Link>
          </p>
        </div>
      </dialog>

      <AboutDialog
        id={aboutId}
        open={aboutOpen}
        onClose={closeAbout}
        onNavigate={closeAll}
        anchor={aboutRef}
        labelledBy={aboutHeadingId}
      >
        {about}
      </AboutDialog>

      <Suspense fallback={null}>
        <OnRouteChange onChange={closeAll} />
      </Suspense>
    </div>
  );
}
