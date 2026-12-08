import Link from "next/link";
import { DotPatch } from "@/components/catalogue/dot-patch";
import { CAT_BUTTON_SECONDARY, DOSSIER_PAPER } from "@/components/catalogue/styles";
import { CATALOGUE_PATH } from "@/lib/catalogue";
import { cn } from "@/lib/utils";

// A dossier that couldn't be shown, on the same dark paper: it isn't there
// (or isn't listed), or loading it failed. Used by the page and the overlay.

const SHEET = cn(
  DOSSIER_PAPER,
  "rounded-md px-6 py-12 text-center shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] ring-1 ring-white/[0.06] sm:px-10 sm:py-16",
);

/** No listed startup at this address. `as` sets the heading level (h1 on a page, h2 in a dialog). */
export function DossierMissing({ as: Heading = "h1", id, className }: { as?: "h1" | "h2"; id?: string; className?: string }) {
  return (
    <div className={cn(SHEET, className)}>
      <DotPatch className="mx-auto" />
      <Heading id={id} className="mt-6 text-2xl font-semibold leading-[1.1] tracking-tight text-white">
        Startup not found
      </Heading>
      <p className="mx-auto mt-3 max-w-sm text-zinc-300">
        There&apos;s no listed startup at this address. It may have been unlisted or removed, or the link may be mistyped.
      </p>
      <Link href={CATALOGUE_PATH} className={cn(CAT_BUTTON_SECONDARY, "mt-8")}>
        Browse startups
      </Link>
    </div>
  );
}

/** Loading the dossier failed. A plain link reloads the page, which retries. */
export function DossierLoadError({ as: Heading = "h1", id, retryHref, className }: { as?: "h1" | "h2"; id?: string; retryHref?: string; className?: string }) {
  return (
    <div role="alert" className={cn(SHEET, className)}>
      <DotPatch className="mx-auto opacity-60" />
      <Heading id={id} className="mt-6 text-2xl font-semibold leading-[1.1] tracking-tight text-white">
        Couldn&apos;t load this startup
      </Heading>
      <p className="mx-auto mt-3 max-w-sm text-zinc-300">Its record didn&apos;t load. Try again in a moment.</p>
      {retryHref && (
        <a href={retryHref} className={cn(CAT_BUTTON_SECONDARY, "mt-8")}>
          Try again
        </a>
      )}
    </div>
  );
}
