"use client";

import { useEffect } from "react";
import { DossierOverlay, OverlayTitle } from "@/components/catalogue/dossier-overlay";
import { Button } from "@/components/paper/button";
import { DOSSIER_SHEET } from "@/components/paper/dossier";
import { DotPatch } from "@/components/paper/empty";
import { H1 } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// An unexpected error while rendering the overlay: still a paper dialog over
// the catalogue (close it with Esc or the close button), with a way to retry.
export default function DossierOverlayError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
    console.error(digest ? `Dossier overlay error (digest ${digest})` : "Dossier overlay error", error);
  }, [error]);

  const id = "dossier-overlay-error";
  return (
    <DossierOverlay>
      <OverlayTitle id={id} />
      <div role="alert" className={cn(DOSSIER_SHEET, "max-sm:min-h-svh max-sm:rounded-none max-sm:shadow-none max-sm:ring-0")}>
        <DotPatch className="text-danger/70" />
        <h2 id={id} className={cn(H1, "mt-6")}>
          Couldn&apos;t open this startup
        </h2>
        <p className="mt-2 text-base leading-[26px] text-ink-2">Try again in a moment.</p>
        <Button onClick={() => retry()} className="mt-6">
          Try again
        </Button>
      </div>
    </DossierOverlay>
  );
}
