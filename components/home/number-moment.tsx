import { ChevronDown } from "lucide-react";
import {
  ESTIMATE_LABEL,
  ESTIMATE_TRILLIONS,
  IMF_GDP_URL,
  STUDY_REVENUE_TRILLIONS,
  STUDY_URL,
  WORLD_GDP_2011_BILLIONS,
  WORLD_GDP_2025_BILLIONS,
} from "@/data/economic-impact";
import { CONTAINER, FOCUS_SCENE, GRID_12, H2, TOUCH, TOUCH_LINK } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";
import { DotReadout } from "./dot-readout";
import styles from "./landing.module.css";

const GROWTH = (WORLD_GDP_2025_BILLIONS / WORLD_GDP_2011_BILLIONS).toFixed(2);

const SOURCE_LINK = cn(
  "rounded-paper underline decoration-paper-board/40 decoration-1 underline-offset-[3px] transition-colors duration-120 ease-out hover:text-white hover:decoration-[#e8c062]",
  TOUCH_LINK,
  FOCUS_SCENE,
);

/**
 * The estimate (DESIGN.md §6.17): a compact SVG dot-matrix readout on tablet
 * and desktop (plain bold Schibsted Grotesk on phones) and, on the right from
 * `lg` (sharing the "20__" plaque's text edge), one line on what it means, a
 * caption, and the method and sources folded into a small disclosure. Ends in
 * the 96px halftone ramp onto white Paper.
 */
export function NumberMoment() {
  return (
    <section aria-labelledby="economy-heading" className={cn("relative", styles.ground)}>
      <div className={cn(CONTAINER, "pb-24 pt-10 sm:pb-28 sm:pt-14 lg:pb-24 lg:pt-20")}>
        {/* items-start: opening the disclosure grows the right column without moving the readout. */}
        <div className={cn(GRID_12, "gap-y-8 lg:items-start")}>
          <div aria-hidden="true" className="col-span-4 sm:col-span-8 lg:col-span-5 lg:pt-1">
            <p className={cn("font-sans text-[44px] font-bold leading-none tracking-[-0.03em] sm:hidden", styles.ink)}>
              {ESTIMATE_LABEL}
            </p>
            <DotReadout className="hidden max-w-[300px] sm:block lg:max-w-[340px]" />
          </div>

          <div className="col-span-4 sm:col-span-6 lg:col-span-4 lg:col-start-9">
            <h2 id="economy-heading" className={cn(H2, "text-balance", styles.ink)}>
              <span className="sr-only">About {ESTIMATE_TRILLIONS} trillion dollars a year. </span>
              On the scale of a top-five economy.
            </h2>
            <p className={cn("mt-3 text-[15px] leading-[22px] text-pretty", styles.copy)}>
              Estimated annual revenue of companies founded by Stanford alumni and faculty.
            </p>

            <details className={cn("group mt-4", styles.method)}>
              <summary
                className={cn(
                  "-mx-1 inline-flex cursor-pointer list-none items-center gap-1.5 rounded-control px-1 py-0.5 text-[13px] leading-5 transition-colors duration-120 ease-out hover:text-white [&::-webkit-details-marker]:hidden",
                  TOUCH,
                  FOCUS_SCENE,
                )}
              >
                Method and sources
                <ChevronDown
                  aria-hidden="true"
                  strokeWidth={1.5}
                  className="size-4 transition-transform duration-200 ease-out group-open:rotate-180 motion-reduce:transition-none"
                />
              </summary>
              <div className={cn("mt-2 text-[13px] leading-5", styles.methodBody)}>
                <ul className="space-y-1 text-pretty">
                  <li>Stanford study, 2012: ${STUDY_REVENUE_TRILLIONS}T a year, from a 2011 survey.</li>
                  <li>
                    Scaled by world GDP growth, 2011 to 2025: ×{GROWTH}, about ${ESTIMATE_TRILLIONS}T.
                  </li>
                  <li>Ranked against 2025 national GDPs. Revenue isn&apos;t GDP: scale only.</li>
                </ul>
                <p className="mt-2 flex flex-wrap gap-x-4">
                  <a href={STUDY_URL} target="_blank" rel="noopener noreferrer" className={SOURCE_LINK}>
                    Eesley and Miller, Stanford
                  </a>
                  <a href={IMF_GDP_URL} target="_blank" rel="noopener noreferrer" className={SOURCE_LINK}>
                    IMF world GDP
                  </a>
                </p>
              </div>
            </details>
          </div>
        </div>
      </div>
      <div aria-hidden="true" data-ramp="" className={styles.ramp} />
    </section>
  );
}
