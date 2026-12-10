"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonClass } from "@/components/paper/button";
import { Notice } from "@/components/paper/notice";
import { CATALOGUE_PATH } from "@/lib/catalogue";

// An unexpected error while rendering the catalogue or a dossier page. It
// shows inside the catalogue's layout, so the header and the sheet stay: a
// short message on the sheet. (Failed queries don't land here: they show their
// own message in place.)
export default function StartupsError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
    console.error(digest ? `Startups page error (digest ${digest})` : "Startups page error", error);
  }, [error]);

  return (
    <Notice
      role="alert"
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
  );
}
