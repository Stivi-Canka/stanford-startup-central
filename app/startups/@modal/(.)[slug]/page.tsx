import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { dossierMetadata, loadDossier } from "@/app/startups/_lib/dossier";
import { DossierFollow } from "@/components/catalogue/dossier-follow";
import { DossierIntro, DossierNotes, DossierReport } from "@/components/intro/dossier-connect";
import { applyForStartup } from "@/components/roles/dossier-apply";
import { dossierTitleId } from "@/components/catalogue/dossier-ids";
import { DossierOverlay, OverlayTitle } from "@/components/catalogue/dossier-overlay";
import { DossierSkeleton } from "@/components/catalogue/dossier-skeleton";
import { DossierLoadError, DossierMissing } from "@/components/catalogue/dossier-states";
import { Dossier } from "@/components/paper/dossier";
import { startupHref } from "@/lib/startups";

type Props = { params: Promise<{ slug: string }> };

// After repeated hot reloads Next can include one or more same-level (.) markers
// in this slot's parameter. A startup slug cannot contain them. Keep the usual
// slug validation and visibility checks in loadDossier for both reads.
function overlaySlug(param: string) {
  return param.replace(/^(?:\(\.\))+/, "");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return dossierMetadata(overlaySlug(slug));
}

// A folder opened from the catalogue: /startups/<slug> intercepted into the
// @modal slot, so the catalogue stays mounted behind it. The dialog and the
// white sheet's skeleton are the shared shell; the dossier streams in. A reload
// or direct link renders app/startups/[slug] instead.

/** Phones: the white sheet fills the screen without radius or shadow. */
const SHEET = "max-sm:min-h-svh max-sm:rounded-none max-sm:shadow-none max-sm:ring-0";

export default function DossierOverlayPage({ params }: Props) {
  return (
    <DossierOverlay>
      <Suspense fallback={<DossierSkeleton className={SHEET} />}>
        {params.then(({ slug }) => (
          <OverlayDossier slug={overlaySlug(slug)} />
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
        headingLevel="h2"
        headingId={titleId}
        follow={<DossierFollow startup={startup} />}
          intro={<DossierIntro startup={startup} />}
          report={<DossierReport startup={startup} />}
          notes={<DossierNotes startup={startup} />}
          applyFor={applyForStartup(startup)}
        className={SHEET}
      />
    </>
  );
}
