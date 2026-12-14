"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { formatAbsoluteDate, formatRelativeDate } from "@/lib/dates";

/**
 * Renders a semantic `<time>` element showing a deterministic UTC absolute date
 * on SSR (safe under Next.js cacheComponents and partialPrefetching — never
 * reads the clock during server render) and upgrading to a live relative date
 * after mount, while keeping the exact absolute date in the `title` tooltip.
 */
export function RelativeTime({
  date,
  prefix,
  className,
}: {
  date: string;
  prefix?: string;
  className?: string;
}): React.JSX.Element {
  const absoluteDate = formatAbsoluteDate(date);
  const [relative, setRelative] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => setRelative(formatRelativeDate(date, Date.now()));
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    return () => window.clearInterval(timer);
  }, [date]);

  const text = relative ?? absoluteDate;
  return (
    <time dateTime={date} title={absoluteDate} className={className}>
      {prefix ? `${prefix} ${text}` : text}
    </time>
  );
}
