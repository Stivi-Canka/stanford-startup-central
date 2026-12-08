"use client";

import { useEffect, useRef } from "react";

// A one-time confirmation after a redirect (e.g. "Update posted."), driven by
// a query parameter. It takes focus so screen readers announce it, then drops
// the parameter from the URL, so a reload or a shared link doesn't repeat it.

export function Flash({ message, param }: { message: string; param: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    const url = new URL(window.location.href);
    if (url.searchParams.has(param)) {
      url.searchParams.delete(param);
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
  }, [param]);

  return (
    <p
      ref={ref}
      tabIndex={-1}
      role="status"
      className="flex items-center gap-2 rounded-sm border border-app-line bg-app-surface px-4 py-3 text-sm text-app-ok outline-none"
    >
      <span aria-hidden="true" className="font-mono text-xs">
        ●
      </span>
      {message}
    </p>
  );
}
