import type { Metadata } from "next";
import { Suspense } from "react";
import { AddStartup } from "@/components/catalogue/add-startup";
import { CatalogueControls, CatalogueControlsFallback } from "@/components/catalogue/controls";
import { CatalogueGridFallback } from "@/components/catalogue/grid-fallback";
import { CatalogueGridSkeleton } from "@/components/catalogue/grid-skeleton";
import { CataloguePendingProvider, CatalogueResultsFrame } from "@/components/catalogue/pending";
import { CatalogueResults } from "@/components/catalogue/results";
import { CatalogueStats, CatalogueStatsFallback } from "@/components/catalogue/stats";
import { MastheadPage } from "@/components/masthead-page";
import { CATALOGUE_PATH, type CatalogueSearchParams } from "@/lib/catalogue";
import { SITE_OG_IMAGE } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";

const DESCRIPTION = "Startups from the Stanford Founders Club community, by sector, stage and fundraising.";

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

// The catalogue: a drawer of closed folders, one per listed startup, laid out
// on the 1200px paper grid below the calm Masthead. The Schibsted title is static;
// the Schibsted stats context line streams in. Controls read the URL in the
// browser while folders query the server inside <Suspense>; while a change
// loads, the results fade (CataloguePendingProvider). Opening a folder is
// intercepted into the dossier overlay (app/startups/@modal).
export default function StartupsPage({ searchParams }: { searchParams: Promise<CatalogueSearchParams> }) {
  const addStartup = <AddStartup />;

  return (
    <MastheadPage
      title="Startups"
      context={
        <Suspense fallback={<CatalogueStatsFallback />}>
          <CatalogueStats />
        </Suspense>
      }
    >
      <Suspense
        fallback={
          <>
            <CatalogueControlsFallback action={addStartup} />
            <CatalogueGridSkeleton className="mt-4 sm:mt-5" />
          </>
        }
      >
        <CataloguePendingProvider>
          <CatalogueControls action={addStartup} />
          <CatalogueResultsFrame className="mt-4 sm:mt-5">
            <Suspense fallback={<CatalogueGridFallback />}>
              <CatalogueResults searchParams={searchParams} page={{ name: `Startups | ${SITE_NAME}`, description: DESCRIPTION }} />
            </Suspense>
          </CatalogueResultsFrame>
        </CataloguePendingProvider>
      </Suspense>
    </MastheadPage>
  );
}
