import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { H2, META } from "@/components/paper/tokens";
import { DISCLAIMER, SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";
import { SignMark } from "./sign-mark";

/**
 * What the site is, who it's for, the two actions and the disclaimer: the
 * About panel's content, a paper sheet (AboutDialog) opened from the hero's
 * sign, the hero's About button and the phone menu. `addStartup` is the "Add
 * your startup" link (AddStartupLink with the secondary button style),
 * resolved on the server for signed-in visitors.
 */
export function AboutPanel({ headingId, addStartup }: { headingId: string; addStartup: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-start gap-4 pr-10">
        <SignMark variant="panel" className="mt-1 h-12 w-8 shrink-0" />
        <div className="min-w-0">
          <h2 id={headingId} className={cn(H2, "text-[22px] leading-7")}>
            {SITE_NAME}
          </h2>
          <p className="mt-2 text-base leading-[26px] text-ink">A year-round home for startups from the Stanford Founders Club community.</p>
        </div>
      </div>

      <dl className="mt-5 border-t border-rule">
        <div className="border-b border-rule py-3">
          <dt className="text-[15px] font-semibold text-ink">For students and investors</dt>
          <dd className="mt-1 text-[15px] leading-[22px] text-ink-2">Anyone can browse. Sign in to follow startups and read their updates in one feed.</dd>
        </div>
        <div className="border-b border-rule py-3">
          <dt className="text-[15px] font-semibold text-ink">For founders</dt>
          <dd className="mt-1 text-[15px] leading-[22px] text-ink-2">List your startup and post progress updates for the people who follow it.</dd>
        </div>
      </dl>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Link href="/startups" className={buttonClass()}>
          Browse startups
        </Link>
        {addStartup}
      </div>

      <p className={cn(META, "mt-6 leading-5")}>{DISCLAIMER}</p>
    </div>
  );
}
