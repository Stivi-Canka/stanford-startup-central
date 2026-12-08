"use client";

import dynamic from "next/dynamic";

// PageSky, loaded only when a page actually renders it. The root not-found
// page uses the sky, and Next.js includes that page's client references with
// every route (the dashboards too), so a direct import would ship the WebGL
// sky's code everywhere. Until it loads, the page's own dark background shows.
export const LazyPageSky = dynamic(() => import("@/components/page-sky/page-sky").then((m) => m.PageSky), {
  loading: () => null,
});
