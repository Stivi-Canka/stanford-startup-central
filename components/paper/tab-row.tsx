"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

// The sliding list inside Tabs. On a narrow screen the row can be wider than
// the page, so it opens with the current tab in view and fades whichever edge
// still hides tabs (the mask is in globals.css, on [data-tab-row]).

/** Room left beside the current tab, so the neighbour's first letters show. */
const PEEK_PX = 32;

export function TabRow({ current, className, children }: { current: string | null; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const row = ref.current;
    if (!row) return;

    const markEdges = () => {
      const hidden = row.scrollWidth - row.clientWidth;
      row.toggleAttribute("data-more-start", row.scrollLeft > 1);
      row.toggleAttribute("data-more-end", row.scrollLeft < hidden - 1);
    };

    const tab = row.querySelector<HTMLElement>('[aria-current="page"]');
    if (tab) {
      const left = tab.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft;
      const right = left + tab.offsetWidth;
      if (right + PEEK_PX > row.scrollLeft + row.clientWidth) row.scrollLeft = right + PEEK_PX - row.clientWidth;
      else if (left - PEEK_PX < row.scrollLeft) row.scrollLeft = left - PEEK_PX;
    }
    markEdges();

    row.addEventListener("scroll", markEdges, { passive: true });
    const resize = new ResizeObserver(markEdges);
    resize.observe(row);
    return () => {
      row.removeEventListener("scroll", markEdges);
      resize.disconnect();
    };
  }, [current]);

  return (
    <ul ref={ref} data-tab-row="" className={cn("overflow-x-auto", className)}>
      {children}
    </ul>
  );
}
