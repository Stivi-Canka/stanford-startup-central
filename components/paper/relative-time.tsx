"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { formatAbsoluteDate, formatRelativeDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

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
    // nowrap: "Dec 15, 2026" never breaks inside a narrow column before or after the relative swap.
    <time dateTime={date} title={absoluteDate} className={cn("whitespace-nowrap", className)}>
      {prefix ? `${prefix} ${text}` : text}
    </time>
  );
}

/** A relative date on screen and the absolute date in print, where "5 minutes ago" would go stale. */
export function PrintableDate({ date, prefix }: { date: string; prefix?: string }): React.JSX.Element {
  return (
    <>
      <RelativeTime date={date} prefix={prefix} className="print:hidden" />
      <span className="hidden print:inline">{[prefix, formatAbsoluteDate(date)].filter(Boolean).join(" ")}</span>
    </>
  );
}
