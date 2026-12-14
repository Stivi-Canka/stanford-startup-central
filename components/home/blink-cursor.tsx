"use client";

import { useEffect, useRef } from "react";
import styles from "./landing.module.css";

const DOTS = Array.from({ length: 10 }, (_, i) => i);

/**
 * The dot-matrix cursor after "20__". It blinks only while it is on screen
 * (an IntersectionObserver sets `data-live`), never under reduced motion, and
 * stays lit and still without JavaScript.
 */
export function BlinkCursor() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) el.dataset.live = "";
      else delete el.dataset.live;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <span ref={ref} aria-hidden="true" className={styles.cursor}>
      {DOTS.map((dot) => (
        <span key={dot} />
      ))}
    </span>
  );
}
