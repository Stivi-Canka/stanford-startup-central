import "server-only";

import { getMembership } from "@/lib/auth";
import { listFollowedStartupIds } from "@/lib/follows-server";
import { reasonFrom } from "@/lib/matching";
import type { InvestorProfile, StudentProfile } from "@/lib/profiles";
import {
  INVESTOR_STAGE_TO_STARTUP_STAGES,
  isRoleType,
  roleAreaLabel,
  roleCommitmentLabel,
  roleLocationLabel,
  roleTypeLabel,
  type StartupRole,
} from "@/lib/roles";
import { STARTUP_FOLDER_COLUMNS, isSector, isStage, sectorLabel, stageLabel, type FolderStartup } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// Recommendations (Milestone 5): open roles and startups for a student, and
// startups for an investor, each with one concise reason ("Matches: Intern,
// Engineering"). Everything is computed here, in the viewer's own session:
// the inputs are their own profile (RLS: own row) and public data (open roles
// and listed startups), so no profile data leaves their session and nothing
// identifies another account. Call only inside <Suspense> (session client).

/** How many of each a student sees. */
const STUDENT_ROLES_MAX = 6;
const STUDENT_STARTUPS_MAX = 6;
/** How many startups an investor sees. */
const INVESTOR_STARTUPS_MAX = 12;
/** How many of the newest show before the profile says what to match on. */
const NEWEST_MAX = 4;
/** Candidates read before ranking (newest first). */
const CANDIDATES = 200;

export type RecommendedRole = Pick<
  StartupRole,
  | "id"
  | "title"
  | "type"
  | "area"
  | "location"
  | "commitment"
  | "comp_min"
  | "comp_max"
  | "comp_period"
  | "equity_min"
  | "equity_max"
  | "created_at"
> & {
  startup: { id: string; slug: string; name: string; logo_path: string | null };
  reason: string | null;
};

export type RecommendedStartup = { startup: FolderStartup; reason: string | null };

export type StudentRecommendations =
  | { status: "ok"; roles: RecommendedRole[]; startups: RecommendedStartup[]; hasInputs: boolean; wantsRoles: boolean }
  | { status: "error" };

export type InvestorRecommendations =
  | { status: "ok"; startups: RecommendedStartup[]; hasInputs: boolean }
  | { status: "error" };

const FOLDER_SELECT = STARTUP_FOLDER_COLUMNS;

/** Sector keys the database accepts (safe to put in a PostgREST filter). */
const cleanSectors = (values: readonly string[] | null | undefined) => [...new Set((values ?? []).filter(isSector))];

const overlap = (a: readonly string[], b: readonly string[]) => a.filter((x) => b.includes(x));

/** Newest first, as a tie-breaker. */
const newer = (a: string | null | undefined, b: string | null | undefined) => (b ?? "").localeCompare(a ?? "");

/**
 * What to leave out: the viewer's own team's startup (never recommended), and
 * the startups they already follow (left out of startup recommendations; their
 * roles still count). Null when the follows didn't load.
 */
async function exclusions(viewerId: string): Promise<{ ownTeam: string | null; followed: Set<string> } | null> {
  const [followed, membership] = await Promise.all([listFollowedStartupIds(viewerId), getMembership(viewerId)]);
  if (!followed.ok) return null;
  return { ownTeam: membership?.startupId ?? null, followed: new Set(followed.data) };
}

/** Leave out followed startups and the viewer's own team's. */
const notExcluded = (ex: { ownTeam: string | null; followed: Set<string> }) => (s: { id: string }) =>
  s.id !== ex.ownTeam && !ex.followed.has(s.id);

// ---------------------------------------------------------------------------
// Students
// ---------------------------------------------------------------------------

/**
 * Open roles (top 6) and listed startups (top 6) for a student, best first.
 * Roles score on type (opportunities), area (expertise), the startup's sectors
 * (preferred industries), location and commitment; a role needs a type, area
 * or sector match to count, so a shared location alone never recommends one.
 * Startups score on shared sectors, and on hiring when the student wants a role.
 * With nothing in the profile to match on (`hasInputs` false), the newest of
 * each, without a reason, so the tab is never a dead end.
 */
export async function recommendForStudent(viewerId: string, profile: StudentProfile): Promise<StudentRecommendations> {
  const wantedTypes = profile.opportunities.filter(isRoleType);
  const expertise = profile.expertise;
  const industries = cleanSectors(profile.preferred_industries);
  const wantsRoles = wantedTypes.length > 0;
  const hasInputs = wantsRoles || expertise.length > 0 || industries.length > 0;

  const startupFilters = [
    industries.length > 0 ? `sectors.ov.{${industries.join(",")}}` : null,
    wantsRoles ? "hiring.eq.true" : null,
  ].filter(Boolean);

  const supabase = await createClient();
  const [excluded, rolesRes, appliedRes, startupsRes] = await Promise.all([
    exclusions(viewerId),
    supabase
      .from("startup_roles")
      .select(
        "id, title, type, area, location, commitment, comp_min, comp_max, comp_period, equity_min, equity_max, created_at, startups!inner(id, slug, name, sectors, logo_path, listed)",
      )
      .eq("is_open", true)
      .eq("startups.listed", true)
      .order("created_at", { ascending: false })
      .limit(CANDIDATES),
    supabase.from("role_applications").select("role_id").eq("applicant_id", viewerId).limit(500),
    startupFilters.length > 0 || !hasInputs
      ? (startupFilters.length > 0
          ? supabase.from("startups").select(FOLDER_SELECT).eq("listed", true).or(startupFilters.join(","))
          : supabase.from("startups").select(FOLDER_SELECT).eq("listed", true)
        )
          .order("updated_at", { ascending: false })
          .limit(CANDIDATES)
      : Promise.resolve({ data: [] as (FolderStartup & { hiring: boolean })[], error: null }),
  ]);

  const failed = rolesRes.error ?? appliedRes.error ?? startupsRes.error;
  if (failed || !excluded) {
    if (failed) console.error("Loading recommendations failed:", failed.code, failed.message);
    return { status: "error" };
  }

  const applied = new Set((appliedRes.data ?? []).map((a) => a.role_id));
  const location = profile.work_location;
  const commitment = profile.availability_commitment;

  const roles = (rolesRes.data ?? [])
    .flatMap((r) => {
      const s = r.startups;
      // Never the viewer's own team's roles, nor roles they already applied to.
      if (!s || s.id === excluded.ownTeam || applied.has(r.id)) return [];
      const typeHit = wantedTypes.includes(r.type as (typeof wantedTypes)[number]);
      const areaHit = Boolean(r.area && expertise.includes(r.area));
      const sectors = overlap(cleanSectors(s.sectors), industries);
      if (hasInputs && !typeHit && !areaHit && sectors.length === 0) return [];
      const locationHit = Boolean(
        location && r.location && (r.location === location || r.location === "open" || location === "open"),
      );
      const commitmentHit = Boolean(commitment && r.commitment === commitment);
      const score =
        (typeHit ? 3 : 0) + (areaHit ? 2 : 0) + sectors.length + (locationHit ? 1 : 0) + (commitmentHit ? 1 : 0);
      const reason = reasonFrom([
        typeHit ? roleTypeLabel(r.type) : null,
        areaHit ? roleAreaLabel(r.area) : null,
        ...sectors.map(sectorLabel),
        locationHit && r.location !== "open" ? roleLocationLabel(r.location) : null,
        commitmentHit ? roleCommitmentLabel(r.commitment) : null,
      ]);
      return [
        {
          score,
          item: {
            id: r.id,
            title: r.title,
            type: r.type,
            area: r.area,
            location: r.location,
            commitment: r.commitment,
            comp_min: r.comp_min,
            comp_max: r.comp_max,
            comp_period: r.comp_period,
            equity_min: r.equity_min,
            equity_max: r.equity_max,
            created_at: r.created_at,
            startup: { id: s.id, slug: s.slug, name: s.name, logo_path: s.logo_path },
            reason,
          } satisfies RecommendedRole,
        },
      ];
    });

  const rankedRoles = roles
    .sort((a, b) => b.score - a.score || newer(a.item.created_at, b.item.created_at))
    .slice(0, hasInputs ? STUDENT_ROLES_MAX : NEWEST_MAX)
    .map(({ item }) => item);

  const startups = (startupsRes.data ?? [])
    .filter(notExcluded(excluded))
    .flatMap((s) => {
      const sectors = overlap(cleanSectors(s.sectors), industries);
      const hiringHit = wantsRoles && s.hiring === true;
      const score = 2 * sectors.length + (hiringHit ? 1 : 0);
      if (hasInputs && score === 0) return [];
      const reason = reasonFrom(sectors.map(sectorLabel)) ?? (hiringHit ? "Has open roles" : null);
      return [{ score, item: { startup: s, reason } satisfies RecommendedStartup }];
    })
    .sort((a, b) => b.score - a.score || newer(a.item.startup.updated_at, b.item.startup.updated_at))
    .slice(0, hasInputs ? STUDENT_STARTUPS_MAX : NEWEST_MAX)
    .map(({ item }) => item);

  return { status: "ok", roles: rankedRoles, startups, hasInputs, wantsRoles };
}

// ---------------------------------------------------------------------------
// Investors
// ---------------------------------------------------------------------------

/** Startup stages an investor's stage focus maps to. */
function focusStages(stageFocus: readonly string[]): string[] {
  return [...new Set(stageFocus.flatMap((s) => INVESTOR_STAGE_TO_STARTUP_STAGES[s] ?? []))].filter(isStage);
}

/**
 * Listed startups for an investor (top 12) they don't follow yet. With both an
 * industry and a stage focus, a startup must share a sector; a matching stage
 * only raises its score. With just one focus, that one alone decides. Ranked
 * by how much overlaps, then by recency. The investor's own team's startup is
 * left out. With no focus at all (`hasInputs` false), the newest listings.
 */
export async function recommendForInvestor(viewerId: string, profile: InvestorProfile): Promise<InvestorRecommendations> {
  const industries = cleanSectors(profile.industry_focus);
  const stages = focusStages(profile.stage_focus);
  const hasInputs = industries.length > 0 || stages.length > 0;
  const supabase = await createClient();
  let query = supabase.from("startups").select(FOLDER_SELECT).eq("listed", true);
  // A sector overlap is required whenever there is an industry focus; only a
  // stage focus on its own filters by stage.
  if (industries.length > 0) query = query.overlaps("sectors", industries);
  else if (stages.length > 0) query = query.in("stage", stages);
  const [excluded, res] = await Promise.all([
    exclusions(viewerId),
    query.order("updated_at", { ascending: false }).limit(CANDIDATES),
  ]);
  if (res.error || !excluded) {
    if (res.error) console.error("Loading recommendations failed:", res.error.code, res.error.message);
    return { status: "error" };
  }

  const startups = (res.data ?? [])
    .filter(notExcluded(excluded))
    .flatMap((s) => {
      const sectors = overlap(cleanSectors(s.sectors), industries);
      const stageHit = Boolean(s.stage && stages.includes(s.stage));
      // A sector match is required when the investor has an industry focus.
      if (industries.length > 0 && sectors.length === 0) return [];
      const score = sectors.length + (stageHit ? 1 : 0);
      if (hasInputs && score === 0) return [];
      const reason = reasonFrom([...sectors.map(sectorLabel), stageHit ? stageLabel(s.stage) : null]);
      return [{ score, item: { startup: s, reason } satisfies RecommendedStartup }];
    })
    .sort((a, b) => b.score - a.score || newer(a.item.startup.updated_at, b.item.startup.updated_at))
    .slice(0, hasInputs ? INVESTOR_STARTUPS_MAX : NEWEST_MAX)
    .map(({ item }) => item);

  return { status: "ok", startups, hasInputs };
}
