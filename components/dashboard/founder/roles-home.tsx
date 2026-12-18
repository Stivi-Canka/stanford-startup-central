import { Suspense } from "react";
import { FounderProfileCard, loadFounderFrame, NoStartupYet } from "@/components/dashboard/founder/founder-home";
import { RolesPanel } from "@/components/dashboard/founder/roles";
import { founderTabs, FOUNDER_ROLES_PATH, LoadError } from "@/components/dashboard/founder/states";
import { DashboardWorkspace } from "@/components/dashboard/workspace";
import { FounderCofounderSection } from "@/components/matching/founder-cofounder-section";
import { H3 } from "@/components/paper/tokens";
import { getOwnFounderProfile, type Viewer } from "@/lib/auth";
import { ROLE_COLUMNS, type StartupRole } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";

// The founder dashboard's Roles tab (rendered inside <Suspense>): the team's
// roles, open first then newest, with how many applications each has, then
// cofounder matches for founders looking for one. Founders without a startup
// still get the cofounder section (students are shown them either way).

type TeamRoles =
  | { status: "ok"; roles: StartupRole[]; applicants: Record<string, number> }
  | { status: "error" };

/**
 * Every role of the team's startup (RLS: team members read their own, open or
 * closed) and applications per role, as exact head counts (one per role, in
 * parallel) so no count is capped by the API's row limit.
 */
async function loadTeamRoles(startupId: string): Promise<TeamRoles> {
  const supabase = await createClient();
  const roles = await supabase
    .from("startup_roles")
    .select(ROLE_COLUMNS)
    .eq("startup_id", startupId)
    .order("is_open", { ascending: false })
    .order("created_at", { ascending: false });
  if (roles.error) {
    console.error("Loading the team's roles failed:", roles.error.code, roles.error.message);
    return { status: "error" };
  }
  const list = roles.data ?? [];
  const counts = await Promise.all(
    list.map((role) =>
      supabase.from("role_applications").select("id", { count: "exact", head: true }).eq("role_id", role.id),
    ),
  );
  const failed = counts.find((c) => c.error)?.error;
  if (failed) {
    console.error("Counting the team's applications failed:", failed.code, failed.message);
    return { status: "error" };
  }
  const applicants: Record<string, number> = {};
  list.forEach((role, i) => {
    applicants[role.id] = counts[i].count ?? 0;
  });
  return { status: "ok", roles: list, applicants };
}

function CofounderMatchesSection({ viewer }: { viewer: Viewer }) {
  return (
    <section id="cofounders" aria-labelledby="cofounders-title" className="scroll-mt-6 border-t border-rule pt-10">
      <h2 id="cofounders-title" className={H3}>
        Cofounder matches
      </h2>
      <Suspense fallback={null}>
        <FounderCofounderSection viewer={viewer} />
      </Suspense>
    </section>
  );
}

export async function FounderRolesHome({ viewer }: { viewer: Viewer }) {
  const frame = await loadFounderFrame(viewer);
  if (frame.result.status === "error") return <LoadError what="your roles" retryHref={FOUNDER_ROLES_PATH} />;
  if (!frame.membership) {
    const profile = await getOwnFounderProfile(viewer.id);
    return (
      <DashboardWorkspace
        tabs={founderTabs("roles", { hasStartup: false })}
        tabsLabel="Dashboard sections"
        main={
          <div className="space-y-12">
            <NoStartupYet />
            <CofounderMatchesSection viewer={viewer} />
          </div>
        }
        aside={<FounderProfileCard viewer={viewer} profile={profile} startup={null} updatesTotal={0} />}
      />
    );
  }
  const team = await loadTeamRoles(frame.startup.id);
  return (
    <DashboardWorkspace
      tabs={founderTabs("roles", { updates: frame.updatesTotal, inbox: frame.inboxCount })}
      tabsLabel="Dashboard sections"
      main={
        <div className="space-y-12">
          {team.status === "error" ? (
            <LoadError what="your roles" retryHref={FOUNDER_ROLES_PATH} />
          ) : (
            <RolesPanel
              roles={team.roles}
              applicants={team.applicants}
              slug={frame.startup.slug}
              listed={frame.startup.listed}
            />
          )}
          <CofounderMatchesSection viewer={viewer} />
        </div>
      }
      aside={frame.aside}
    />
  );
}
