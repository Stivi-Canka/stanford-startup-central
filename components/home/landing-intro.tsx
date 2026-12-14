import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { BIG_NUMBER, BODY, CONTAINER, DOTO, FOCUS, FOCUS_SCENE, GRID_12, H2, LABEL } from "@/components/paper/tokens";
import { DISCLAIMER } from "@/lib/site";
import { cn } from "@/lib/utils";
import { DotReadout } from "./dot-readout";
import styles from "./landing-intro.module.css";
import { ABOUT_HEADING_ID, ABOUT_SECTION_ID } from "./scroll-to-about";

const STANFORD_STUDY_URL =
  "https://engineering.stanford.edu/news/study-reports-stanford-alumni-create-nearly-3-trillion-economic-impact";

const PLAQUES = [
  { year: "1939", company: "Hewlett-Packard" },
  { year: "1984", company: "Cisco" },
  { year: "1994", company: "Yahoo!" },
  { year: "1997", company: "Netflix" },
  { year: "1998", company: "Google" },
] as const;

const CURSOR_DOTS = Array.from({ length: 10 }, (_, i) => i);

/**
 * The homepage introduction below the hero (DESIGN.md §6.17):
 * 1. Seamless dark Main Quad paving with six inlaid dot-matrix plaques (five
 *    verified Stanford-founded companies + a clickable dashed-gold 20__ plaque)
 *    and a two-column baseline pairing the catalogue prompt with the dot-matrix
 *    $2.7T readout and 2012 Eesley & Miller Stanford Engineering citation.
 * 2. Crisp 3-row halftone dot-dither transition onto warm Paper.
 * 3. Compact Stanford Founders Club about block (8-col story + 4-col 53 / 150+
 *    Doto readouts), three calls to action, and the disclaimer + Privacy footer.
 */
export function LandingIntro({ addStartup }: { addStartup: React.ReactNode }) {
  return (
    <div id={ABOUT_SECTION_ID} className={styles.root}>
      {/* Band 1: Seamless dark Main Quad paving, plaques, and $2.7T readout */}
      <section aria-labelledby={ABOUT_HEADING_ID} className={cn("relative overflow-hidden", styles.groundBand)}>
        <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", styles.pavingDots)} />

        <div className={cn(CONTAINER, "relative pb-8 pt-8 sm:pb-10 sm:pt-9")}>
          <p className={cn("max-w-3xl font-mono text-xs leading-5", styles.subtle)}>
            Since 1896, Stanford classes have set bronze plaques into the paving in front of Memorial Church.
          </p>

          <ol
            aria-label="Stanford-founded companies across the decades"
            className="mt-4 grid grid-cols-2 gap-3 sm:mt-5 sm:grid-cols-3 sm:gap-3.5 lg:gap-4"
          >
            {PLAQUES.map((plaque) => (
              <li
                key={plaque.year}
                className={cn(
                  "relative flex min-h-[88px] flex-col justify-between rounded-paper px-4 py-3.5 sm:min-h-[96px] sm:px-5 sm:py-4",
                  styles.plaque,
                )}
              >
                <span aria-hidden="true" className={cn("absolute left-2.5 top-2.5", styles.plaquePin)} />
                <span aria-hidden="true" className={cn("absolute right-2.5 top-2.5", styles.plaquePin)} />
                <span aria-hidden="true" className={cn("absolute bottom-2.5 left-2.5", styles.plaquePin)} />
                <span aria-hidden="true" className={cn("absolute bottom-2.5 right-2.5", styles.plaquePin)} />

                <span className={cn(DOTO, "tabular-nums text-[26px] leading-none sm:text-[32px]", styles.year)}>
                  {plaque.year}
                </span>
                <span className={cn("mt-3 text-[15px] font-medium leading-5 sm:text-base sm:leading-6", styles.ink)}>
                  {plaque.company}
                </span>
              </li>
            ))}

            {/* Clickable unfinished 20__ plaque linking directly into the catalogue */}
            <li className="flex">
              <Link
                href="/startups"
                aria-label="20__, unfinished plaque — Browse startups"
                className={cn(
                  "group relative flex min-h-[88px] w-full flex-col justify-between rounded-paper px-4 py-3.5 sm:min-h-[96px] sm:px-5 sm:py-4",
                  styles.plaqueOpen,
                  FOCUS_SCENE,
                )}
              >
                <span aria-hidden="true" className={cn("absolute left-2.5 top-2.5", styles.plaquePinGold)} />
                <span aria-hidden="true" className={cn("absolute right-2.5 top-2.5", styles.plaquePinGold)} />
                <span aria-hidden="true" className={cn("absolute bottom-2.5 left-2.5", styles.plaquePinGold)} />
                <span aria-hidden="true" className={cn("absolute bottom-2.5 right-2.5", styles.plaquePinGold)} />

                <span className={cn(DOTO, "inline-flex items-baseline tabular-nums text-[26px] leading-none sm:text-[32px]")}>
                  <span aria-hidden="true" className={styles.ink}>
                    20
                  </span>
                  <span aria-hidden="true" className="text-[#e8c062]/80">
                    _
                  </span>
                  <span aria-hidden="true" className={styles.dotCursor}>
                    {CURSOR_DOTS.map((dot) => (
                      <span key={dot} />
                    ))}
                  </span>
                </span>

                <span
                  aria-hidden="true"
                  className="mt-3 block h-[18px] w-24 border-b border-dashed border-[#e8c062]/55 transition-colors duration-120 group-hover:border-[#e8c062] sm:h-[20px] sm:w-32"
                />
              </Link>
            </li>
          </ol>

          {/* Two-column baseline: left catalogue prompt + right $2.7T readout aligned to the stat rail below */}
          <div className={cn(GRID_12, "mt-6 items-start sm:mt-7")}>
            <div className="col-span-4 sm:col-span-8 lg:col-span-8">
              <h2
                id={ABOUT_HEADING_ID}
                tabIndex={-1}
                className={cn(
                  "max-w-xl text-[22px] font-[650] leading-7 tracking-[-0.015em] outline-none sm:text-[26px] sm:leading-8",
                  styles.ink,
                )}
              >
                The next one might already be in the catalogue.
              </h2>
            </div>

            <div className="col-span-4 sm:col-span-8 lg:col-span-4">
              <DotReadout />
              <p className={cn("mt-2.5 text-[13px] leading-[19px]", styles.copy)}>
                Companies founded by Stanford alumni and faculty generate an estimated $2.7 trillion in annual revenue —
                the world&apos;s 10th-largest economy.
              </p>
              <a
                href={STANFORD_STUDY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "mt-1.5 inline-flex min-h-8 items-center rounded-paper font-mono text-xs leading-4 text-[#e8c062] underline decoration-[#e8c062]/60 underline-offset-4 transition-colors duration-120 ease-out hover:text-paper-board hover:decoration-paper-board",
                  FOCUS_SCENE,
                )}
              >
                Eesley &amp; Miller, Stanford (2012)
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Crisp 3-row halftone dot-dither transition into Paper */}
      <div aria-hidden="true" className={styles.horizonToPaper} />

      {/* Band 2: Compact Stanford Founders Club about block on Paper + 3 CTAs + Disclaimer */}
      <section aria-labelledby="about-club-heading" className="bg-paper text-ink [color-scheme:light]">
        <div className={cn(CONTAINER, "pt-8 sm:pt-10")}>
          <div className={GRID_12}>
            <div className="col-span-4 sm:col-span-8 lg:col-span-8">
              <p className={LABEL}>Stanford Founders Club</p>
              <h2 id="about-club-heading" className={cn(H2, "mt-1.5")}>
                A year-round home for Stanford startups.
              </h2>
              <p className={cn(BODY, "mt-3 max-w-[64ch] text-[15px] leading-6 sm:text-base sm:leading-[25px]")}>
                Stanford Founders Club is a student-led organization on campus. Across the year we run Demo Days (Fall
                2024, Spring 2025, Spring 2026), Pitch Night (Fall 2025), a VC dinner series, startup bus tours, industry
                panels, company site visits, and Founders Bridge mentorship.
              </p>
              <p className={cn(BODY, "mt-2.5 max-w-[64ch] text-[15px] leading-6 text-ink-2 sm:text-base sm:leading-[25px]")}>
                Startup Central keeps those companies easy to follow between events. Founders list their startup and post
                progress updates, investors follow along in one feed, and students find projects, roles, and cofounders.
              </p>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                <Link href="/startups" className={buttonClass({ className: "w-full sm:w-auto" })}>
                  Browse startups
                </Link>
                {addStartup}
                <Link
                  href="/auth/sign-up"
                  className={buttonClass({
                    variant: "quiet",
                    className:
                      "w-full text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-gold-ink sm:w-auto sm:px-2.5",
                  })}
                >
                  Join as a student or investor
                </Link>
              </div>
            </div>

            <div className="col-span-4 sm:col-span-8 lg:col-span-4">
              <dl className="border-t border-rule-strong lg:mt-5">
                <div className="border-b border-rule py-3.5 sm:py-4">
                  <dt className={BIG_NUMBER}>53</dt>
                  <dd className="mt-1 text-sm leading-5 text-ink-2">
                    Startups pitched across three sessions at the Spring 2026 Demo Day.
                  </dd>
                </div>
                <div className="border-b border-rule py-3.5 sm:py-4">
                  <dt className={BIG_NUMBER}>150+</dt>
                  <dd className="mt-1 text-sm leading-5 text-ink-2">
                    Investment firms registered for a recent Demo Day.
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <footer className="mt-7 sm:mt-8">
            <div className="flex flex-col gap-x-6 gap-y-2 border-t border-rule py-4 font-mono text-xs leading-5 text-ink-3 sm:flex-row sm:items-center sm:justify-between">
              <p>{DISCLAIMER}</p>
              <Link
                href="/privacy"
                className={cn(
                  "-my-3 inline-flex min-h-11 w-fit items-center rounded-paper underline decoration-rule-strong underline-offset-[3px] transition-colors duration-120 ease-out hover:text-ink hover:decoration-gold-ink",
                  FOCUS,
                )}
              >
                Privacy
              </Link>
            </div>
          </footer>
        </div>
      </section>
    </div>
  );
}
