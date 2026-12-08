import Link from "next/link";
import { Eye, EyeOff, FilePenLine, FolderOpen, Image as ImageIcon, List, PenLine, UserRound } from "lucide-react";
import { APP_BUTTON, APP_LINK, AppPageHeader, AppSection, StatusLine, Tile, TileGrid } from "@/components/app/ui";
import { CreateStartupFlow } from "@/components/dashboard/founder/create-startup-flow";
import { loadOwnStartup, type OwnStartup } from "@/components/dashboard/founder/data";
import { LoadError } from "@/components/dashboard/founder/states";
import { detailsFilled, maxFoundedYear } from "@/components/dashboard/founder/startup-model";
import { excerpt } from "@/components/dashboard/founder/update-model";
import type { Viewer } from "@/lib/auth";
import { formatDate, startupHref } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";
import { UPDATE_PUBLIC_COLUMNS, type PublicUpdate } from "@/lib/updates";

// The founder's dashboard home (rendered by /dashboard for founder accounts,
// inside its <Suspense>). Without a startup yet, it opens on the guided
// "Create your startup" flow. Otherwise: the startup's name and address, a
// grid of action tiles with a status from real data, and the latest updates.

/** The founder's dashboard home: the tile grid, or the guided "Create your startup" flow. */
export async function FounderHome({ viewer }: { viewer: Viewer }) {
  const result = await loadOwnStartup(viewer.id);

  if (result.status === "error") {
    return (
      <>
        <AppPageHeader trail={[{ label: "dashboard" }]} title="Your startup" />
        <LoadError what="your startup" retryHref="/dashboard" />
      </>
    );
  }

  if (result.status === "none") {
    // loadOwnStartup went through createClient(), which awaited io(): reading the clock is fine here.
    const maxYear = maxFoundedYear(new Date());
    return (
      <>
        <AppPageHeader
          trail={[{ label: "dashboard" }]}
          title="Create your startup"
          description="Three short steps. Only the name and one-liner are required, and you can change everything later."
        />
        <div className="mt-10">
          <CreateStartupFlow maxYear={maxYear} />
        </div>
      </>
    );
  }

  return <StartupHome viewer={viewer} startup={result.startup} />;
}

async function loadLatestUpdates(startupId: string) {
  const supabase = await createClient();
  const { data, error, count } = await supabase
    .from("startup_updates")
    .select(UPDATE_PUBLIC_COLUMNS, { count: "exact" })
    .eq("startup_id", startupId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(3);
  if (error) {
    console.error("Loading the latest updates failed:", error.code, error.message);
    return { updates: [] as PublicUpdate[], count: 0, failed: true };
  }
  return { updates: data, count: count ?? data.length, failed: false };
}

async function StartupHome({ viewer, startup }: { viewer: Viewer; startup: OwnStartup }) {
  const { updates, count, failed } = await loadLatestUpdates(startup.id);
  const href = startupHref(startup.slug);
  const details = detailsFilled(startup);
  const latest = updates[0];

  return (
    <>
      <AppPageHeader
        trail={[{ label: "dashboard" }]}
        title={startup.name}
        description={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link href={href} className={`${APP_LINK} font-mono text-xs`}>
              {href}
            </Link>
            <StatusLine on={startup.listed}>{startup.listed ? "Listed" : "Unlisted: only you can see it"}</StatusLine>
          </span>
        }
      />

      <TileGrid label="Manage your startup" className="mt-10">
        <Tile
          href="/dashboard/startup/updates/new"
          icon={PenLine}
          label="Post an update"
          status={latest ? `Last posted ${formatDate(latest.created_at)}` : failed ? "Couldn't load updates" : "Nothing posted yet"}
          statusOn={Boolean(latest)}
        />
        <Tile
          href="/dashboard/startup/updates"
          icon={List}
          label="Updates"
          status={failed ? "Couldn't load updates" : count === 0 ? "No updates yet" : `${count} ${count === 1 ? "update" : "updates"}`}
          statusOn={count > 0}
        />
        <Tile
          href="/dashboard/startup/edit"
          icon={FilePenLine}
          label="Edit startup"
          status={details.filled === details.total ? "All details added" : `${details.filled} of ${details.total} details added`}
          statusOn={details.filled === details.total}
        />
        <Tile
          href="/dashboard/startup/logo"
          icon={ImageIcon}
          label="Logo"
          status={startup.logo_path ? "Logo uploaded" : "Using the generated emblem"}
          statusOn={Boolean(startup.logo_path)}
        />
        <Tile
          href="/dashboard/startup/visibility"
          icon={startup.listed ? Eye : EyeOff}
          label="Visibility"
          status={startup.listed ? "Listed" : "Unlisted"}
          statusOn={startup.listed}
        />
        <Tile
          href={href}
          icon={FolderOpen}
          label="View public dossier"
          status={startup.listed ? "As visitors see it" : "Unlisted: only you can see it"}
          statusOn={startup.listed}
        />
        {/* Named like the page it opens (workstream B's /dashboard/account, titled "Settings"). */}
        <Tile
          href="/dashboard/account"
          icon={UserRound}
          label="Settings"
          status={<span className="min-w-0 truncate">{viewer.email ?? "Founder account"}</span>}
        />
        {/* Fill out the last row of the grid (7 tiles: one spare cell at 2 columns, two at 3). */}
        <li aria-hidden="true" className="hidden bg-app-surface min-[420px]:block" />
        <li aria-hidden="true" className="hidden bg-app-surface lg:block" />
      </TileGrid>

      <AppSection
        id="latest-updates"
        title="Latest updates"
        meta={
          count > 0 ? (
            <Link href="/dashboard/startup/updates" className={APP_LINK}>
              All {count} {count === 1 ? "update" : "updates"}
            </Link>
          ) : undefined
        }
        className="mt-12"
      >
        {failed ? (
          <p className="text-sm text-app-muted">Couldn&apos;t load your updates. Reload the page to try again.</p>
        ) : updates.length === 0 ? (
          <div className="grid justify-items-start gap-4">
            <p className="text-sm text-app-muted">
              No updates yet. Your first one tells followers what you&apos;re working on.
            </p>
            <Link href="/dashboard/startup/updates/new" className={APP_BUTTON.secondary}>
              Post your first update
            </Link>
          </div>
        ) : (
          <ol className="-my-4 divide-y divide-app-line">
            {updates.map((u) => (
              <li key={u.id} className="grid gap-1 py-4 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-4">
                <time dateTime={u.created_at} className="pt-0.5 font-mono text-xs text-app-faint">
                  {formatDate(u.created_at)}
                </time>
                <div className="min-w-0">
                  <h3 className="break-words text-[15px] font-medium text-app-text">{u.title}</h3>
                  <p className="mt-1 break-words text-sm text-app-muted">{excerpt(u.body, 160)}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </AppSection>
    </>
  );
}
