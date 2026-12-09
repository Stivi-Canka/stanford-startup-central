"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonClass } from "@/components/paper/button";
import { DotPatch } from "@/components/paper/empty";
import { CATALOGUE_PATH } from "@/lib/catalogue";

// An unexpected error while rendering the catalogue or a dossier page. It
// shows inside the catalogue's layout, on the Print, so the header stays: a
// short note on a sheet. (Failed queries don't land here: they show their own
// message in place.)
export default function StartupsError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
    console.error(digest ? `Startups page error (digest ${digest})` : "Startups page error", error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center px-5 py-16 sm:px-0">
      <div className="rounded-[2px] bg-paper-sheet p-6 text-ink shadow-sheet sm:p-8">
        <div role="alert">
          <DotPatch />
          <h1 className="mt-6 text-2xl font-bold leading-[30px] tracking-[-0.02em] text-ink">This page didn&apos;t load</h1>
          <p className="mt-3 text-[15px] leading-[22px] text-ink-2">Try again in a moment.</p>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={() => retry()}>Try again</Button>
          <Link href={CATALOGUE_PATH} className={buttonClass({ variant: "secondary" })}>
            All startups
          </Link>
        </div>
      </div>
    </main>
  );
}
