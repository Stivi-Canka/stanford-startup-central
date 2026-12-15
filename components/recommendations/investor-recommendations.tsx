import Link from "next/link";
import { DISCOVER_PATH, EmptyState, LoadError } from "@/components/dashboard/investor/states";
import { H3, LINK, META } from "@/components/paper/tokens";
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
        message="Choose the industries and stages you invest in. We'll suggest startups that fit here."
        action={{ href: `${profileBase}#investor-industries`, label: "Edit your profile" }}
      />
    );
  } else if (result.startups.length === 0) {
    body = (
      <EmptyState
        title="Nothing new matches yet"
        message="No startups you don't already follow fit your focus right now. New ones are added all the time."
        action={{ href: "/startups", label: "Browse startups" }}
      />
    );
  } else {
    body = (
      <>
        <FolderReasons items={result.startups} nameAs="h3" />
        {(noIndustries || noStages) && (
          <p className={cn(META, "mt-8")}>
            For better suggestions, add your{" "}
            <Link href={`${profileBase}#${noIndustries ? "investor-industries" : "investor-stages"}`} className={LINK}>
              {noIndustries ? "industry focus" : "stage focus"}
            </Link>
            .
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
      <p className="mt-1 max-w-[60ch] text-[15px] leading-[22px] text-ink-2">
        Startups in your industry and stage focus that you don&apos;t follow yet.
      </p>
      <div className="mt-6">{body}</div>
    </section>
  );
}
