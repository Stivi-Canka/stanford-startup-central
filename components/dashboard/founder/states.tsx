import { DotPatch } from "@/components/paper/empty";
import { buttonClass } from "@/components/paper/button";
import { H1 } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

/** A query failed: say so, and offer to load the page again. */
export function LoadError({ what, retryHref }: { what: string; retryHref: string }) {
  return (
    <div className="flex flex-col items-start">
      <h1 className={H1}>Your startup</h1>
      <DotPatch className="mb-5 mt-10" />
      <p role="alert" className="text-base leading-6 text-ink">
        Couldn&apos;t load {what}. Check your connection, then try again.
      </p>
      {/* A full page load, so the data is fetched afresh. */}
      <a href={retryHref} className={cn(buttonClass({ variant: "secondary" }), "mt-4")}>
        Try again
      </a>
    </div>
  );
}
