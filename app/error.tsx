"use client";

import Link from "next/link";
import { useEffect } from "react";
import { SKY_CARD, SKY_LINK } from "@/components/page-sky/styles";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// The error screen for any page that throws while rendering (marketing pages
// and dashboards alike). It replaces everything inside the root layout, so it
// brings its own background: a still field of faint dots on night ink, with
// no canvas or WebGL that could fail again. It never shows the error itself;
// server errors arrive with a digest that matches the server logs.

const DOTS: React.CSSProperties = {
  backgroundImage: "radial-gradient(circle at 1px 1px, rgb(217 195 160 / 0.09) 0.9px, transparent 1.4px)",
  backgroundSize: "8px 8px",
  maskImage: "radial-gradient(ellipse 90% 70% at 50% 45%, #000 30%, transparent 100%)",
  WebkitMaskImage: "radial-gradient(ellipse 90% 70% at 50% 45%, #000 30%, transparent 100%)",
};

const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 focus-visible:ring-0";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
    console.error(digest ? `Page error (digest ${digest})` : "Page error", error);
  }, [error]);

  return (
    <main className="dark relative isolate flex min-h-svh flex-col items-center justify-center bg-[#04060b] px-5 py-16 text-white [color-scheme:dark] sm:px-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" style={DOTS} />
      <div className={cn(SKY_CARD, "w-full max-w-md p-8 sm:p-10")}>
        <div role="alert">
          <h1 className="text-3xl font-semibold leading-[1.1] tracking-tight">Something went wrong</h1>
          <p className="mt-3 leading-relaxed text-zinc-300">
            This page couldn&apos;t load. Try again, or go back to the home page.
          </p>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button type="button" onClick={() => retry()} className={cn("h-11 px-5 text-sm", FOCUS)}>
            Try again
          </Button>
          <Link href="/" className={cn(SKY_LINK, "inline-flex min-h-11 items-center rounded-sm text-sm")}>
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
