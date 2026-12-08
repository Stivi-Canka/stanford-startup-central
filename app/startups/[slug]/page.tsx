import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { dossierMetadata, loadDossier } from "@/app/startups/_lib/dossier";
import { DossierFollow } from "@/components/catalogue/dossier-follow";
import { DossierLoadError } from "@/components/catalogue/dossier-states";
import { CAT_FOCUS, dossierTitleId } from "@/components/catalogue/styles";
import { Dossier } from "@/components/startups/dossier";
import { DossierSkeleton } from "@/components/startups/dossier-skeleton";
import { CATALOGUE_PATH } from "@/lib/catalogue";
import { startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";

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
    <main className="mx-auto w-full max-w-4xl px-5 pb-24 pt-6 sm:px-8 sm:pt-10">
      <Link
        href={CATALOGUE_PATH}
        className={cn(
          "inline-flex min-h-11 items-center gap-2 rounded-sm text-sm text-zinc-300 transition-colors hover:text-white",
          CAT_FOCUS,
        )}
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
        All startups
      </Link>
      <div className="mt-4">
        <Suspense fallback={<DossierSkeleton variant="page" />}>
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
      variant="page"
      headingId={dossierTitleId("page", startup.slug)}
      followSlot={<DossierFollow startup={startup} />}
    />
  );
}
