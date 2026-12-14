import { CONTAINER, FOCUS_SCENE } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";
import { DotReadout } from "./dot-readout";
import styles from "./landing.module.css";

/**
 * Eesley & Miller (2012), "Impact: Stanford University's Economic Impact via
 * Innovation and Entrepreneurship", the report itself on Stanford Engineering.
 * It counts only firms founded or co-founded by Stanford alumni.
 */
export const ECONOMIC_IMPACT_URL = "https://engineering.stanford.edu/sites/default/files/media/file/eesley-alum-survey_0.pdf";

/**
 * "$2.7T" on its own screen (DESIGN.md §6.17): the dot-matrix readout, one
 * supporting line and its citation, then the halftone ramp that prints the
 * dark ground onto the paper below.
 */
export function NumberMoment() {
  return (
    <section aria-labelledby="economy-heading" className={cn("relative", styles.ground)}>
      <div className={cn(CONTAINER, "flex min-h-svh flex-col justify-center py-24 sm:py-28 lg:py-32")}>
        <h2 id="economy-heading" className="max-w-[1040px]">
          <span className="sr-only">$2.7 trillion</span>
          <DotReadout />
        </h2>
        <p className={cn("mt-10 max-w-[46ch] text-lg leading-7 sm:mt-12 sm:text-xl sm:leading-8 lg:text-2xl lg:leading-9", styles.ink)}>
          Companies founded by Stanford alumni generate an estimated $2.7 trillion in annual revenue, roughly the
          world&rsquo;s 10th-largest economy.
        </p>
        <p className="mt-4">
          <a
            href={ECONOMIC_IMPACT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "inline-flex min-h-11 items-center rounded-paper font-mono text-xs leading-4 underline underline-offset-4 transition-colors duration-120 ease-out",
              styles.citation,
              FOCUS_SCENE,
            )}
          >
            Eesley &amp; Miller, Stanford (2012)
          </a>
        </p>
      </div>
      <div aria-hidden="true" className={styles.ramp} />
    </section>
  );
}
