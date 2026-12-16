import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { DotPatch } from "@/components/paper/empty";
import { H3, LINK, META, SMALL, TABULAR } from "@/components/paper/tokens";
import type { Viewer } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { cofounderEligibility, loadCofounderBoard, type CofounderSide, type MissingSetting } from "./data";
import { MatchList } from "./match-list";
import { SuggestionList } from "./suggestion-list";

// Cofounder matching for one side (students on Matches, founders on Roles):
// eligibility first, then mutual matches and suggestions. Server component
// (reads the session): render inside <Suspense>.

/** What matching does and what it shares, said the same way everywhere. */
export const MATCHING_EXPLAINER =
  "Matches Stanford-verified members seeking cofounders; emails share only on mutual match.";

const HEADING: Record<2 | 3, string> = {
  2: H3,
  3: "text-base font-semibold leading-6 text-ink",
};

/** Not taking part yet: what matching is, and each missing setting with a link to it. */
function NotEligible({ missing, headingLevel }: { missing: MissingSetting[]; headingLevel: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const first = missing[0];
  return (
    <div className="flex flex-col items-start">
      <DotPatch className="mb-5" />
      <Heading className={cn(HEADING[headingLevel], "mb-1")}>Enable cofounder matching</Heading>
      <p className={cn(SMALL, "max-w-[60ch] text-ink-2")}>{MATCHING_EXPLAINER}</p>
      <p className={cn(META, "mt-5")}>{missing.length === 1 ? "Missing requirement" : "Missing requirements"}</p>
      <ul className="mt-2 w-full max-w-[60ch] divide-y divide-rule border-y border-rule">
        {missing.map((m) => (
          <li key={m.id} className={cn(SMALL, "py-3 text-ink")}>
            {m.text}{" "}
            <Link href={m.href} className={cn(LINK, "font-semibold")}>
              {m.linkLabel}
            </Link>
          </li>
        ))}
      </ul>
      {first && (
        <Link href={first.href} className={buttonClass({ className: "mt-5" })}>
          {first.linkLabel}
        </Link>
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
  retryHref,
}: {
  viewer: Viewer;
  side: CofounderSide;
  /** Level of the board's section headings ("Your matches", "Suggested for you"). */
  headingLevel?: 2 | 3;
  retryHref: string;
}) {
  const eligibility = await cofounderEligibility(viewer, side);
  if (!eligibility.eligible) {
    if (eligibility.matchesAsStudent) return <MatchesAsStudent headingLevel={headingLevel} />;
    return <NotEligible missing={eligibility.missing} headingLevel={headingLevel} />;
  }

  const board = await loadCofounderBoard(viewer.id);
  if (board.status === "error") {
    return (
      <div role="alert" className="flex flex-col items-start">
        <DotPatch className="mb-5" />
        <p className="text-base leading-6 text-ink">Couldn&apos;t load cofounder matching.</p>
        <a href={retryHref} className={buttonClass({ variant: "secondary", className: "mt-4" })}>
          Try again
        </a>
      </div>
    );
  }

  const Heading = headingLevel === 2 ? "h2" : "h3";
  const cardLevel = headingLevel === 2 ? 3 : 4;
  const ids = `${side}-cofounders`;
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
          Select Interested to connect; emails share only on mutual interest.
        </p>
        <div className="mt-4">
          <SuggestionList
            suggestions={suggestions}
            headingLevel={cardLevel}
            emptyMessage="No new suggestions available right now."
          />
        </div>
      </section>
    </div>
  );
}
