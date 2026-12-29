import Link from "next/link";
import { Suspense } from "react";
import { loadOwnStartup, loadOwnUpdates, type OwnStartup, type OwnUpdates } from "@/components/dashboard/founder/data";
import { FounderEditor } from "@/components/dashboard/founder/editor";
import { ApplicationsPanel } from "@/components/dashboard/founder/applications";
import { loadApplications } from "@/components/dashboard/founder/applications-data";
import { followerCount, inboxCount as loadInboxCount, loadInbox, loadTeam } from "@/components/dashboard/founder/connect-data";
import { InboxPanel } from "@/components/dashboard/founder/inbox";
import {
  founderTabs,
  FOUNDER_INBOX_PATH,
  FOUNDER_ROLES_PATH,
  FOUNDER_TEAM_PATH,
  FOUNDER_UPDATES_PATH,
  LoadError,
  NoStartupYet,
  type FounderTab,
} from "@/components/dashboard/founder/states";
import { TeamPanel } from "@/components/dashboard/founder/team";
import { maxFoundedYear } from "@/components/dashboard/founder/startup-model";
import { UpdatesSection } from "@/components/dashboard/founder/updates";
import { DashboardProfileCard, DashboardWorkspace } from "@/components/dashboard/workspace";
import { MyEventApplications } from "@/components/events/my-event-applications";
import { StartupFolder } from "@/components/paper/folder";
import { Meter } from "@/components/paper/meter";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { H3, LABEL, LINK, TOUCH_LINK } from "@/components/paper/tokens";
import { getMembership, getOwnFounderProfile, type Viewer } from "@/lib/auth";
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
      summary={done ? undefined : `${completed} of ${total}`}
      items={items}
      hideCompleted={!done}
    />
  );
}

export function FounderProfileCard({
  viewer,
  profile,
  startup,
  followers,
  meter,
}: {
  viewer: Viewer;
  profile: FounderProfile | null;
  startup: OwnStartup | null;
  /** How many accounts follow the startup (a number only; never who). */
  followers?: number | null;
  meter?: React.ReactNode;
}) {
  const personalRole = founderRoleLabel(profile?.founder_role);
  const affiliation = founderAffiliationLabel(profile?.stanford_affiliation);
  const personalSummary = [personalRole, affiliation].filter(Boolean).join(", ") || null;

  // Only what the card adds: the masthead already names the startup and its
  // visibility, and the Updates tab carries the update count.
  const meta = [
    personalSummary ? { label: "Profile", value: personalSummary } : null,
    startup && typeof followers === "number" ? { label: "Followers", value: followers.toLocaleString("en-US") } : null,
  ].filter((row): row is { label: string; value: string } => row !== null);

  const profileHref = viewer.roles.length > 1 ? "/dashboard/profile?role=founder" : "/dashboard/profile";
  const links = startup
    ? [
        { href: profileHref, label: "Edit profile" },
        { href: startupHref(startup.slug), label: startup.listed ? "Public dossier" : "Preview dossier" },
        { href: "/dashboard/account", label: "Settings" },
      ]
    : [
        { href: profileHref, label: "Edit profile" },
        { href: "/dashboard/account", label: "Settings" },
      ];

  return <DashboardProfileCard viewer={viewer} meta={meta} meter={meter} links={links} />;
}

/** The dashboard frame round a tab with nothing to show, so the other tabs stay in reach. */
function FounderFrame({
  viewer,
  profile,
  current,
  hasStartup,
  children,
}: {
  viewer: Viewer;
  profile: FounderProfile | null;
  current: FounderTab;
  hasStartup: boolean;
  children: React.ReactNode;
}) {
  return (
    <DashboardWorkspace
      tabs={founderTabs(current, { hasStartup })}
      tabsLabel="Dashboard sections"
      main={children}
      aside={<FounderProfileCard viewer={viewer} profile={profile} startup={null} />}
    />
  );
}

export async function FounderHome({ viewer }: { viewer: Viewer }) {
  const [result, founderProfile] = await Promise.all([
    loadOwnStartup(viewer.id),
    getOwnFounderProfile(viewer.id),
  ]);
  if (result.status === "error") {
    return (
      <FounderFrame viewer={viewer} profile={founderProfile} current="startup" hasStartup>
        <LoadError what="your startup" retryHref="/dashboard" />
      </FounderFrame>
    );
  }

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
        profileCard={<FounderProfileCard viewer={viewer} profile={founderProfile} startup={null} />}
      />
    );
  }

  const { startup } = result;
  const [own, inboxCount, followers, membership] = await Promise.all([
    loadOwnUpdates(startup.id),
    loadInboxCount(startup.id),
    followerCount(startup.id),
    getMembership(viewer.id),
  ]);
  const updatesTotal = own.status === "ok" ? own.total : 0;
  const latestUpdateAt = own.status === "ok" ? (own.updates[0]?.created_at ?? null) : null;

  return (
    // Keyed by the startup, never by updated_at: posting an update touches it,
    // and a remount would drop unsaved edits.
    <FounderEditor
      key={startup.id}
      startup={startup}
      updatesTotal={updatesTotal}
      inboxCount={inboxCount}
      isOwner={membership?.role === "owner"}
      maxYear={maxYear}
      profileCard={
        <FounderProfileCard
          viewer={viewer}
          profile={founderProfile}
          startup={startup}
          followers={followers}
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
  if (result.status === "error") {
    return (
      <FounderFrame viewer={viewer} profile={founderProfile} current="updates" hasStartup>
        <LoadError what="your updates" retryHref={FOUNDER_UPDATES_PATH} />
      </FounderFrame>
    );
  }

  const startup = result.status === "ok" ? result.startup : null;
  const [own, inboxCount, followers]: [OwnUpdates, number, number | null] = startup
    ? await Promise.all([loadOwnUpdates(startup.id), loadInboxCount(startup.id), followerCount(startup.id)])
    : [{ status: "ok", updates: [], total: 0 }, 0, null];
  const updates = own.status === "ok" ? own.updates : [];
  const updatesTotal = own.status === "ok" ? own.total : 0;
  const latestUpdateAt = updates[0]?.created_at ?? null;
  // loadOwnStartup went through createClient(), which awaited io(): reading the clock is fine here.
  const nowMs = Date.now();
  const staleSince =
    latestUpdateAt && nowMs - new Date(latestUpdateAt).getTime() > STALE_UPDATE_MS ? latestUpdateAt : null;

  return (
    <DashboardWorkspace
      tabs={founderTabs("updates", { updates: updatesTotal, inbox: inboxCount, hasStartup: Boolean(startup) })}
      tabsLabel="Dashboard sections"
      asideSticky={false}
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
            followers={followers}
            meter={
              startup &&
              own.status === "ok" && (
                <ListingMeter startup={startup} updatesTotal={updatesTotal} latestUpdateAt={latestUpdateAt} nowMs={nowMs} />
              )
            }
          />
          {startup && (
            <div className="lg:sticky lg:top-6">
              <p className={cn(LABEL, "mb-3")}>Your folder</p>
              {/* h-auto: the stretched aside gives this block a definite height, which the folder's h-full would fill. */}
              <StartupFolder startup={startup} href={null} index={0} nameAs="span" className="h-auto w-full" />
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

/** What a tab shows when loadFounderFrame has no startup to work with: an error, or none yet. */
function WithoutStartup({
  viewer,
  frame,
  current,
  what,
  retryHref,
}: {
  viewer: Viewer;
  frame: { result: { status: string }; founderProfile: FounderProfile | null };
  current: FounderTab;
  what: string;
  retryHref: string;
}) {
  const failed = frame.result.status === "error";
  return (
    <FounderFrame viewer={viewer} profile={frame.founderProfile} current={current} hasStartup={failed}>
      {failed ? <LoadError what={what} retryHref={retryHref} /> : <NoStartupYet />}
    </FounderFrame>
  );
}

/** Shared loader for the Team, Roles and Inbox tabs: the startup, counts and the aside. */
export async function loadFounderFrame(viewer: Viewer) {
  const [result, founderProfile, membership] = await Promise.all([
    loadOwnStartup(viewer.id),
    getOwnFounderProfile(viewer.id),
    getMembership(viewer.id),
  ]);
  if (result.status !== "ok" || !membership) return { result, founderProfile, membership: null } as const;
  const { startup } = result;
  const [own, inboxCount, followers] = await Promise.all([
    loadOwnUpdates(startup.id),
    loadInboxCount(startup.id),
    followerCount(startup.id),
  ]);
  const updatesTotal = own.status === "ok" ? own.total : 0;
  const aside = (
    <FounderProfileCard
      viewer={viewer}
      profile={founderProfile}
      startup={startup}
      followers={followers}
    />
  );
  return { result, membership, startup, updatesTotal, inboxCount, aside } as const;
}

export async function FounderTeamHome({ viewer }: { viewer: Viewer }) {
  const frame = await loadFounderFrame(viewer);
  if (!frame.membership) {
    return <WithoutStartup viewer={viewer} frame={frame} current="team" what="your team" retryHref={FOUNDER_TEAM_PATH} />;
  }
  const isOwner = frame.membership.role === "owner";
  const team = await loadTeam(frame.startup.id, isOwner);
  return (
    <DashboardWorkspace
      tabs={founderTabs("team", { updates: frame.updatesTotal, inbox: frame.inboxCount })}
      tabsLabel="Dashboard sections"
      main={
        team.status === "error" ? (
          <LoadError what="your team" retryHref={FOUNDER_TEAM_PATH} />
        ) : (
          <TeamPanel members={team.members} invites={team.invites} viewerId={viewer.id} isOwner={isOwner} />
        )
      }
      aside={frame.aside}
    />
  );
}

export async function FounderInboxHome({ viewer }: { viewer: Viewer }) {
  const frame = await loadFounderFrame(viewer);
  if (!frame.membership) {
    return <WithoutStartup viewer={viewer} frame={frame} current="inbox" what="your inbox" retryHref={FOUNDER_INBOX_PATH} />;
  }
  const [applications, inbox] = await Promise.all([loadApplications(frame.startup.id), loadInbox(frame.startup.id)]);
  const { startup } = frame;
  const noApplications = applications.status === "ok" && applications.applications.length === 0;
  const noIntros = inbox.status === "ok" && inbox.requests.length === 0;
  const applicationsSection =
    applications.status === "error" ? (
      <LoadError what="your applications" retryHref={FOUNDER_INBOX_PATH} />
    ) : (
      <ApplicationsPanel applications={applications.applications} hiring={startup.hiring} />
    );
  const introsSection = (
    <section aria-labelledby="inbox-intros-title">
      <h2 id="inbox-intros-title" className={H3}>
        Intro requests
      </h2>
      {inbox.status === "error" ? (
        <div className="mt-6">
          <LoadError what="your intro requests" retryHref={FOUNDER_INBOX_PATH} />
        </div>
      ) : (
        <InboxPanel requests={inbox.requests} />
      )}
    </section>
  );
  // Whichever section has something to answer comes first.
  const introsFirst = noApplications && !noIntros;
  return (
    <DashboardWorkspace
      tabs={founderTabs("inbox", { updates: frame.updatesTotal, inbox: frame.inboxCount })}
      tabsLabel="Dashboard sections"
      main={
        <div className="space-y-12">
          {noApplications && noIntros ? (
            <EmptyInbox startup={startup} />
          ) : (
            <>
              {introsFirst ? introsSection : applicationsSection}
              <div className="border-t border-rule pt-10">{introsFirst ? applicationsSection : introsSection}</div>
            </>
          )}
          {/* Last, so it never pushes the sections down as it streams in. */}
          <Suspense fallback={null}>
            <MyEventApplications viewerId={viewer.id} />
          </Suspense>
        </div>
      }
      aside={frame.aside}
    />
  );
}

/** Nothing has arrived: say what lands here, and what brings it in next. */
function EmptyInbox({ startup }: { startup: OwnStartup }) {
  const next = !startup.listed
    ? { message: "List your startup so people can reach you.", href: "/dashboard", label: "Go to your listing" }
    : !startup.hiring
      ? { message: "Applications and intro requests land here. An open role brings in students.", href: FOUNDER_ROLES_PATH, label: "Add a role" }
      : { message: "Applications and intro requests land here. An update keeps followers interested.", href: FOUNDER_UPDATES_PATH, label: "Post an update" };
  return (
    <EmptyState
      title="Nothing yet"
      message={next.message}
      action={
        <Link href={next.href} className={buttonClass()}>
          {next.label}
        </Link>
      }
    />
  );
}
