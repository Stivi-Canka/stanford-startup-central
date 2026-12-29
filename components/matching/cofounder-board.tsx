import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { DotPatch } from "@/components/paper/empty";
import { TryAgain } from "@/components/paper/load-failed";
import { H3, LABEL, LINK, META, SMALL, TABULAR, TOUCH_LINK } from "@/components/paper/tokens";
import type { Viewer } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { cofounderEligibility, loadCofounderBoard, profileHref, type CofounderSide, type MissingSetting } from "./data";
import { JoinMatching } from "./join-matching";
import { MatchList } from "./match-list";
import { SuggestionList } from "./suggestion-list";

// Cofounder matching for one side (students on Matches, founders on Roles):
// eligibility first, then mutual matches and suggestions. Server component
// (reads the session): render inside <Suspense>.

/** What matching does and what it shares, said the same way everywhere. */
export const MATCHING_EXPLAINER =
  "For Stanford-verified members. Emails show only on a mutual yes.";

const HEADING: Record<2 | 3, string> = {
  2: H3,
  3: "text-base font-semibold leading-6 text-ink",
};

/**
 * Not taking part yet: what matching is, then one button that turns on the
 * missing opt-ins, or links to whatever has to be done first. Nested under a section that already names and explains matching
 * (founder Roles, level 3), it skips the dot patch, heading and explainer
 * rather than repeat them, and starts at the list.
 */
function NotEligible({
  side,
  missing,
  headingLevel,
}: {
  side: CofounderSide;
  missing: MissingSetting[];
  headingLevel: 2 | 3;
}) {
  const canJoin = missing.every((m) => m.joins);
  return (
    <div className="flex flex-col items-start">
      {headingLevel === 2 && (
        <>
          <DotPatch className="mb-5" />
          <h2 className={cn(HEADING[2], "mb-1 [text-wrap:balance]")}>Cofounder matching</h2>
          <p className={cn(SMALL, "mb-6 max-w-[60ch] text-ink-2 [text-wrap:pretty]")}>{MATCHING_EXPLAINER}</p>
        </>
      )}
      <p className={LABEL}>{canJoin ? "Joining turns on" : "To join"}</p>
      {/* One button turns on opt-ins. Anything else (a profile, a verified email) links to where it's done. */}
      <ul className="mt-2 w-full divide-y divide-rule border-y border-rule">
        {missing.map((m) => (
          <li key={m.id} className="flex min-h-11 items-center justify-between gap-4 py-2.5">
            <span className={cn(SMALL, "min-w-0")}>
              <span className="font-medium">{m.text}</span>
              {canJoin && m.hint && <span className="block text-ink-2">{m.hint}</span>}
            </span>
            {!canJoin && (
              <Link href={m.href} className={cn(LINK, TOUCH_LINK, "shrink-0 text-sm font-semibold")}>
                {m.linkLabel}
              </Link>
            )}
          </li>
        ))}
      </ul>
      {canJoin && (
        <div className="mt-6 flex w-full flex-wrap items-center gap-x-5 gap-y-3">
          <JoinMatching side={side} />
          <Link href={missing[missing.length - 1].href} className={cn(LINK, TOUCH_LINK, "text-sm font-medium")}>
            Edit profile first
          </Link>
        </div>
      )}
    </div>
  );
}

/** Founder side, for an account that already matches through its student profile. */
function MatchesAsStudent({ headingLevel }: { headingLevel: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <div className="flex flex-col items-start">
      <Heading className={cn(HEADING[headingLevel], "mb-1")}>Active on student profile</Heading>
      <p className={cn(SMALL, "max-w-[60ch] text-ink-2")}>
        Your cofounder suggestions and matches appear on the student Matches tab.
      </p>
      <Link href="/dashboard/matches" className={buttonClass({ variant: "secondary", className: "mt-5" })}>
        View matches
      </Link>
    </div>
  );
}

export async function CofounderBoard({
  viewer,
  side,
  headingLevel = 2,
}: {
  viewer: Viewer;
  side: CofounderSide;
  /** Level of the board's section headings ("Your matches", "Suggested for you"). */
  headingLevel?: 2 | 3;
}) {
  const eligibility = await cofounderEligibility(viewer, side);
  if (!eligibility.eligible) {
    if (eligibility.matchesAsStudent) return <MatchesAsStudent headingLevel={headingLevel} />;
    return <NotEligible side={side} missing={eligibility.missing} headingLevel={headingLevel} />;
  }

  const board = await loadCofounderBoard(viewer.id);
  if (board.status === "error") {
    return (
      <div role="alert" className="flex flex-col items-start">
        <DotPatch className="mb-5" />
        <p className="text-base leading-6 text-ink">Couldn&apos;t load cofounder matching.</p>
        <TryAgain size="md" className="mt-4" />
      </div>
    );
  }

  const Heading = headingLevel === 2 ? "h2" : "h3";
  const cardLevel = headingLevel === 2 ? 3 : 4;
  const ids = `${side}-cofounders`;
  const detailsLabel = side === "founder" ? "Add the skills you need" : "Finish your cofounder details";
  const { matches, waiting } = board;
  // Safeguard: founders are only ever suggested students.
  const suggestions = side === "founder" ? board.suggestions.filter((s) => s.side !== "founder") : board.suggestions;

  return (
    <div className="space-y-10">
      {matches.length > 0 && (
        <section aria-labelledby={`${ids}-matches`}>
          <Heading id={`${ids}-matches`} className={HEADING[headingLevel]}>
            Matches <span className={cn(SMALL, TABULAR, "ml-1 font-normal text-ink-3")}>{matches.length}</span>
          </Heading>
          <div className="mt-4">
            <MatchList matches={matches} headingLevel={cardLevel} />
          </div>
        </section>
      )}
      <section aria-labelledby={`${ids}-suggested`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <Heading id={`${ids}-suggested`} className={HEADING[headingLevel]}>
            Suggested cofounders
          </Heading>
          {waiting > 0 && (
            <p className={cn(META, TABULAR)}>{waiting === 1 ? "Waiting on 1 person" : `Waiting on ${waiting} people`}</p>
          )}
        </div>
        <p className={cn(SMALL, "mt-1 max-w-[60ch] text-ink-2")}>
          Emails show only when you both say Interested.
          {eligibility.detailsHref && suggestions.length > 0 && (
            <>
              {" "}
              <Link href={eligibility.detailsHref} className={LINK}>
                {detailsLabel}
              </Link>{" "}
              for better matches.
            </>
          )}
        </p>
        <div className="mt-4">
          <SuggestionList
            suggestions={suggestions}
            headingLevel={cardLevel}
            emptyMessage="New people appear here as they join."
            emptyAction={
              eligibility.detailsHref
                ? { href: eligibility.detailsHref, label: detailsLabel }
                : side === "student"
                  ? { href: "/startups", label: "Browse startups" }
                  : { href: profileHref(viewer, "founder", "founder-cofounder"), label: "Edit what you need" }
            }
          />
        </div>
      </section>
    </div>
  );
}
