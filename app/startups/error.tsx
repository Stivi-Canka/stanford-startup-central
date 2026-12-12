"use client";

import Link from "next/link";
import { useEffect, ViewTransition } from "react";
import { SiteName } from "@/components/nav/site-name";
import { SkipLink } from "@/components/nav/skip-link";
import { Button, buttonClass } from "@/components/paper/button";
import { Notice } from "@/components/paper/notice";
import { MastheadFrame } from "@/components/masthead-frame";
import { CATALOGUE_PATH } from "@/lib/catalogue";
import { HEADER_ROW } from "@/lib/layout";

// The frame accepts a session-free header so this client boundary can render independently.
export default function StartupsError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
    console.error(digest ? `Startups page error (digest ${digest})` : "Startups page error", error);
  }, [error]);

  return (
    <MastheadFrame
      title="Startups"
      context="Unexpected error"
      header={
        <ViewTransition name="site-header" share="auto" default="none">
          <header className="relative z-30">
            <SkipLink />
            <nav aria-label="Main" className={HEADER_ROW}>
              <SiteName variant="scene" />
            </nav>
          </header>
        </ViewTransition>
      }
    >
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
    </MastheadFrame>
  );
}
