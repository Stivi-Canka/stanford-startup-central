import type { Metadata } from "next";
import { Suspense } from "react";
import { MastheadPage } from "@/components/masthead-page";
import { ROLES_PATH, type RoleSearchParams } from "@/components/roles/board-params";
import { RoleBoard, RoleBoardSkeleton } from "@/components/roles/role-board";
import { RoleFilters, RoleFiltersFallback } from "@/components/roles/role-filters";
import { RoleStats, RoleStatsFallback } from "@/components/roles/role-stats";
import { SITE_OG_IMAGE } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";

const DESCRIPTION =
  "Open roles at startups from the Stanford Founders Club community: internships, part-time and full-time roles, founding team seats and cofounders.";

export const metadata: Metadata = {
  title: "Open roles",
  description: DESCRIPTION,
  alternates: { canonical: ROLES_PATH },
  openGraph: {
    title: `Open roles | ${SITE_NAME}`,
    description: DESCRIPTION,
    url: ROLES_PATH,
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    images: [SITE_OG_IMAGE],
  },
};

// The open roles board: every open role of a listed startup, newest first,
// filtered by type, area, location and commitment and searched by title (all in
// the URL). Public: reads the shared cache as anon (lib/roles-data.ts). Each
// card leads to the role on its startup's dossier, where students apply.
export default function RolesPage({ searchParams }: { searchParams: Promise<RoleSearchParams> }) {
  return (
    <MastheadPage
      title="Open roles"
      context={
        <Suspense fallback={<RoleStatsFallback />}>
          <RoleStats />
        </Suspense>
      }
    >
      <Suspense fallback={<RoleFiltersFallback />}>
        <RoleFilters />
      </Suspense>
      <div className="mt-6 sm:mt-8">
        <Suspense fallback={<RoleBoardSkeleton />}>
          <RoleBoard searchParams={searchParams} />
        </Suspense>
      </div>
    </MastheadPage>
  );
}
