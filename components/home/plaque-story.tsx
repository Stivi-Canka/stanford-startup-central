import Link from "next/link";
import type { CSSProperties } from "react";
import { buttonClass } from "@/components/paper/button";
import { CONTAINER, DOTO, FOCUS_SCENE, GRID_12 } from "@/components/paper/tokens";
import { STANFORD_COMPANIES, companyEras } from "@/data/stanford-companies";
import { cn } from "@/lib/utils";
import { BlinkCursor } from "./blink-cursor";
import styles from "./landing.module.css";
import { ABOUT_HEADING_ID, ABOUT_SECTION_ID } from "./scroll-to-about";

const COMPANIES = STANFORD_COMPANIES;
const ERAS = companyEras(COMPANIES);
const BLANK_INDEX = COMPANIES.length;
/** The decade with the most companies: the peak of the sequence. */
const PEAK = ERAS.reduce((a, b) => (b.count > a.count ? b : a)).label;

/**
 * Per-plaque CSS variables for the scroll-linked reveal (landing.module.css):
 * the plaque's own view timeline name, and its column in the 2- and 3-column
 * grids, which staggers plaques in the same row so they set one at a time.
 */
function slotVars(index: number): CSSProperties {
  return { "--tl": `--plaque-${index}`, "--c2": index % 2, "--c3": index % 3 } as CSSProperties;
}

/** Stanford Facts on the class plaques, first laid by the Class of 1896. */
const CLASS_PLAQUES_URL = "https://facts.stanford.edu/heart/";

function SourceLink({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("break-all rounded-paper underline underline-offset-4", styles.sourceLink, FOCUS_SCENE)}
    >
      {href.replace(/^https?:\/\//, "").replace(/\/$/, "")}
    </a>
  );
}

const pins = (
  <>
    <span aria-hidden="true" className={cn(styles.pin, "left-3 top-3")} />
    <span aria-hidden="true" className={cn(styles.pin, "right-3 top-3")} />
    <span aria-hidden="true" className={cn(styles.pin, "bottom-3 left-3")} />
    <span aria-hidden="true" className={cn(styles.pin, "bottom-3 right-3")} />
  </>
);

/**
 * The plaque story (DESIGN.md §6.17): twenty companies started by Stanford
 * people, set into the paving one at a time as the visitor scrolls, oldest
 * first, ending on a blank "20__" plaque and the way into the catalogue.
 *
 * Pure CSS: each plaque is a view timeline that drives its own reveal and its
 * dot on the sticky era ruler (scroll-driven animations, transform and opacity
 * only). Without support, with reduced motion or without JavaScript, every
 * plaque is simply in place.
 */
export function PlaqueStory() {
  return (
    <section
      id={ABOUT_SECTION_ID}
      aria-labelledby={ABOUT_HEADING_ID}
      className={cn("relative", styles.ground, styles.story)}
    >
      <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", styles.paving)} />

      <div className={cn(CONTAINER, "relative pt-16 sm:pt-20 lg:pt-28")}>
        <div className={GRID_12}>
          <div className="col-span-4 sm:col-span-7 lg:col-span-7">
            <p className={cn("font-mono text-xs leading-4", styles.subtle)}>Set into the paving</p>
            <h2
              id={ABOUT_HEADING_ID}
              tabIndex={-1}
              className={cn(
                "mt-3 text-[30px] font-bold leading-[34px] tracking-[-0.02em] outline-none sm:text-[40px] sm:leading-[44px] lg:text-[48px] lg:leading-[52px]",
                styles.ink,
              )}
            >
              Twenty companies with Stanford founders.
            </h2>
            <p className={cn("mt-5 max-w-[56ch] text-base leading-[26px] sm:text-lg sm:leading-7", styles.copy)}>
              Since 1896, each graduating class has set a plaque into the arcade paving in front of Memorial
              Church. These are a different kind: companies started by Stanford students, alumni and faculty, in
              the order they were founded.
            </p>
          </div>
        </div>
      </div>

      {/* The ruler sticks while the plaques scroll beneath it. */}
      <div className={cn("relative mt-14 sm:mt-16 lg:mt-20", styles.track)}>
        <div className={styles.ruler}>
          <div className={cn(CONTAINER, "flex items-end justify-between gap-6")}>
            <ol aria-label="Companies per decade" className={styles.decades}>
              {ERAS.map((era) => (
                <li key={era.label} className={styles.decade} data-peak={era.label === PEAK ? "" : undefined}>
                  <span aria-hidden="true" className={styles.stack}>
                    {Array.from({ length: era.count }, (_, k) => (
                      <span
                        key={k}
                        className={cn(styles.rulerDot, era.label === "20__" && styles.rulerDotOpen)}
                        style={slotVars(era.first + k)}
                      />
                    ))}
                  </span>
                  <span className={styles.decadeLabel} style={slotVars(era.first)}>
                    {era.label}
                    <span className="sr-only">
                      {era.label === "20__" ? ": the next one" : `: ${era.count} ${era.count === 1 ? "company" : "companies"}`}
                    </span>
                  </span>
                </li>
              ))}
            </ol>

            {/* The current decade, large, changing as plaques set (decorative; the ruler is the record). */}
            <div aria-hidden="true" className={styles.eraNow}>
              {ERAS.map((era, i) => {
                const next = ERAS[i + 1];
                return (
                  <span key={era.label} className={styles.eraOn} style={slotVars(era.first)}>
                    <span
                      className={cn(DOTO, styles.eraOff, era.label === PEAK && styles.eraPeak)}
                      style={next ? slotVars(next.first) : { animation: "none" }}
                    >
                      {era.label}
                    </span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div className={cn(CONTAINER, "pt-6 sm:pt-8")}>
          <ol
            aria-label="Companies started by Stanford people, oldest first"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 lg:gap-8"
          >
            {COMPANIES.map((company, index) => {
              const peak = `${Math.floor(company.year / 10) * 10}s` === PEAK;
              return (
                <li key={company.name} className={styles.slot} style={slotVars(index)} data-peak={peak ? "" : undefined}>
                  <span aria-hidden="true" className={styles.lift} />
                  {peak && <span aria-hidden="true" className={styles.glow} />}
                  <div className={styles.plaque}>
                    <span aria-hidden="true" className={styles.rim} />
                    {pins}
                    <p className={cn(DOTO, "tabular-nums", styles.year)}>{company.year}</p>
                    <p className={cn("mt-4 text-lg font-semibold leading-6 sm:text-xl sm:leading-7", styles.ink)}>
                      {company.name}
                      {company.foundedAs && (
                        <span className={cn("ml-2 font-mono text-xs font-normal leading-4", styles.subtle)}>
                          as {company.foundedAs}
                        </span>
                      )}
                    </p>
                    <p className={cn("mt-2 text-sm leading-5", styles.copy)}>{company.stanfordTie}</p>
                  </div>
                </li>
              );
            })}

            <li className={styles.slot} style={slotVars(BLANK_INDEX)}>
              <span aria-hidden="true" className={styles.lift} />
              <div className={cn(styles.plaque, styles.plaqueOpen)}>
                <span aria-hidden="true" className={styles.rim} />
                {pins}
                <p className={cn(DOTO, "flex items-end tabular-nums", styles.year)}>
                  <span className="sr-only">20__, the next one: not yet set.</span>
                  <span aria-hidden="true" className={styles.ink}>
                    20
                  </span>
                  <span aria-hidden="true" className={styles.blankDigits}>
                    __
                  </span>
                  <BlinkCursor />
                </p>
                <span aria-hidden="true" className={styles.blankRule} />
                <span aria-hidden="true" className={cn(styles.blankRule, styles.blankRuleShort)} />
              </div>
            </li>
          </ol>
        </div>
      </div>

      <div className={cn(CONTAINER, "relative pb-24 pt-16 sm:pb-32 sm:pt-20 lg:pb-40 lg:pt-24")}>
        <div className={GRID_12}>
          <div className="col-span-4 sm:col-span-8 lg:col-span-8">
            <p
              className={cn(
                "text-[28px] font-bold leading-8 tracking-[-0.02em] sm:text-[36px] sm:leading-10 lg:text-[44px] lg:leading-[48px]",
                styles.ink,
              )}
            >
              The next one might already be in the catalogue.
            </p>
            <Link href="/startups" className={buttonClass({ scene: true, className: "mt-8" })}>
              Browse startups
            </Link>
          </div>
        </div>

        <details className={cn("mt-16 max-w-[72ch] sm:mt-20", styles.sources)}>
          <summary
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center rounded-paper font-mono text-xs leading-4",
              styles.subtle,
              FOCUS_SCENE,
            )}
          >
            Sources
          </summary>
          <ol className={cn("mt-3 space-y-2 font-mono text-xs leading-5", styles.subtle)}>
            <li>
              Class plaques: <SourceLink href={CLASS_PLAQUES_URL} />
            </li>
            {COMPANIES.map((company) => (
              <li key={company.name}>
                {company.name} ({company.year}): <SourceLink href={company.sourceUrl} />
                {company.yearSourceUrl && (
                  <>
                    {" "}
                    and <SourceLink href={company.yearSourceUrl} />
                  </>
                )}
              </li>
            ))}
          </ol>
        </details>
      </div>
    </section>
  );
}
