import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { dossierMetadata, loadDossier } from "@/app/startups/_lib/dossier";
import { DossierActions } from "@/components/catalogue/dossier-actions";
import { dossierTitleId } from "@/components/catalogue/dossier-ids";
import { DossierSkeleton } from "@/components/catalogue/dossier-skeleton";
import { DossierLoadError } from "@/components/catalogue/dossier-states";
import { MastheadPage } from "@/components/masthead-page";
import { Dossier } from "@/components/paper/dossier";
import { FOCUS_SCENE, TOUCH_LINK } from "@/components/paper/tokens";
import { CATALOGUE_PATH } from "@/lib/catalogue";
import { startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

/** Full-bleed white record on phones aligned to the 20px container edge; lifted paper sheet from 640px. */
const ON_PAPER = "max-sm:-mx-5 max-sm:rounded-none max-sm:border-y max-sm:border-rule max-sm:px-5 max-sm:shadow-none";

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
      <div className="mx-auto w-full max-w-[880px]">
        <Suspense fallback={<DossierSkeleton className={ON_PAPER} />}>
          {params.then(({ slug }) => (
            <DossierPage slug={slug} />
          ))}
        </Suspense>
      </div>
    </MastheadPage>
  );
}

async function DossierPage({ slug }: { slug: string }) {
  const result = await loadDossier(slug);
  if (result.kind === "redirect") permanentRedirect(startupHref(result.slug));
  if (result.kind === "missing") notFound();
  // loadDossier only queries slugs and ids it has validated, so the link is safe.
  if (result.kind === "error") return <DossierLoadError retryHref={startupHref(slug)} className={ON_PAPER} />;

  const { startup, updates } = result;
  return (
    <Dossier
      startup={startup}
      updates={updates}
      headingId={dossierTitleId("page", startup.slug)}
      actions={<DossierActions startup={startup} />}
      className={ON_PAPER}
    />
  );
}
