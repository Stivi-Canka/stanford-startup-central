import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { MastheadPage } from "@/components/masthead-page";
import { buttonClass } from "@/components/paper/button";
import { Notice } from "@/components/paper/notice";
import { FOCUS_SCENE, TOUCH_LINK } from "@/components/paper/tokens";
import { CATALOGUE_PATH } from "@/lib/catalogue";
import { cn } from "@/lib/utils";

// /startups/<slug> with no listed startup (or one only its owner may see).
// Uses MastheadPage with titleAs="p" so the Notice heading owns the page <h1>.
// Metadata title ("Startup not found") and noindex come from generateMetadata.
export default function StartupNotFound() {
  return (
    <MastheadPage
      title="Startups"
      titleAs="p"
      context={
        <Link
          href={CATALOGUE_PATH}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-paper text-paper-board/90 underline decoration-paper-board/45 underline-offset-[3px] [text-shadow:0_1px_8px_rgb(4_6_11/0.85)] transition-colors duration-120 ease-out hover:text-paper-board hover:decoration-paper-board",
            FOCUS_SCENE,
            TOUCH_LINK,
          )}
        >
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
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
