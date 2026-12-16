import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { MastheadPage } from "@/components/masthead-page";
import { buttonClass } from "@/components/paper/button";
import { Notice } from "@/components/paper/notice";
import { MASTHEAD_BACK_LINK } from "@/components/paper/tokens";
import { CATALOGUE_PATH } from "@/lib/catalogue";

// /startups/<slug> with no listed startup (or one only its owner may see).
// Uses MastheadPage with titleAs="p" so the Notice heading owns the page <h1>.
// Metadata title ("Startup not found") and noindex come from generateMetadata.
export default function StartupNotFound() {
  return (
    <MastheadPage
      title="Startups"
      titleAs="p"
      context={
        <Link href={CATALOGUE_PATH} className={MASTHEAD_BACK_LINK}>
          <ArrowLeft aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
          All startups
        </Link>
      }
    >
      <Notice
        as="div"
        headingLevel="h1"
        title="Startup not found"
        actions={
          <>
            <Link href={CATALOGUE_PATH} className={buttonClass()}>
              Browse startups
            </Link>
            <Link href="/" className={buttonClass({ variant: "secondary" })}>
              Go home
            </Link>
          </>
        }
      >
        It may be unlisted, removed, or mistyped.
      </Notice>
    </MastheadPage>
  );
}
