import { CONTAINER, FOCUS_SCENE, TABULAR } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";
import { DotReadout } from "./dot-readout";
import styles from "./landing.module.css";

const STUDY_URL =
  "https://engineering.stanford.edu/news/study-reports-stanford-alumni-create-nearly-3-trillion-economic-impact";

/**
 * "$2.7T" (DESIGN.md §6.17): compact dot-matrix readout on tablet/desktop
 * (plain bold Schibsted Grotesk on phones) with a sourced caption linking the
 * 2012 Stanford study, flowing into the 96px halftone ramp onto white Paper.
 */
export function NumberMoment() {
  return (
    <section aria-labelledby="economy-heading" className={cn("relative", styles.ground)}>
      <div className={cn(CONTAINER, "pb-16 sm:pb-20 lg:pb-24")}>
        <h2 id="economy-heading">
          <span
            className={cn(
              "block font-sans text-[48px] font-bold leading-none tracking-[-0.03em] sm:sr-only",
              TABULAR,
              styles.ink,
            )}
          >
            $2.7T
          </span>
          <DotReadout className="hidden max-w-[400px] sm:block lg:max-w-[460px]" />
        </h2>
        <p className={cn("mt-5 max-w-[54ch] text-base leading-[26px] text-pretty sm:mt-6 sm:text-lg sm:leading-7", styles.copy)}>
          Estimated annual revenue of companies founded by Stanford alumni and faculty (
          <a
            href={STUDY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "rounded-paper text-paper-board underline decoration-paper-board/45 decoration-1 underline-offset-[3px] transition-colors duration-120 ease-out hover:text-white hover:decoration-[#e8c062]",
              FOCUS_SCENE,
            )}
          >
            Stanford study, 2012
          </a>
          )
        </p>
      </div>
      <div aria-hidden="true" data-ramp="" className={styles.ramp} />
    </section>
  );
}
