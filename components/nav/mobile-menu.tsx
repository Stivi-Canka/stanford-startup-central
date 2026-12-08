"use client";

import { Info, Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { Suspense, useCallback, useEffect, useId, useRef, useState } from "react";
import { AboutDialog } from "@/components/about/about-dialog";
import { SkyModeToggle } from "@/components/sky-mode-toggle";
import { DISCLAIMER } from "@/lib/site";
import { cn } from "@/lib/utils";
import { EASE_IN, EASE_OUT, prefersReducedMotion, useModalDialog } from "./dialog";
import { NavLink } from "./nav-link";
import { SiteName } from "./site-name";
import { ICON_BUTTON, MENU_ITEM, MENU_ROW, type NavVariant } from "./styles";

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

// The menu's surface. Marketing: night paper with a static halftone texture,
// faint navy dots fading down from the top like the sky and larger sandstone
// dots rising from the bottom like the lit plaza. App: the graphite surface
// and its dot grid (DESIGN.md §2.2). Pure CSS; nothing moves.
const SURFACE: Record<NavVariant, { paper: string; layers: React.CSSProperties[] }> = {
  marketing: {
    paper: "bg-site-ink text-white",
    layers: [
      {
        backgroundImage: "radial-gradient(circle at 1px 1px, rgb(104 122 182 / 0.2) 0.9px, transparent 1.4px)",
        backgroundSize: "7px 7px",
        maskImage: "linear-gradient(to bottom, #000 0%, rgb(0 0 0 / 0.35) 45%, transparent 80%)",
        WebkitMaskImage: "linear-gradient(to bottom, #000 0%, rgb(0 0 0 / 0.35) 45%, transparent 80%)",
      },
      {
        backgroundImage: "radial-gradient(circle at 3.5px 3.5px, rgb(217 195 160 / 0.2) 1.3px, transparent 1.9px)",
        backgroundSize: "7px 7px",
        maskImage: "linear-gradient(to top, #000 0%, rgb(0 0 0 / 0.5) 18%, transparent 42%)",
        WebkitMaskImage: "linear-gradient(to top, #000 0%, rgb(0 0 0 / 0.5) 18%, transparent 42%)",
      },
    ],
  },
  app: {
    paper: "bg-app-bg text-app-text",
    layers: [
      {
        backgroundImage: "radial-gradient(circle at 1px 1px, rgb(255 255 255 / 0.05) 0.8px, transparent 1.2px)",
        backgroundSize: "8px 8px",
      },
    ],
  },
};

const RULE: Record<NavVariant, string> = { marketing: "border-white/10", app: "border-app-line" };
const FINE: Record<NavVariant, string> = {
  marketing: "text-xs leading-relaxed text-zinc-400",
  app: "font-mono text-xs leading-relaxed text-app-faint",
};

/**
 * The phone header's menu (below sm): a button that opens a full-screen menu
 * with Browse startups, `account` (Sign in, or Dashboard, Settings and Sign
 * out; server-rendered <li>s), About (the About panel, `about`, as a dialog
 * over the menu) and, on marketing pages, the day/night switch.
 *
 * A modal dialog: focus moves in and stays, Esc or the close button closes it
 * and focus returns to the menu button, the page doesn't scroll behind it, and
 * it closes on a route change, when a link is followed, on sign out, and when
 * the screen widens past sm.
 */
export function MobileMenu({
  variant,
  showSkyToggle,
  account,
  about,
  aboutHeadingId,
  className,
}: {
  variant: NavVariant;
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
  const close = useCallback(() => setOpen(false), []);
  const closeAbout = useCallback(() => setAboutOpen(false), []);
  const closeAll = useCallback(() => {
    setAboutOpen(false);
    setOpen(false);
  }, []);

  const ref = useModalDialog({
    open,
    onClose: close,
    returnFocus: () => buttonRef.current,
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
      body?.animate([{ transform: "translateY(12px)" }, { transform: "none" }], { duration: 280, easing: EASE_OUT });
    },
    exit: (dialog) =>
      dialog.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: prefersReducedMotion() ? 120 : 160,
        easing: EASE_IN,
        fill: "forwards",
      }),
  });

  // The menu button is hidden from sm up, so the menu closes if the screen widens.
  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia("(min-width: 640px)");
    const onWide = () => {
      if (wide.matches) closeAll();
    };
    wide.addEventListener("change", onWide);
    return () => wide.removeEventListener("change", onWide);
  }, [open, closeAll]);

  const surface = SURFACE[variant];
  const app = variant === "app";

  return (
    <div className={className}>
      <button
        ref={buttonRef}
        type="button"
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
        className={cn(
          "fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden border-0 p-0 backdrop:bg-transparent",
          surface.paper,
        )}
      >
        {surface.layers.map((style, i) => (
          <div key={i} aria-hidden="true" className="pointer-events-none absolute inset-0" style={style} />
        ))}
        <div ref={bodyRef} className="absolute inset-0 flex flex-col overflow-y-auto overscroll-contain">
          {/* The header row again, so the close button sits where the menu button was. */}
          <div className={cn("flex h-16 shrink-0 items-center justify-between gap-3 px-5", app && "border-b border-app-line")}>
            <SiteName variant={variant} />
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              className={cn(ICON_BUTTON[variant], "after:-inset-2")}
            >
              <X aria-hidden="true" strokeWidth={1.5} />
              <span className="sr-only">Close menu</span>
            </button>
          </div>

          <nav aria-label="Main" className="flex-1 px-3 pb-8 pt-6">
            <ul className="flex flex-col gap-1">
              <li>
                <NavLink href="/startups" section="startups" className={MENU_ITEM[variant].base} currentClassName={MENU_ITEM[variant].current}>
                  Browse startups
                </NavLink>
              </li>
              {account}
            </ul>
            <ul className={cn("mt-6 flex flex-col gap-1 border-t pt-4", RULE[variant])}>
              <li>
                <button
                  ref={aboutRef}
                  type="button"
                  aria-haspopup="dialog"
                  aria-expanded={aboutOpen}
                  aria-controls={aboutId}
                  onClick={() => setAboutOpen(true)}
                  className={MENU_ROW[variant].base}
                >
                  <Info aria-hidden="true" strokeWidth={1.5} />
                  About
                </button>
              </li>
              {showSkyToggle && !app && (
                <li>
                  <SkyModeToggle variant="menu" />
                </li>
              )}
            </ul>
          </nav>

          <p className={cn("px-5 pb-8", FINE[variant])}>{DISCLAIMER}</p>
        </div>
      </dialog>

      <AboutDialog
        id={aboutId}
        open={aboutOpen}
        onClose={closeAbout}
        onNavigate={closeAll}
        anchor={aboutRef}
        labelledBy={aboutHeadingId}
        variant={variant}
      >
        {about}
      </AboutDialog>

      <Suspense fallback={null}>
        <OnRouteChange onChange={closeAll} />
      </Suspense>
    </div>
  );
}
