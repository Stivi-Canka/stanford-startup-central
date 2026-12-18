import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { BODY, H2, SMALL } from "@/components/paper/tokens";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";
import { SignMark } from "./sign-mark";

/**
 * Concise summary of the project, audiences and primary actions, rendered
 * inside AboutDialog (opened from the phone menu on non-home routes). The
 * student-led disclaimer isn't repeated here: the menu behind it and every
 * page footer carry it (DESIGN.md §1).
 */
export function AboutPanel({ headingId, addStartup }: { headingId: string; addStartup: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-start gap-4 pr-10">
        {/* Phones: the heading and line take the sheet's full width instead. */}
        <SignMark variant="panel" className="mt-1 h-12 w-8 shrink-0 max-sm:hidden" />
        <div className="min-w-0">
          <h2 id={headingId} className={cn(H2, "[text-wrap:balance]")}>
            {SITE_NAME}
          </h2>
          <p className={cn(BODY, "mt-2 text-ink-2")}>
            Startups, open roles, and events from Stanford Founders Club.
          </p>
        </div>
      </div>

      <dl className="mt-5 border-t border-rule">
        <div className="border-b border-rule py-3">
          <dt className={cn(SMALL, "font-semibold text-ink")}>Students and investors</dt>
          <dd className={cn(SMALL, "mt-1 text-ink-2")}>
            Browse startups, follow updates, and find open roles.
          </dd>
        </div>
        <div className="border-b border-rule py-3">
          <dt className={cn(SMALL, "font-semibold text-ink")}>Founders</dt>
          <dd className={cn(SMALL, "mt-1 text-ink-2")}>
            List your startup, post updates, and hire from Stanford.
          </dd>
        </div>
      </dl>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Link href="/startups" className={buttonClass()}>
          Browse startups
        </Link>
        {addStartup}
      </div>

    </div>
  );
}
