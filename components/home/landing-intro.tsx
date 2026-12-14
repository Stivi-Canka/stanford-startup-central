import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { BODY, CONTAINER, GRID_12 } from "@/components/paper/tokens";
import { SiteFooter } from "@/components/site-footer";
import { cn } from "@/lib/utils";
import { DotFigure } from "./dot-figure";
import styles from "./landing.module.css";
import { LandingReveal } from "./landing-reveal";
import { NumberMoment } from "./number-moment";
import { LANDING_H2, PlaqueStory } from "./plaque-story";

const STATS = [
  { figure: "1,150+", caption: "Graduate founders" },
  { figure: "150+", caption: "Startups pitched" },
  { figure: "300+", caption: "Investors at Demo Day" },
  { figure: "1,500+", caption: "Demo Day attendees" },
] as const;

/**
 * Everything below the homepage hero (DESIGN.md §6.17), on the one shared
 * CONTAINER so every left edge lines up with the hero copy:
 * 1. The plaque story: editorial opening, the wall of twenty plaques, and "20__".
 * 2. "$5T+", ending in the 96px halftone ramp onto white Paper.
 * 3. Stanford Founders' Club on Paper with its four club stats and minimal footer.
 */
export function LandingIntro({ addStartup }: { addStartup: React.ReactNode }) {
  return (
    <>
      <LandingReveal />
      <PlaqueStory />
      <NumberMoment />

      <section
        data-home-paper-section=""
        aria-labelledby="about-club-heading"
        className="relative -mt-px overflow-x-clip bg-paper text-ink [color-scheme:light]"
      >
        <div className={cn(CONTAINER, "pt-14 sm:pt-16 lg:pt-20")}>
          <div className={cn(GRID_12, "items-start gap-y-10")}>
            <div className="col-span-4 sm:col-span-8 lg:col-span-6">
              <h2 id="about-club-heading" className={cn(LANDING_H2, "text-ink")}>
                Stanford Founders&rsquo; Club
              </h2>
              <p className={cn(BODY, "mt-4 max-w-[54ch] text-pretty")}>
                What started as a WhatsApp group of ten friends across Stanford&rsquo;s graduate schools is now a
                community of 1,150+ graduate founders moving from research to startups. Startup Central keeps their
                companies visible between Demo Days.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link href="/auth/sign-up" className={buttonClass({ className: "w-full sm:w-auto" })}>
                  Join as a student or investor
                </Link>
                {addStartup}
              </div>
            </div>

            <dl className="col-span-4 grid grid-cols-2 gap-x-4 gap-y-6 sm:col-span-8 sm:gap-x-6 sm:gap-y-7 lg:col-span-5 lg:col-start-8">
              {STATS.map((stat) => (
                <div
                  key={stat.figure}
                  data-reveal=""
                  className={cn("min-w-0 border-t border-rule-strong pt-4", styles.paperFigure)}
                >
                  <dt>
                    <span className="sr-only">{stat.figure}</span>
                    <DotFigure text={stat.figure} grid animate className={styles.statFigure} />
                  </dt>
                  <dd className="mt-3 font-mono text-xs leading-[18px] text-ink-2">{stat.caption}</dd>
                </div>
              ))}
            </dl>
          </div>

          <SiteFooter />
        </div>
      </section>
    </>
  );
}
