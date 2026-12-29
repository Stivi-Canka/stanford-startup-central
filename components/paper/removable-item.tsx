"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { focusHeading } from "./form";

/**
 * For a row that can go away after an action (approved, deleted, revoked): if
 * it held keyboard focus, its section's heading takes it, rather than the top
 * of the page.
 */
export function useFocusHandoff(ref: RefObject<HTMLElement | null>, headingId: string) {
  useLayoutEffect(() => {
    const item = ref.current;
    return () => {
      if (!item?.contains(document.activeElement)) return;
      window.requestAnimationFrame(() => {
        if (document.activeElement === null || document.activeElement === document.body) focusHeading(headingId);
      });
    };
  }, [ref, headingId]);
}

/** A list item that hands its focus on when it goes away. Table rows call useFocusHandoff themselves. */
export function RemovableItem({ headingId, ...props }: React.LiHTMLAttributes<HTMLLIElement> & { headingId: string }) {
  const ref = useRef<HTMLLIElement>(null);
  useFocusHandoff(ref, headingId);
  return <li ref={ref} {...props} />;
}
