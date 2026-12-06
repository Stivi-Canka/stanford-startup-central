"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * The pinned hero. As the page scrolls, it sets two CSS variables on itself:
 * --hero-p (0 at the top, 1 once the first section covers the hero) and
 * --hero-drift (how far the heading drifts up, 0 for reduced motion). Children
 * use them for opacity and for moving page content; the dot canvas itself is
 * never moved or scaled.
 */
export function HeroScroll({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    const update = () => {
      raf = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / Math.max(1, el.clientHeight)));
      el.style.setProperty("--hero-p", p.toFixed(4));
      el.style.setProperty("--hero-drift", `${reducedMotion.matches ? 0 : (-90 * p).toFixed(1)}px`);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    reducedMotion.addEventListener("change", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      reducedMotion.removeEventListener("change", onScroll);
    };
  }, []);

  return (
    <section ref={ref} className={cn("sticky top-0", className)} style={{ "--hero-p": 0, "--hero-drift": "0px" } as React.CSSProperties}>
      {children}
    </section>
  );
}
