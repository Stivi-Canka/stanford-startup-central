import type { Metadata } from "next";
import { Suspense } from "react";
import { AddStartup } from "@/components/catalogue/add-startup";
import { CatalogueControls, CatalogueControlsFallback } from "@/components/catalogue/controls";
import { CatalogueGridFallback } from "@/components/catalogue/grid-fallback";
import { CatalogueGridSkeleton } from "@/components/catalogue/grid-skeleton";
import { CatalogueResults } from "@/components/catalogue/results";
import { CatalogueStats, CatalogueStatsFallback } from "@/components/catalogue/stats";
import { CATALOGUE_PATH, type CatalogueSearchParams } from "@/lib/catalogue";
import { SITE_OG_IMAGE } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";
import { SheetContent } from "@/components/paper/sheet";
import { PAGE, READOUT } from "@/components/paper/tokens";

const DESCRIPTION =
  "Browse startups from the Stanford Founders Club community by sector, stage and fundraising, and open one to read its progress updates.";

export const metadata: Metadata = {
  title: "Startups",
  description: DESCRIPTION,
  alternates: { canonical: CATALOGUE_PATH },
  openGraph: {
    title: `Startups | ${SITE_NAME}`,
    description: DESCRIPTION,
    url: CATALOGUE_PATH,
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    images: [SITE_OG_IMAGE],
  },
};

// The catalogue: a drawer of closed folders, one per listed startup. The
// dot-matrix heading is static; its stats line streams in. Everything that depends on the URL streams
// in: the controls read it in the browser (instantly on client navigations),
// the folders are queried on the server. Opening a folder is intercepted into
// the dossier overlay (app/startups/@modal).
export default function StartupsPage({ searchParams }: { searchParams: Promise<CatalogueSearchParams> }) {
  return (
    // Its own content layer, so moving between it and a full-page dossier (same layout) cross-fades.
    <SheetContent>
      <main className={PAGE}>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className={READOUT}>Startups</h1>
            <div className="mt-4 min-h-5">
              <Suspense fallback={<CatalogueStatsFallback />}>
                <CatalogueStats />
              </Suspense>
            </div>
          </div>
          <AddStartup className="self-start sm:self-auto" />
        </div>

        <Suspense
          fallback={
            <>
              <CatalogueControlsFallback />
              <CatalogueGridSkeleton className="mt-3" />
            </>
          }
        >
          <CatalogueControls />
          <div className="mt-3">
            <Suspense fallback={<CatalogueGridFallback />}>
              <CatalogueResults searchParams={searchParams} />
            </Suspense>
          </div>
        </Suspense>
      </main>
    </SheetContent>
  );
}
