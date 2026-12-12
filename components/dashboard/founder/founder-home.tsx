import Link from "next/link";
import { loadOwnStartup, loadOwnUpdates, type OwnStartup, type OwnUpdates } from "@/components/dashboard/founder/data";
import { FounderEditor } from "@/components/dashboard/founder/editor";
import { founderTabs, FOUNDER_UPDATES_PATH, LoadError } from "@/components/dashboard/founder/states";
import { maxFoundedYear } from "@/components/dashboard/founder/startup-model";
import { UpdatesSection } from "@/components/dashboard/founder/updates";
import { DashboardProfileCard, DashboardWorkspace } from "@/components/dashboard/workspace";
import { StartupFolder } from "@/components/paper/folder";
import { LABEL, LINK, TOUCH_LINK } from "@/components/paper/tokens";
import type { Viewer } from "@/lib/auth";
import { startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The founder's dashboard views (rendered inside <Suspense>):
// - FounderHome (/dashboard): Startup tab (in-place dossier editor) + aside
//   with ProfileCard and live StartupFolder preview.
// - FounderUpdatesHome (/dashboard/startup/updates): Updates tab (composer and
//   newest-first updates list) + the same persistent aside.

function FounderProfileCard({
  viewer,
  startup,
  updatesTotal,
}: {
  viewer: Viewer;
  startup: OwnStartup | null;
  updatesTotal: number;
}) {
  const meta = startup
    ? [
        { label: "Startup", value: startup.name.trim() || "Untitled startup" },
        { label: "Visibility", value: startup.listed ? "Listed in catalogue" : "Hidden" },
        { label: "Updates", value: updatesTotal === 1 ? "1 update" : `${updatesTotal} updates` },
      ]
    : [{ label: "Startup", value: "Not listed yet" }];

  const links = startup
    ? [
        { href: startupHref(startup.slug), label: "Public dossier" },
        { href: "/dashboard/account", label: "Settings" },
      ]
    : [{ href: "/dashboard/account", label: "Settings" }];

  return <DashboardProfileCard viewer={viewer} meta={meta} links={links} />;
}

export async function FounderHome({ viewer }: { viewer: Viewer }) {
  const result = await loadOwnStartup(viewer.id);
  if (result.status === "error") return <LoadError what="your startup" retryHref="/dashboard" />;

  // loadOwnStartup went through createClient(), which awaited io(): reading the clock is fine here.
  const maxYear = maxFoundedYear(new Date());

  if (result.status === "none") {
    return (
      <FounderEditor
        key="new"
        startup={null}
        updatesTotal={0}
        maxYear={maxYear}
        profileCard={<FounderProfileCard viewer={viewer} startup={null} updatesTotal={0} />}
      />
    );
  }

  const { startup } = result;
  const own: OwnUpdates = await loadOwnUpdates(startup.id);
  const updatesTotal = own.status === "ok" ? own.total : 0;

  return (
    // Keyed by the startup, never by updated_at: posting an update touches it,
    // and a remount would drop unsaved edits.
    <FounderEditor
      key={startup.id}
      startup={startup}
      updatesTotal={updatesTotal}
      maxYear={maxYear}
      profileCard={<FounderProfileCard viewer={viewer} startup={startup} updatesTotal={updatesTotal} />}
    />
  );
}

export async function FounderUpdatesHome({ viewer }: { viewer: Viewer }) {
  const result = await loadOwnStartup(viewer.id);
  if (result.status === "error") return <LoadError what="your updates" retryHref={FOUNDER_UPDATES_PATH} />;

  const startup = result.status === "ok" ? result.startup : null;
  const own: OwnUpdates = startup ? await loadOwnUpdates(startup.id) : { status: "ok", updates: [], total: 0 };
  const updates = own.status === "ok" ? own.updates : [];
  const updatesTotal = own.status === "ok" ? own.total : 0;

  return (
    <DashboardWorkspace
      tabs={founderTabs("updates", updatesTotal)}
      tabsLabel="Founder dashboard"
      main={
        <UpdatesSection
          enabled={Boolean(startup)}
          updates={updates}
          total={updatesTotal}
          failed={own.status === "error"}
        />
      }
      aside={
        <>
          <FounderProfileCard viewer={viewer} startup={startup} updatesTotal={updatesTotal} />
          {startup && (
            <div>
              <p className={cn(LABEL, "mb-3")}>Your folder</p>
              <StartupFolder startup={startup} href={null} index={0} className="w-full" />
              {startup.listed && (
                <p className="mt-4">
                  <Link href="/startups" className={cn(LINK, TOUCH_LINK, "text-sm font-medium")}>
                    See it in the catalogue
                  </Link>
                </p>
              )}
            </div>
          )}
        </>
      }
    />
  );
}
