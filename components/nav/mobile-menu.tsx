"use client";

import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { Suspense, useCallback, useEffect, useId, useRef, useState } from "react";
import { NavLinks } from "@/components/nav-links";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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

/**
 * The phone header's menu: a button (Menu / X) that opens a solid panel below
 * the header with the main links and then `auth` (Sign in / Sign up, or the
 * signed-in email and Log out, rendered on the server and passed in).
 *
 * The panel is `absolute inset-x-0 top-full`, so it spans the nearest
 * positioned ancestor: the <header>. Keep the elements between them static.
 *
 * It closes on a link tap, Escape (focus returns to the button), a tap outside,
 * a route change, or when the screen widens to `sm`. While open it carries
 * `data-mobile-menu-open`, so a header can style itself with `has-[...]`.
 * It's a disclosure, not a modal: the panel follows the button in tab order.
 */
export function MobileMenu({ auth, className }: { auth: React.ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setOpen(false);
    };
    const wide = window.matchMedia("(min-width: 640px)");
    const onWide = () => wide.matches && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    wide.addEventListener("change", onWide);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    <div className={className}>
      <Button
        ref={buttonRef}
        type="button"
        variant="outline"
        size="sm"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        // 32px like the sun/moon button, with a 44px hit area.
        className="relative w-8 shrink-0 px-0 after:absolute after:-inset-1.5 after:content-[''] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
      >
        {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </Button>

      {/* `hidden` toggles display, which also restarts the entry animation. */}
      <div
        ref={panelRef}
        id={id}
        hidden={!open}
        data-mobile-menu-open={open ? "" : undefined}
        onClick={(e) => {
          if ((e.target as Element).closest("a")) setOpen(false);
        }}
        className={cn(
          "absolute inset-x-0 top-full border-b border-white/10 bg-[#04060b]/95 text-white shadow-2xl shadow-black/50 backdrop-blur-md",
          "motion-safe:duration-150 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-1",
        )}
      >
        <div className="px-5 pb-5 pt-2">
          <NavLinks variant="menu" />
          <div className="mt-3 border-t border-white/10 pt-4">{auth}</div>
        </div>
      </div>

      <Suspense fallback={null}>
        <OnRouteChange onChange={close} />
      </Suspense>
    </div>
  );
}
