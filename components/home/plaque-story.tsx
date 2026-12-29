import Link from "next/link";
import type { CSSProperties } from "react";
import { buttonClass } from "@/components/paper/button";
import { CONTAINER, DISPLAY, H2, TABULAR } from "@/components/paper/tokens";
import { STANFORD_COMPANIES, type StanfordCompany } from "@/data/stanford-companies";
import { cn } from "@/lib/utils";
import { GRADIENT_STOP_CONTRAST, plaqueColor } from "./brand-color";
import styles from "./landing.module.css";
import { ABOUT_HEADING_ID, ABOUT_SECTION_ID } from "./scroll-to-about";

const COMPANIES = STANFORD_COMPANIES;

const pins = (
  <>
    <span aria-hidden="true" className={cn(styles.pin, "left-2.5 top-2.5")} />
    <span aria-hidden="true" className={cn(styles.pin, "right-2.5 top-2.5")} />
    <span aria-hidden="true" className={cn(styles.pin, "bottom-2.5 left-2.5")} />
    <span aria-hidden="true" className={cn(styles.pin, "bottom-2.5 right-2.5")} />
  </>
);

/** The name in its brand colour: one colour, Google's letter colours, or Instagram's gradient. */
function BrandName({ company }: { company: StanfordCompany }) {
  const vars: Record<string, string> = { "--brand": plaqueColor(company.brand) };
  let lit: React.ReactNode = company.name;
  let variantClass: string | undefined;
  if (company.letters) {
    variantClass = styles.nameLetters;
    const letters = company.letters;
    // One label for assistive tech, so the per-letter colours aren't read letter by letter.
    lit = (
      <>
        <span className="sr-only">{company.name}</span>
        <span aria-hidden="true">
          {[...company.name].map((ch, i) => (
            <span key={i} style={{ color: plaqueColor(letters[i % letters.length]) }}>
              {ch}
            </span>
          ))}
        </span>
      </>
    );
  } else if (company.gradient) {
    variantClass = styles.nameGradient;
    // Interpolated in OKLCH, so the tones between the stops keep the stops' contrast.
    vars["--brand-gradient"] = `linear-gradient(in oklch 90deg, ${company.gradient
      .map((stop) => plaqueColor(stop, GRADIENT_STOP_CONTRAST))
      .join(", ")})`;
  }
  return (
    <h3 translate="no" style={vars as CSSProperties} className={cn(styles.name, variantClass)}>
      <span className={styles.nameLit}>{lit}</span>
      {/* Unlit etched copy for opacity crossfade on reveal. Hidden from assistive tech. */}
      <span aria-hidden="true" className={styles.nameDim}>
        {company.name}
      </span>
      {/* Warm ember glow copy, GPU-composited via opacity only during reveal. Hidden from assistive tech. */}
      <span aria-hidden="true" className={styles.nameGlow}>
        {company.name}
      </span>
    </h3>
  );
}

/**
 * The plaque story (DESIGN.md §6.17): editorial opening and the wall of twenty
 * plaques, oldest first, closing on a full-width blank "20__" plaque that leads
 * into the catalogue.
 */
export function PlaqueStory() {
  return (
    <section
      id={ABOUT_SECTION_ID}
      aria-labelledby={ABOUT_HEADING_ID}
      className={cn("relative pb-20 pt-12 sm:pt-16 lg:pb-24 lg:pt-20", styles.ground, styles.story)}
    >
      <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", styles.paving)} />

      <div className={cn(CONTAINER, "relative")}>
        <div className="max-w-[1040px]">
          <h2 id={ABOUT_HEADING_ID} tabIndex={-1} className={cn(DISPLAY, "outline-none", styles.ink)}>
            Started at Stanford
          </h2>
          <p className={cn("mt-4 max-w-[54ch] text-base leading-[26px] text-pretty sm:mt-5 sm:text-lg sm:leading-7", styles.copy)}>
            Twenty companies founded by Stanford students, alumni and faculty.
          </p>
        </div>

        <ol
          role="list"
          aria-label="Companies started by Stanford people, oldest first"
          className="mt-10 grid grid-cols-1 gap-4 sm:mt-14 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4"
        >
          {COMPANIES.map((company) => (
            <li key={company.name} data-reveal="" className={styles.slot}>
              <article data-plaque="" className={styles.plaque}>
                {pins}
                <div className="flex items-baseline gap-2.5">
                  <p className={cn(styles.year, TABULAR)}>{company.year}</p>
                  {company.foundedAs && <p className={styles.foundedAs}>as {company.foundedAs}</p>}
                </div>
                <BrandName company={company} />
                {/* A no-break space before each "·" keeps the dot at the end of a line if a tie wraps. */}
                <p className={styles.tie}>{company.stanfordTie.replace(/ · /g, "\u00a0· ")}</p>
              </article>
            </li>
          ))}

          <li data-reveal="" className={cn(styles.slot, "col-span-full")}>
            <div className={cn(styles.plaque, styles.plaqueOpen)}>
              {pins}
              <p className={cn("shrink-0 font-sans text-[44px] font-bold leading-none tracking-[-0.03em] sm:text-[60px]", TABULAR, styles.ink)}>
                <span className="sr-only">The next plaque, not yet set.</span>
                <span aria-hidden="true">
                  20<span className={styles.blankUnderline}>__</span>
                </span>
              </p>
              <div className={styles.blankCopy}>
                <p className={cn(H2, styles.ink)}>
                  The next one might already be in the catalogue.
                </p>
                <Link href="/startups" className={buttonClass({ scene: true, className: "mt-5 w-full sm:w-auto" })}>
                  Browse startups
                </Link>
              </div>
            </div>
          </li>
        </ol>
      </div>
    </section>
  );
}
