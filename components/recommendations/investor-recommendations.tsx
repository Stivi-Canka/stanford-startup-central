import Link from "next/link";
import { DISCOVER_PATH, EmptyState, LoadError } from "@/components/dashboard/investor/states";
import { H3, LINK, SMALL } from "@/components/paper/tokens";
import { getOwnInvestorProfile, type Viewer } from "@/lib/auth";
import { recommendForInvestor } from "@/lib/recommendations";
import { cn } from "@/lib/utils";
import { FolderReasons } from "./parts";

// "Recommended startups" on the investor Discover tab: listed startups in the
// investor's industry or stage focus, best match first, each with one reason.
// Reads the session: render inside <Suspense>.

export async function InvestorRecommendations({ viewer }: { viewer: Viewer }) {
  const profile = await getOwnInvestorProfile(viewer.id);
  if (!profile) return null;
  const profileBase = viewer.roles.length > 1 ? "/dashboard/profile?role=investor" : "/dashboard/profile";
  const result = await recommendForInvestor(viewer.id, profile);

  const noIndustries = profile.industry_focus.length === 0;
  const noStages = profile.stage_focus.length === 0;

  let body: React.ReactNode;
  if (result.status === "error") {
    body = <LoadError message="Couldn't load your recommendations." retryHref={DISCOVER_PATH} />;
  } else if (!result.hasInputs) {
    body = (
      <EmptyState
        title="Add your focus"
        message="Add target industries and stages to see matching startups."
        action={{ href: `${profileBase}#investor-industries`, label: "Edit profile" }}
      />
    );
  } else if (result.startups.length === 0) {
    body = (
      <EmptyState
        title="No new matches"
        message="No unfollowed startups match your current focus."
        action={{ href: "/startups", label: "Browse startups" }}
      />
    );
  } else {
    body = (
      <>
        <FolderReasons items={result.startups} nameAs="h3" />
        {(noIndustries || noStages) && (
          <p className={cn(SMALL, "mt-8 text-ink-2")}>
            Add your{" "}
            <Link href={`${profileBase}#${noIndustries ? "investor-industries" : "investor-stages"}`} className={LINK}>
              {noIndustries ? "industry focus" : "stage focus"}
            </Link>{" "}
            for better matches.
          </p>
        )}
      </>
    );
  }

  return (
    <section aria-labelledby="recommended-title">
      <h2 id="recommended-title" className={H3}>
        Recommended startups
      </h2>
      <p className={cn(SMALL, "mt-1 max-w-[60ch] text-ink-2")}>
        Unfollowed startups matching your industry and stage focus.
      </p>
      <div className="mt-6">{body}</div>
    </section>
  );
}
