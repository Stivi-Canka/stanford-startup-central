"use client";

import { useEffect } from "react";
import { DotPatch } from "@/components/catalogue/dot-patch";
import { DossierOverlay, OverlayTitle } from "@/components/catalogue/dossier-overlay";
import { CAT_BUTTON_PRIMARY, DOSSIER_PAPER } from "@/components/catalogue/styles";
import { cn } from "@/lib/utils";

// An unexpected error while rendering the overlay: still a dialog over the
// catalogue (close it with Esc or the close button), with a way to retry.
export default function DossierOverlayError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
    console.error(digest ? `Dossier overlay error (digest ${digest})` : "Dossier overlay error", error);
  }, [error]);

  const id = "dossier-overlay-error";
  return (
    <DossierOverlay>
      <OverlayTitle id={id} />
      <div
        role="alert"
        className={cn(
          DOSSIER_PAPER,
          "rounded-md px-6 py-12 text-center shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] ring-1 ring-white/[0.06] max-sm:min-h-svh max-sm:rounded-none sm:mt-7 sm:px-10 sm:py-16",
        )}
      >
        <DotPatch className="mx-auto opacity-60" />
        <h2 id={id} className="mt-6 text-2xl font-semibold leading-[1.1] tracking-tight text-white">
          Couldn&apos;t open this startup
        </h2>
        <p className="mx-auto mt-3 max-w-sm text-zinc-300">Try again, or close this and pick another folder.</p>
        <button type="button" onClick={() => retry()} className={cn(CAT_BUTTON_PRIMARY, "mt-8")}>
          Try again
        </button>
      </div>
    </DossierOverlay>
  );
}
