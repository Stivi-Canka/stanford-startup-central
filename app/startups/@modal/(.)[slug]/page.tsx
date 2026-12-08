import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { dossierMetadata, loadDossier } from "@/app/startups/_lib/dossier";
import { DossierFollow } from "@/components/catalogue/dossier-follow";
import { DossierOverlay, OverlayTitle } from "@/components/catalogue/dossier-overlay";
import { DossierLoadError, DossierMissing } from "@/components/catalogue/dossier-states";
import { dossierTitleId } from "@/components/catalogue/styles";
import { Dossier } from "@/components/startups/dossier";
import { DossierSkeleton } from "@/components/startups/dossier-skeleton";
import { startupHref } from "@/lib/startups";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return dossierMetadata(slug);
}

// A folder opened from the catalogue: /startups/<slug> intercepted into the
// @modal slot, so the catalogue stays behind it. The dialog and the sheet's
// skeleton are the shared shell (one prefetch for every folder); the dossier
// streams in. A reload or a shared link renders app/startups/[slug] instead.

/** Phones: the sheet fills the screen. */
const SHEET = "max-sm:min-h-svh max-sm:rounded-none max-sm:ring-0";

export default function DossierOverlayPage({ params }: Props) {
  return (
    <DossierOverlay>
      <Suspense fallback={<DossierSkeleton variant="overlay" className={SHEET} />}>
        {params.then(({ slug }) => (
          <OverlayDossier slug={slug} />
        ))}
      </Suspense>
    </DossierOverlay>
  );
}

async function OverlayDossier({ slug }: { slug: string }) {
  const result = await loadDossier(slug);
  if (result.kind === "redirect") permanentRedirect(startupHref(result.slug));

  if (result.kind !== "found") {
    const id = `dossier-overlay-message-${result.kind}`;
    return (
      <>
        <OverlayTitle id={id} />
        {result.kind === "missing" ? (
          <DossierMissing as="h2" id={id} className={SHEET} />
        ) : (
          <DossierLoadError as="h2" id={id} retryHref={startupHref(slug)} className={SHEET} />
        )}
      </>
    );
  }

  const { startup, updates } = result;
  const titleId = dossierTitleId("overlay", startup.slug);
  return (
    <>
      <OverlayTitle id={titleId} />
      <Dossier
        startup={startup}
        updates={updates}
        variant="overlay"
        headingId={titleId}
        followSlot={<DossierFollow startup={startup} />}
        className={SHEET}
      />
    </>
  );
}
