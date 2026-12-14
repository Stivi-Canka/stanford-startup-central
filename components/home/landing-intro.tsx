import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { BIG_NUMBER, BODY, CONTAINER, GRID_12, H2, LABEL } from "@/components/paper/tokens";
import { SiteFooter } from "@/components/site-footer";
import { cn } from "@/lib/utils";
import { NumberMoment } from "./number-moment";
import { PlaqueStory } from "./plaque-story";

/**
 * Everything below the homepage hero (DESIGN.md §6.17), on the one shared
 * CONTAINER so every section's left edge lines up with the hero copy:
 * 1. The plaque story: twenty Stanford-founded companies set one at a time.
 * 2. "$2.7T" on its own screen, ending in a halftone ramp onto paper.
 * 3. Stanford Founders Club on paper, its actions and the site footer.
 */
export function LandingIntro({ addStartup }: { addStartup: React.ReactNode }) {
  return (
    <>
      <PlaqueStory />
      <NumberMoment />

      <section aria-labelledby="about-club-heading" className="bg-paper text-ink [color-scheme:light]">
        <div className={cn(CONTAINER, "pt-16 sm:pt-20 lg:pt-24")}>
          <div className={cn(GRID_12, "gap-y-10")}>
            <div className="col-span-4 sm:col-span-8 lg:col-span-7">
              <p className={LABEL}>Stanford Founders Club</p>
              <h2 id="about-club-heading" className={cn(H2, "mt-2")}>
                A year-round home for Stanford startups.
              </h2>
              <p className={cn(BODY, "mt-4 max-w-[64ch]")}>
                Stanford Founders Club is a student-led organization on campus. Across the year we run Demo Days (Fall
                2024, Spring 2025, Spring 2026), Pitch Night (Fall 2025), a VC dinner series, startup bus tours, industry
                panels, company site visits, and Founders Bridge mentorship.
              </p>
              <p className={cn(BODY, "mt-3 max-w-[64ch] text-ink-2")}>
                Startup Central keeps those companies easy to follow between events. Founders list their startup and post
                progress updates, investors follow along in one feed, and students find projects, roles, and cofounders.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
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

            <dl className="col-span-4 border-t border-rule-strong sm:col-span-8 lg:col-span-4 lg:col-start-9">
              <div className="border-b border-rule py-4 sm:py-5">
                <dt className={BIG_NUMBER}>53</dt>
                <dd className="mt-2 text-sm leading-5 text-ink-2">
                  Startups pitched across three sessions at the Spring 2026 Demo Day.
                </dd>
              </div>
              <div className="border-b border-rule py-4 sm:py-5">
                <dt className={BIG_NUMBER}>150+</dt>
                <dd className="mt-2 text-sm leading-5 text-ink-2">Investment firms registered for a recent Demo Day.</dd>
              </div>
            </dl>
          </div>

          <SiteFooter className="pt-20 sm:pt-24" />
        </div>
      </section>
    </>
  );
}
