"use client";

import { useSearchParams } from "next/navigation";
import { CatalogueGridSkeleton } from "@/components/catalogue/grid-skeleton";
import { CATALOGUE_PAGE_SIZE, parseCatalogueSearch } from "@/lib/catalogue";

/**
 * The grid's loading state on a client navigation, sized from the URL: after
 * "Show more" it keeps a placeholder for every folder already shown plus a
 * row of new ones, so the page doesn't collapse and jump while the longer list
 * loads. Reads search params, so its own boundary needs a parent <Suspense>.
 */
export function CatalogueGridFallback() {
  const { page } = parseCatalogueSearch(useSearchParams());
  const count = page > 1 ? (page - 1) * CATALOGUE_PAGE_SIZE + 6 : 6;
  return <CatalogueGridSkeleton count={count} />;
}
