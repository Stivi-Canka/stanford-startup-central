import type { Metadata } from "next";
import Link from "next/link";
import { PageShell, SCENE_CARD } from "@/components/page-shell";
import { buttonClass } from "@/components/paper/button";
import { DotPatch } from "@/components/paper/empty";
import { cn } from "@/lib/utils";

// The site's 404, for unmatched URLs and notFound() anywhere without a closer
// not-found file. It's on the Scene like the auth pages (DESIGN.md §1): a
// paper card on the sky. Next.js adds <meta name="robots" content="noindex">.

export const metadata: Metadata = {
  title: "Page not found",
  description: "There's no page at this address on Stanford Startup Central.",
};

export default function NotFound() {
  return (
    <PageShell edition="scene">
      <main className="flex flex-1 items-start justify-center px-5 pb-24 pt-6 sm:items-center sm:px-8 sm:py-16">
        <div className={cn(SCENE_CARD, "max-w-[480px]")}>
          <DotPatch />
          <h1 className="mt-6 text-2xl font-bold leading-[30px] tracking-[-0.02em] text-ink">Page not found</h1>
          <p className="mt-3 text-[15px] leading-[22px] text-ink-2">
            The link may be mistyped, or the page may have moved.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/startups" className={buttonClass()}>
              Browse startups
            </Link>
            <Link href="/" className={buttonClass({ variant: "secondary" })}>
              Go home
            </Link>
          </div>
        </div>
      </main>
    </PageShell>
  );
}
