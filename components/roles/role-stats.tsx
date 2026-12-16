import { MASTHEAD_CONTEXT, TABULAR } from "@/components/paper/tokens";
import { DEFAULT_ROLE_FILTERS } from "@/components/roles/board-params";
import { ROLE_BOARD_LIMIT, getOpenRoles } from "@/lib/roles-data";
import { cn } from "@/lib/utils";

// The board's masthead context line (Schibsted MASTHEAD_CONTEXT, never mono):
// at most two facts, each saying what it counts. Reads the cached unfiltered
// board, so it counts only what everyone can see.

const LINE = cn("inline-flex flex-wrap items-center gap-x-2 gap-y-1", MASTHEAD_CONTEXT, TABULAR);

const count = (n: number, one: string, many: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/** Reads the database (cached): render inside <Suspense> with <RoleStatsFallback />. */
export async function RoleStats() {
  const result = await getOpenRoles(DEFAULT_ROLE_FILTERS);
  if (!result.ok || result.roles.length === 0) {
    return <span className={LINE}>Roles at Stanford Founders Club startups</span>;
  }
  const roles = result.roles.length;
  // At the cap the list isn't every role, so it can't count the startups either.
  if (roles >= ROLE_BOARD_LIMIT) return <span className={LINE}>{ROLE_BOARD_LIMIT}+ open roles</span>;
  const startups = new Set(result.roles.map((r) => r.startup_id)).size;
  return (
    <span className={LINE}>
      <span>{count(roles, "open role", "open roles")}</span>
      <span aria-hidden="true" className="text-paper-board/60">
        ·
      </span>
      <span>{count(startups, "startup hiring", "startups hiring")}</span>
    </span>
  );
}

export function RoleStatsFallback() {
  return (
    <span aria-hidden="true" className="invisible inline-block">
      <span className={LINE}>0 open roles</span>
    </span>
  );
}
