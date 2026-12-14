import Link from "next/link";
import { loadOwnStartup, loadOwnUpdates, type OwnStartup, type OwnUpdates } from "@/components/dashboard/founder/data";
import { FounderEditor } from "@/components/dashboard/founder/editor";
import { founderTabs, FOUNDER_UPDATES_PATH, LoadError } from "@/components/dashboard/founder/states";
import { maxFoundedYear } from "@/components/dashboard/founder/startup-model";
import { UpdatesSection } from "@/components/dashboard/founder/updates";
import { DashboardProfileCard, DashboardWorkspace } from "@/components/dashboard/workspace";
import { StartupFolder } from "@/components/paper/folder";
import { Meter } from "@/components/paper/meter";
import { LABEL, LINK, TOUCH_LINK } from "@/components/paper/tokens";
import { getOwnFounderProfile, type Viewer } from "@/lib/auth";
import { founderAffiliationLabel, founderRoleLabel, type FounderProfile } from "@/lib/profiles";
import { RECENT_UPDATE_DAYS, startupCompleteness, startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";

// The founder's dashboard views (rendered inside <Suspense>):
// - FounderHome (/dashboard): Startup tab (in-place dossier editor) + aside
//   with ProfileCard (personal profile + startup summary) and live StartupFolder.
// - FounderUpdatesHome (/dashboard/startup/updates): Updates tab (composer and
//   newest-first updates list) + the same persistent aside.
// Once the startup exists, the ProfileCard carries a listing checklist (Meter
// fed by startupCompleteness), and the Updates tab nudges quietly when the
// newest update is over 30 days old. Both read the clock, which is safe only
// after createClient() has awaited io() (loadOwnStartup does).

/** After this long without an update, the Updates tab suggests posting one (the checklist's window too). */
const STALE_UPDATE_MS = RECENT_UPDATE_DAYS * 24 * 60 * 60 * 1000;

/** The founder's listing checklist, for the ProfileCard's meter slot. */
function ListingMeter({
  startup,
  updatesTotal,
  latestUpdateAt,
  nowMs,
}: {
  startup: OwnStartup;
  updatesTotal: number;
  latestUpdateAt: string | null;
  nowMs: number;
}) {
  const { percent, completed, total, items } = startupCompleteness(startup, updatesTotal, latestUpdateAt, nowMs);
  const done = completed === total;
  return (
    <Meter
      value={percent}
      label="Listing completeness"
      compact
      summary={done ? "Listing complete" : `${completed} of ${total} complete`}
      items={items}
      hideCompleted={!done}
    />
  );
}

function FounderProfileCard({
  viewer,
  profile,
  startup,
  updatesTotal,
  meter,
}: {
  viewer: Viewer;
  profile: FounderProfile | null;
  startup: OwnStartup | null;
  updatesTotal: number;
  meter?: React.ReactNode;
}) {
  const personalRole = founderRoleLabel(profile?.founder_role);
  const affiliation = founderAffiliationLabel(profile?.stanford_affiliation);
  const personalSummary = [personalRole, affiliation].filter(Boolean).join(", ") || null;

  const meta = [
    personalSummary ? { label: "Profile", value: personalSummary } : null,
    startup
      ? { label: "Startup", value: startup.name.trim() || "Untitled startup" }
      : { label: "Startup", value: "Not listed yet" },
    startup
      ? { label: "Visibility", value: startup.listed ? "Listed in catalogue" : "Hidden" }
      : null,
    startup
      ? { label: "Updates", value: updatesTotal === 1 ? "1 update" : `${updatesTotal} updates` }
      : null,
  ].filter((row): row is { label: string; value: string } => row !== null);

  const profileHref = viewer.roles.length > 1 ? "/dashboard/profile?role=founder" : "/dashboard/profile";
  const links = startup
    ? [
        { href: profileHref, label: "Edit profile" },
        { href: startupHref(startup.slug), label: "Public dossier" },
        { href: "/dashboard/account", label: "Settings" },
      ]
    : [
        { href: profileHref, label: "Edit profile" },
        { href: "/dashboard/account", label: "Settings" },
      ];

  return <DashboardProfileCard viewer={viewer} meta={meta} meter={meter} links={links} />;
}

export async function FounderHome({ viewer }: { viewer: Viewer }) {
  const [result, founderProfile] = await Promise.all([
    loadOwnStartup(viewer.id),
    getOwnFounderProfile(viewer.id),
  ]);
  if (result.status === "error") return <LoadError what="your startup" retryHref="/dashboard" />;

  // loadOwnStartup went through createClient(), which awaited io(): reading the clock is fine here.
  const now = new Date();
  const maxYear = maxFoundedYear(now);

  if (result.status === "none") {
    return (
      <FounderEditor
        key="new"
        startup={null}
        updatesTotal={0}
        maxYear={maxYear}
        profileCard={<FounderProfileCard viewer={viewer} profile={founderProfile} startup={null} updatesTotal={0} />}
      />
    );
  }

  const { startup } = result;
  const own: OwnUpdates = await loadOwnUpdates(startup.id);
  const updatesTotal = own.status === "ok" ? own.total : 0;
  const latestUpdateAt = own.status === "ok" ? (own.updates[0]?.created_at ?? null) : null;

  return (
    // Keyed by the startup, never by updated_at: posting an update touches it,
    // and a remount would drop unsaved edits.
    <FounderEditor
      key={startup.id}
      startup={startup}
      updatesTotal={updatesTotal}
      maxYear={maxYear}
      profileCard={
        <FounderProfileCard
          viewer={viewer}
          profile={founderProfile}
          startup={startup}
          updatesTotal={updatesTotal}
          meter={
            own.status === "ok" && (
              <ListingMeter
                startup={startup}
                updatesTotal={updatesTotal}
                latestUpdateAt={latestUpdateAt}
                nowMs={now.getTime()}
              />
            )
          }
        />
      }
    />
  );
}

export async function FounderUpdatesHome({ viewer }: { viewer: Viewer }) {
  const [result, founderProfile] = await Promise.all([
    loadOwnStartup(viewer.id),
    getOwnFounderProfile(viewer.id),
  ]);
  if (result.status === "error") return <LoadError what="your updates" retryHref={FOUNDER_UPDATES_PATH} />;

  const startup = result.status === "ok" ? result.startup : null;
  const own: OwnUpdates = startup ? await loadOwnUpdates(startup.id) : { status: "ok", updates: [], total: 0 };
  const updates = own.status === "ok" ? own.updates : [];
  const updatesTotal = own.status === "ok" ? own.total : 0;
  const latestUpdateAt = updates[0]?.created_at ?? null;
  // loadOwnStartup went through createClient(), which awaited io(): reading the clock is fine here.
  const nowMs = Date.now();
  const staleSince =
    latestUpdateAt && nowMs - new Date(latestUpdateAt).getTime() > STALE_UPDATE_MS ? latestUpdateAt : null;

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
          staleSince={staleSince}
        />
      }
      aside={
        <>
          <FounderProfileCard
            viewer={viewer}
            profile={founderProfile}
            startup={startup}
            updatesTotal={updatesTotal}
            meter={
              startup &&
              own.status === "ok" && (
                <ListingMeter startup={startup} updatesTotal={updatesTotal} latestUpdateAt={latestUpdateAt} nowMs={nowMs} />
              )
            }
          />
          {startup && (
            <div>
              <p className={cn(LABEL, "mb-3")}>Your folder</p>
              <StartupFolder startup={startup} href={null} index={0} nameAs="span" className="w-full" />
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
