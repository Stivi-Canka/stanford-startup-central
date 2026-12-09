import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { dossierMetadata, loadDossier } from "@/app/startups/_lib/dossier";
import { DossierActions } from "@/components/catalogue/dossier-actions";
import { DossierLoadError } from "@/components/catalogue/dossier-states";
import { dossierTitleId } from "@/components/catalogue/dossier-ids";
import { buttonClass } from "@/components/paper/button";
import { Dossier } from "@/components/paper/dossier";
import { DossierSkeleton } from "@/components/catalogue/dossier-skeleton";
import { CATALOGUE_PATH } from "@/lib/catalogue";
import { startupHref } from "@/lib/startups";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return dossierMetadata(slug);
}

// A startup's dossier as its own page: a direct visit, a shared link or a
// reload. (Opened from the catalogue, the same URL shows as an overlay
// instead: app/startups/@modal/(.)[slug].) The back link and the sheet's
// skeleton are the static shell; the dossier streams in.
export default function StartupPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-[55rem] px-5 pb-24 pt-4 sm:px-8 sm:pt-8">
      <Link href={CATALOGUE_PATH} className={buttonClass({ variant: "quiet", size: "sm", className: "-ml-3" })}>
        <ArrowLeft aria-hidden="true" strokeWidth={1.5} />
        All startups
      </Link>
      <div className="mt-4">
        <Suspense fallback={<DossierSkeleton />}>
          {params.then(({ slug }) => (
            <DossierPage slug={slug} />
          ))}
        </Suspense>
      </div>
    </main>
  );
}

async function DossierPage({ slug }: { slug: string }) {
  const result = await loadDossier(slug);
  if (result.kind === "redirect") permanentRedirect(startupHref(result.slug));
  if (result.kind === "missing") notFound();
  // loadDossier only queries slugs and ids it has validated, so the link is safe.
  if (result.kind === "error") return <DossierLoadError retryHref={startupHref(slug)} />;

  const { startup, updates } = result;
  return (
    <Dossier
      startup={startup}
      updates={updates}
      headingId={dossierTitleId("page", startup.slug)}
      actions={<DossierActions startup={startup} />}
    />
  );
}
