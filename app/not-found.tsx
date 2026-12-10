import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { buttonClass } from "@/components/paper/button";
import { Notice } from "@/components/paper/notice";

// The site's 404, for unmatched URLs and notFound() anywhere without a closer
// not-found file: a short message on the sheet, like every page but the
// homepage. Next.js adds <meta name="robots" content="noindex">.

export const metadata: Metadata = {
  title: "Page not found",
  description: "There's no page at this address on Stanford Startup Central.",
};

export default function NotFound() {
  return (
    <PageShell>
      <Notice
        title="Page not found"
        actions={
          <>
            <Link href="/startups" className={buttonClass()}>
              Browse startups
            </Link>
            <Link href="/" transitionTypes={["to-home"]} className={buttonClass({ variant: "secondary" })}>
              Go home
            </Link>
          </>
        }
      >
        The link may be mistyped, or the page may have moved.
      </Notice>
    </PageShell>
  );
}
