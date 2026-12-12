"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, ViewTransition } from "react";
import { SiteName } from "@/components/nav/site-name";
import { SkipLink } from "@/components/nav/skip-link";
import { Button, buttonClass } from "@/components/paper/button";
import { Notice } from "@/components/paper/notice";
import { MastheadFrame } from "@/components/masthead-frame";
import { HEADER_ROW } from "@/lib/layout";

// The frame accepts a session-free header so this client boundary can render independently.
export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  const pathname = usePathname();

  useEffect(() => {
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
    console.error(digest ? `Dashboard error (digest ${digest})` : "Dashboard error", error);
  }, [error]);

  return (
    <MastheadFrame
      title="Dashboard"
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
        title="This page couldn't load"
        actions={
          <>
            <Button onClick={() => retry()}>Try again</Button>
            {pathname !== "/dashboard" && (
              <Link href="/dashboard" className={buttonClass({ variant: "secondary" })}>
                Back to dashboard
              </Link>
            )}
          </>
        }
      >
        Try again in a moment.
      </Notice>
    </MastheadFrame>
  );
}
