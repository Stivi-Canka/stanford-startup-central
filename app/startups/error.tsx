"use client";

import Link from "next/link";
import { useEffect } from "react";
import { DotPatch } from "@/components/catalogue/dot-patch";
import { CAT_BUTTON_PRIMARY, CAT_LINK, FOLDER_FRONT } from "@/components/catalogue/styles";
import { cn } from "@/lib/utils";

// An unexpected error while rendering the catalogue or a dossier page. It
// shows inside the catalogue's layout, so the header and the quiet sky stay.
// (Failed queries don't land here: they show their own message in place.)
export default function StartupsError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
    console.error(digest ? `Startups page error (digest ${digest})` : "Startups page error", error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 py-16 sm:px-8">
      <div
        role="alert"
        className={cn(FOLDER_FRONT, "rounded-md px-6 py-12 text-center shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] sm:px-10")}
      >
        <DotPatch className="mx-auto opacity-60" />
        <h1 className="mt-6 text-2xl font-semibold leading-[1.1] tracking-tight text-white">This page didn&apos;t load</h1>
        <p className="mx-auto mt-3 max-w-sm text-zinc-300">Try again, or go back to all startups.</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          <button type="button" onClick={() => retry()} className={CAT_BUTTON_PRIMARY}>
            Try again
          </button>
          <Link href="/startups" className={cn(CAT_LINK, "inline-flex min-h-11 items-center text-sm")}>
            All startups
          </Link>
        </div>
      </div>
    </main>
  );
}
