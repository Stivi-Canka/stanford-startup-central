import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { Notice } from "@/components/paper/notice";
import { CATALOGUE_PATH } from "@/lib/catalogue";

// /startups/<slug> with no listed startup (or one only its owner may see),
// inside the catalogue's layout: a short message on the sheet. The title comes
// from the page's generateMetadata ("Startup not found"); Next.js adds noindex.
export default function StartupNotFound() {
  return (
    <Notice
      title="Startup not found"
      actions={
        <>
          <Link href={CATALOGUE_PATH} className={buttonClass()}>
            Browse startups
          </Link>
          <Link href="/" transitionTypes={["to-home"]} className={buttonClass({ variant: "secondary" })}>
            Go home
          </Link>
        </>
      }
    >
      It may be unlisted, removed or mistyped.
    </Notice>
  );
}
