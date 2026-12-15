import { Suspense } from "react";
import { sharedTabs, FEED_PATH, FOLLOWING_PATH } from "@/components/dashboard/investor/states";
import { Tabs } from "@/components/paper/tabs";
import { getViewer } from "@/lib/auth";

// Following and Feed are shared by the student and investor dashboards, whose
// other tabs differ (students: Opportunities, Matches; investors: Discover).
// The tab row reads the session, so it streams in; meanwhile the two shared
// tabs show (they are first in both sets, so nothing moves).

const LABEL = "Dashboard sections";

async function RoleTabs({ current }: { current: "following" | "feed" }) {
  const viewer = await getViewer();
  return <Tabs label={LABEL} tabs={sharedTabs(viewer?.role ?? null, current)} />;
}

export function ViewerTabs({ current }: { current: "following" | "feed" }) {
  return (
    <Suspense
      fallback={
        <Tabs
          label={LABEL}
          tabs={[
            { href: FOLLOWING_PATH, label: "Following", current: current === "following" },
            { href: FEED_PATH, label: "Feed", current: current === "feed" },
          ]}
        />
      }
    >
      <RoleTabs current={current} />
    </Suspense>
  );
}
