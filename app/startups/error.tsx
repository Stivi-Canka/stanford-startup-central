"use client";

import Link from "next/link";
import { useEffect, ViewTransition } from "react";
import { SiteName } from "@/components/nav/site-name";
import { Button, buttonClass } from "@/components/paper/button";
import { Notice } from "@/components/paper/notice";
import { SiteFooter } from "@/components/site-footer";
import { CATALOGUE_PATH } from "@/lib/catalogue";
import { CONTAINER, HEADER_ROW } from "@/lib/layout";
import { PageForm } from "@/lib/page-form";
import { cn } from "@/lib/utils";

// Unexpected error boundary for /startups and /startups/[slug]. Renders the
// MastheadPage structure directly with a client-safe header (SiteName only,
// because SiteNav imports server-only session helpers that client error
// boundaries cannot load). Failed data queries render their own inline state.
export default function StartupsError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
    console.error(digest ? `Startups page error (digest ${digest})` : "Startups page error", error);
  }, [error]);

  return (
    <>
      <PageForm form="masthead" />

      <ViewTransition name="site-header" share="auto" default="none">
        <header className="relative z-30">
          <nav aria-label="Main" className={HEADER_ROW}>
            <SiteName variant="scene" />
          </nav>
        </header>
      </ViewTransition>

      <ViewTransition name="masthead-text" enter="auto" exit="auto" share="auto" default="none">
        <div
          data-masthead-band=""
          className={cn(
            CONTAINER,
            "relative z-20 flex h-[calc(var(--mh)-4rem)] flex-col justify-end pb-3.5 text-paper-board [color-scheme:dark] [text-shadow:0_1px_8px_rgb(4_6_11/0.85)] sm:pb-7 lg:pb-8",
          )}
        >
          <h1 className="font-dots text-[36px] font-bold leading-[0.95] text-paper-board [font-variation-settings:'ROND'_100] sm:text-[52px] lg:text-[64px]">
            Startups
          </h1>
          <p className="mt-1.5 font-mono text-[13px] leading-5 text-paper-board/90 sm:mt-2.5">Unexpected error</p>
        </div>
      </ViewTransition>

      <ViewTransition name="paper" enter="auto" exit="auto" share="auto" default="none">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 top-[var(--mh)] z-0 bg-paper [color-scheme:light]"
        />
      </ViewTransition>

      <ViewTransition name="page-content" enter="auto" exit="auto" share="auto" default="none">
        <div className={cn(CONTAINER, "relative z-10 flex min-h-[calc(100svh-var(--mh))] flex-col text-ink [color-scheme:light]")}>
          <main className="flex min-w-0 flex-1 flex-col pt-8 sm:pt-10 lg:pt-12">
            <Notice
              as="div"
              headingLevel="h2"
              role="alert"
              tone="danger"
              title="This page didn't load"
              actions={
                <>
                  <Button onClick={() => retry()}>Try again</Button>
                  <Link href={CATALOGUE_PATH} className={buttonClass({ variant: "secondary" })}>
                    All startups
                  </Link>
                </>
              }
            >
              Try again in a moment.
            </Notice>
          </main>
          <SiteFooter />
        </div>
      </ViewTransition>
    </>
  );
}
