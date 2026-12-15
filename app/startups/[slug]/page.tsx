import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { dossierMetadata, loadDossier } from "@/app/startups/_lib/dossier";
import { DossierFollow } from "@/components/catalogue/dossier-follow";
import { DossierIntro, DossierNotes, DossierReport } from "@/components/intro/dossier-connect";
import { applyForStartup } from "@/components/roles/dossier-apply";
import { dossierTitleId } from "@/components/catalogue/dossier-ids";
import { DossierSkeleton } from "@/components/catalogue/dossier-skeleton";
import { DossierLoadError } from "@/components/catalogue/dossier-states";
import { FolderGrid } from "@/components/catalogue/folder-grid";
import { FOLDER_GRID } from "@/components/catalogue/grid";
import { MastheadPage } from "@/components/masthead-page";
import { Dossier, type DossierStartup } from "@/components/paper/dossier";
import { StartupFolder } from "@/components/paper/folder";
import { FOCUS_SCENE, H2, LINK, TOUCH_LINK } from "@/components/paper/tokens";
import { CATALOGUE_PATH } from "@/lib/catalogue";
import { JsonLd, startupJsonLd } from "@/lib/json-ld";
import { getRelatedStartups } from "@/lib/public-data";
import { startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

/** The record's column; "More startups" below it uses the full grid. */
const RECORD_COLUMN = "mx-auto w-full max-w-[1116px]";

/** Full-bleed white record on phones aligned to the 20px container edge; lifted paper sheet from 640px. */
const ON_PAPER = "max-sm:-mx-5 max-sm:rounded-none max-sm:border-y max-sm:border-rule max-sm:shadow-none";

const MASTHEAD_BACK_LINK = cn(
  "inline-flex items-center gap-1.5 rounded-paper text-paper-board/90 underline decoration-paper-board/45 underline-offset-[3px] [text-shadow:0_1px_8px_rgb(4_6_11/0.85)] transition-colors duration-120 ease-out hover:text-paper-board hover:decoration-paper-board",
  FOCUS_SCENE,
  TOUCH_LINK,
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return dossierMetadata(slug);
}

// A startup's dossier as its own page (direct visit, shared link, or reload).
// Opened from the catalogue, the same URL renders in app/startups/@modal/(.)[slug].
// Masthead displays "Startups" as <p> with an "All startups" back link in the
// context line so the startup name inside <Dossier> remains the page's sole <h1>.
// Listed dossiers carry Organization and BreadcrumbList JSON-LD; below the
// record, "More startups" (this page only, not the overlay) streams in.
export default function StartupPage({ params }: Props) {
  return (
    <MastheadPage
      className="max-sm:pt-0"
      title="Startups"
      titleAs="p"
      context={
        <Link href={CATALOGUE_PATH} className={MASTHEAD_BACK_LINK}>
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
          All startups
        </Link>
      }
    >
      <Suspense
        fallback={
          <div className={RECORD_COLUMN}>
            <DossierSkeleton className={ON_PAPER} />
          </div>
        }
      >
        {params.then(({ slug }) => (
          <DossierPage slug={slug} />
        ))}
      </Suspense>
    </MastheadPage>
  );
}

async function DossierPage({ slug }: { slug: string }) {
  const result = await loadDossier(slug);
  if (result.kind === "redirect") permanentRedirect(startupHref(result.slug));
  if (result.kind === "missing") notFound();
  // loadDossier only queries slugs and ids it has validated, so the link is safe.
  if (result.kind === "error") {
    return (
      <div className={RECORD_COLUMN}>
        <DossierLoadError retryHref={startupHref(slug)} className={ON_PAPER} />
      </div>
    );
  }

  const { startup, updates } = result;
  return (
    <>
      {startup.listed && <JsonLd data={startupJsonLd(startup)} />}
      <div className={RECORD_COLUMN}>
        <Dossier
          startup={startup}
          updates={updates}
          headingId={dossierTitleId("page", startup.slug)}
          follow={<DossierFollow startup={startup} />}
          intro={<DossierIntro startup={startup} />}
          report={<DossierReport startup={startup} />}
          notes={<DossierNotes startup={startup} />}
          applyFor={applyForStartup(startup)}
          className={ON_PAPER}
        />
      </div>
      <Suspense fallback={null}>
        <MoreStartups startup={startup} />
      </Suspense>
    </>
  );
}

const MORE_TITLE_ID = "more-startups-title";

/** Up to three other listed startups, by shared sector then recent activity. Nothing when there are none. */
async function MoreStartups({ startup }: { startup: Pick<DossierStartup, "slug" | "sectors"> }) {
  const related = await getRelatedStartups(startup.slug, startup.sectors);
  if (related.length === 0) return null;
  return (
    <section aria-labelledby={MORE_TITLE_ID} className="mt-12 sm:mt-20 sm:border-t sm:border-rule sm:pt-12">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 id={MORE_TITLE_ID} className={H2}>
          More startups
        </h2>
        <Link href={CATALOGUE_PATH} className={cn(LINK, TOUCH_LINK, "text-[15px] leading-6")}>
          All startups
        </Link>
      </div>
      <FolderGrid href={startupHref(startup.slug)} className="mt-6 sm:mt-8">
        <ul className={FOLDER_GRID}>
          {related.map((s, index) => (
            <li key={s.id}>
              <StartupFolder startup={s} index={index} nameAs="h3" />
            </li>
          ))}
        </ul>
      </FolderGrid>
    </section>
  );
}
