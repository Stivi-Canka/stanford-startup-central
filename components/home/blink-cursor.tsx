"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Marks its element `data-live` while it is on screen, so a blinking cursor
 * inside it (`.cursorDots` in landing.module.css) only animates while it can be
 * seen. Never blinks under reduced motion; without JavaScript it stays lit.
 */
export function BlinkWhenVisible({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver((entries) => {
      // The latest entry wins if several queued up during a fast scroll.
      if (entries[entries.length - 1]?.isIntersecting) el.dataset.live = "";
      else delete el.dataset.live;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <span ref={ref} className={cn("block", className)}>
      {children}
    </span>
  );
}
