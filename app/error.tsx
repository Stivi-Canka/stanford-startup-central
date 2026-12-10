"use client";

import Link from "next/link";
import { useEffect } from "react";
import { SiteName } from "@/components/nav/site-name";
import { HEADER_ROW, TO_HOME } from "@/components/nav/styles";
import { Button, buttonClass } from "@/components/paper/button";
import { Notice } from "@/components/paper/notice";
import { Sheet } from "@/components/paper/sheet";

// The error screen for any page that throws while rendering. It replaces
// everything inside the root layout, so the shared sky stays (the backdrop
// lives in the root layout and falls back to a CSS gradient on its own); the
// page brings a header row with the site name and a short message on the
// sheet. It never shows the error itself; server errors arrive with a digest
// that matches the server logs.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
    console.error(digest ? `Page error (digest ${digest})` : "Page error", error);
  }, [error]);

  return (
    <div className="flex min-h-svh flex-col">
      <header className="relative z-30">
        <div className={HEADER_ROW}>
          <SiteName variant="scene" transitionTypes={TO_HOME} />
        </div>
      </header>
      <Sheet>
        <Notice
          role="alert"
          title="Something went wrong"
          actions={
            <>
              <Button onClick={() => retry()}>Try again</Button>
              <Link href="/" transitionTypes={TO_HOME} className={buttonClass({ variant: "secondary" })}>
                Go home
              </Link>
            </>
          }
        >
          This page couldn&apos;t load.
        </Notice>
      </Sheet>
    </div>
  );
}
