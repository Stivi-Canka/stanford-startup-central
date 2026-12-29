import { Suspense } from "react";
import { memberTabs, sharedTabs } from "@/components/dashboard/investor/states";
import { Tabs } from "@/components/paper/tabs";
import { getViewer } from "@/lib/auth";

// Every account has Following and Feed; the other tabs depend on the mode
// (students: Opportunities, Matches; investors: Discover; others: none).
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
      fallback={<Tabs label={LABEL} tabs={memberTabs(current)} />}
    >
      <RoleTabs current={current} />
    </Suspense>
  );
}
