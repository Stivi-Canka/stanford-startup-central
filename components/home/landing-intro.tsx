import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { BODY, CONTAINER, GRID_12, H1 } from "@/components/paper/tokens";
import { SiteFooter } from "@/components/site-footer";
import { cn } from "@/lib/utils";
import { LandingReveal } from "./landing-reveal";
import { NumberMoment } from "./number-moment";
import { PlaqueStory } from "./plaque-story";

/**
 * Everything below the homepage hero (DESIGN.md §6.17), on the one shared
 * CONTAINER so every left edge lines up with the hero copy:
 * 1. The plaque story: editorial opening, the wall of twenty plaques, and "20__".
 * 2. "$2.7T", ending in the 96px halftone ramp onto white Paper.
 * 3. Stanford Founders Club on Paper with clear actions and minimal footer.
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
          <div className={cn(GRID_12, "items-start gap-y-6")}>
            <div className="col-span-4 sm:col-span-8 lg:col-span-5">
              <h2 id="about-club-heading" className={H1}>
                Stanford Founders Club
              </h2>
            </div>

            <div className="col-span-4 sm:col-span-8 lg:col-span-7">
              <p className={cn(BODY, "max-w-[54ch] text-pretty")}>
                A student-led community of Stanford founders. We run Demo Days, investor dinners and startup tours.
              </p>
              <p className={cn(BODY, "mt-3 max-w-[54ch] text-ink-2 text-pretty")}>
                Startup Central keeps their companies visible between Demo Days.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link href="/startups" className={buttonClass({ className: "w-full sm:w-auto" })}>
                  Browse startups
                </Link>
                {addStartup}
                <Link
                  href="/auth/sign-up"
                  className={buttonClass({ variant: "quiet", className: "w-full sm:w-auto" })}
                >
                  Sign up
                </Link>
              </div>
            </div>
          </div>

          <SiteFooter />
        </div>
      </section>
    </>
  );
}
