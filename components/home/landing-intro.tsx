import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { BODY, CONTAINER, DISPLAY, GRID_12 } from "@/components/paper/tokens";
import { SiteFooter } from "@/components/site-footer";
import { cn } from "@/lib/utils";
import { LandingReveal } from "./landing-reveal";
import { NumberMoment } from "./number-moment";
import { PlaqueStory } from "./plaque-story";

/**
 * Everything below the homepage hero (DESIGN.md §6.17), on the one shared
 * CONTAINER so every left edge lines up with the hero copy:
 * 1. The plaque story: editorial opening, the wall of twenty plaques, and "20__".
 * 2. The estimate, ending in the 96px halftone ramp onto white Paper.
 * 3. Stanford Founders Club on Paper: heading and two short lines on the left,
 *    Add your startup and Sign up aligned to the bottom of the text block on
 *    the right (Browse startups closes the plaque wall just above), then the footer.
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
        <div className={cn(CONTAINER, "pt-16 sm:pt-20 lg:pt-24")}>
          <div className={cn(GRID_12, "gap-y-8 lg:items-end")}>
            <div className="col-span-4 sm:col-span-8 lg:col-span-7">
              <h2 id="about-club-heading" className={cn(DISPLAY, "text-balance")}>
                Stanford Founders Club
              </h2>
              <p className={cn(BODY, "mt-4 text-ink-2 text-pretty sm:mt-5 [&>span]:block sm:[&>span]:text-balance")}>
                <span>Founders from across Stanford.</span>
                <span>We run Demo Days, investor dinners and startup tours.</span>
              </p>
            </div>

            <div className="col-span-4 flex flex-col gap-3 sm:col-span-8 sm:flex-row sm:items-center lg:col-span-5 lg:justify-end">
              {addStartup}
              <Link href="/auth/sign-up" className={buttonClass({ variant: "secondary", className: "w-full sm:w-auto" })}>
                Sign up
              </Link>
            </div>
          </div>

          <SiteFooter className="pt-20 sm:pt-24 lg:pt-28" />
        </div>
      </section>
    </>
  );
}
