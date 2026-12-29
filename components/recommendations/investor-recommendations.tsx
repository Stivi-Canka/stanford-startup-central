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

  const newest = result.status === "ok" && !result.hasInputs;

  let body: React.ReactNode;
  if (result.status === "error") {
    body = <LoadError message="Couldn't load your recommendations." retryHref={DISCOVER_PATH} />;
  } else if (result.startups.length === 0) {
    body = newest ? (
      <EmptyState
        title="You're up to date"
        message="Add your focus to get matches as startups join."
        action={{ href: `${profileBase}#investor-industries`, label: "Add your focus" }}
      />
    ) : (
      <EmptyState
        title="No new matches"
        message="Nothing new matches your focus."
        action={{ href: "/startups", label: "Browse startups" }}
      />
    );
  } else {
    body = (
      <>
        {/* Before there's a focus to match on, the way to get matches comes first. */}
        {newest && (
          <p className={cn(SMALL, "mb-6 text-ink-2")}>
            Add your{" "}
            <Link href={`${profileBase}#investor-industries`} className={LINK}>
              industries
            </Link>{" "}
            and{" "}
            <Link href={`${profileBase}#investor-stages`} className={LINK}>
              stages
            </Link>{" "}
            to get matches.
          </p>
        )}
        <FolderReasons items={result.startups} nameAs="h3" />
        {!newest && (noIndustries || noStages) && (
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
        {newest ? "New startups" : "Recommended startups"}
      </h2>
      <p className={cn(SMALL, "mt-1 max-w-[60ch] text-ink-2")}>
        {newest ? "The newest listings." : "Matched to your industry and stage focus."}
      </p>
      <div className="mt-6">{body}</div>
    </section>
  );
}
