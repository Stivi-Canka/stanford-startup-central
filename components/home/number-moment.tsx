import { CONTAINER } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";
import { DotReadout } from "./dot-readout";
import styles from "./landing.module.css";

/**
 * "$5T+" (DESIGN.md §6.17): the monumental dot-matrix readout and one crisp,
 * transparent supporting line grounded in Stanford's 2012 alumni revenue study
 * (Eesley & Miller, $2.7T), flowing directly into the 96px halftone ramp onto
 * white Paper below.
 */
export function NumberMoment() {
  return (
    <section aria-labelledby="economy-heading" className={cn("relative", styles.ground)}>
      <div className={cn(CONTAINER, "pb-16 sm:pb-20 lg:pb-24")}>
        <h2 id="economy-heading" className="max-w-[940px]">
          <span className="sr-only">$5 trillion+</span>
          <DotReadout />
        </h2>
        <p className={cn("mt-8 max-w-[48ch] text-lg leading-7 text-pretty sm:mt-10 sm:text-xl sm:leading-8 lg:text-2xl lg:leading-9", styles.ink)}>
          Estimated annual revenue of companies founded by Stanford alumni today—more than $5 trillion a year, up from
          $2.7 trillion in Stanford&rsquo;s 2012 study.
        </p>
      </div>
      <div aria-hidden="true" data-ramp="" className={styles.ramp} />
    </section>
  );
}
