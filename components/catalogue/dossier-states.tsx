import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { DotPatch } from "@/components/paper/empty";
import { DOSSIER_SHEET } from "@/components/paper/dossier";
import { H1 } from "@/components/paper/tokens";
import { CATALOGUE_PATH } from "@/lib/catalogue";
import { cn } from "@/lib/utils";

// A dossier that couldn't be shown, on the same white sheet: it isn't there
// (or isn't listed), or loading it failed. Used by the page and the overlay.

/** No listed startup at this address. `as` sets the heading level (h1 on a page, h2 in a dialog). */
export function DossierMissing({ as: Heading = "h1", id, className }: { as?: "h1" | "h2"; id?: string; className?: string }) {
  return (
    <div className={cn(DOSSIER_SHEET, className)}>
      <DotPatch />
      <Heading id={id} className={cn(H1, "mt-6")}>
        Startup not found
      </Heading>
      <p className="mt-2 text-base leading-[26px] text-ink-2">It may be unlisted, removed or mistyped.</p>
      <Link href={CATALOGUE_PATH} className={buttonClass({ variant: "secondary", className: "mt-6" })}>
        Browse startups
      </Link>
    </div>
  );
}

/** Loading the dossier failed. A plain link reloads the page, which retries. */
export function DossierLoadError({
  as: Heading = "h1",
  id,
  retryHref,
  className,
}: {
  as?: "h1" | "h2";
  id?: string;
  retryHref?: string;
  className?: string;
}) {
  return (
    <div role="alert" className={cn(DOSSIER_SHEET, className)}>
      <DotPatch className="text-danger/70" />
      <Heading id={id} className={cn(H1, "mt-6")}>
        Couldn&apos;t load this startup
      </Heading>
      <p className="mt-2 text-base leading-[26px] text-ink-2">Try again in a moment.</p>
      {retryHref && (
        <a href={retryHref} className={buttonClass({ variant: "secondary", className: "mt-6" })}>
          Try again
        </a>
      )}
    </div>
  );
}
