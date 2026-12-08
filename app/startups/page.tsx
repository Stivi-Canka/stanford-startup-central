import type { Metadata } from "next";
import { Suspense } from "react";
import { AddStartup } from "@/components/catalogue/add-startup";
import { CatalogueControls, CatalogueControlsFallback } from "@/components/catalogue/controls";
import { CatalogueGridFallback } from "@/components/catalogue/grid-fallback";
import { CatalogueGridSkeleton } from "@/components/catalogue/grid-skeleton";
import { CatalogueResults } from "@/components/catalogue/results";
import { CATALOGUE_PATH, type CatalogueSearchParams } from "@/lib/catalogue";
import { SITE_OG_IMAGE } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";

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

// The catalogue (DESIGN.md §1.5): a drawer of closed folders, one per listed
// startup. The heading is static. Everything that depends on the URL streams
// in: the controls read it in the browser (instantly on client navigations),
// the folders are queried on the server. Opening a folder is intercepted into
// the dossier overlay (app/startups/@modal).
export default function StartupsPage({ searchParams }: { searchParams: Promise<CatalogueSearchParams> }) {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 pb-24 pt-8 sm:px-8 sm:pt-12 lg:px-14">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">Startups</h1>
          <p className="mt-3 max-w-xl leading-relaxed text-zinc-300">
            What Stanford founders are building. Open a folder for a startup&apos;s record and its progress updates.
          </p>
        </div>
        <AddStartup className="self-start sm:self-auto" />
      </div>

      <Suspense
        fallback={
          <>
            <CatalogueControlsFallback />
            <CatalogueGridSkeleton className="mt-6" />
          </>
        }
      >
        <CatalogueControls />
        <div className="mt-6">
          <Suspense fallback={<CatalogueGridFallback />}>
            <CatalogueResults searchParams={searchParams} />
          </Suspense>
        </div>
      </Suspense>
    </main>
  );
}
