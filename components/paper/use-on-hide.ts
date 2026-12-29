"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Runs when this page goes away. Next.js keeps the last few pages mounted but
 * hidden, so without it a form left on "Signing in…", with its password still
 * filled in, is exactly what the next visit in this tab gets.
 */
export function useOnHide(reset: () => void) {
  const latest = useRef(reset);
  useLayoutEffect(() => {
    latest.current = reset;
  });
  useLayoutEffect(() => () => latest.current(), []);
}
