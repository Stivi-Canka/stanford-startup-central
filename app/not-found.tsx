import type { Metadata } from "next";
import Link from "next/link";
import { MastheadPage } from "@/components/masthead-page";
import { buttonClass } from "@/components/paper/button";
import { Notice } from "@/components/paper/notice";

// The site's 404, for unmatched URLs and notFound() anywhere without a closer
// not-found file. Next.js adds <meta name="robots" content="noindex">.

export const metadata: Metadata = {
  title: "Page not found",
  description: "There's no page at this address on Stanford Startup Central.",
};

export default function NotFound() {
  return (
    <MastheadPage title="Page not found" context="Error 404">
      <Notice
        as="div"
        headingLevel="h2"
        title="There's no page at this address"
        actions={
          <>
            <Link href="/startups" className={buttonClass()}>
              Browse startups
            </Link>
            <Link href="/" className={buttonClass({ variant: "secondary" })}>
              Go home
            </Link>
          </>
        }
      >
        The link may be mistyped, or the page may have moved.
      </Notice>
    </MastheadPage>
  );
}
