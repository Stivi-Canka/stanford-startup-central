// The open roles board (/roles): its URL parameters and links that keep them.
//   ?q=           a search in role titles (trimmed, at most ROLE_SEARCH_MAX characters)
//   ?type=        one of ROLE_TYPES        ?area=        one of ROLE_AREAS
//   ?location=    one of ROLE_LOCATIONS    ?commitment=  one of ROLE_COMMITMENTS
// Unknown values are ignored, never echoed into a query. No server-only
// imports: the filter bar (a client component) uses these too.

import { SEARCH_MAX, normalizeQuery } from "@/lib/catalogue";
import { isRoleArea, isRoleCommitment, isRoleLocation, isRoleType } from "@/lib/roles";

export const ROLES_PATH = "/roles";
/** Longest title search the board accepts, in characters (the catalogue's). */
export const ROLE_SEARCH_MAX = SEARCH_MAX;

export type RoleBoardFilters = {
  q: string;
  type: string | null;
  area: string | null;
  location: string | null;
  commitment: string | null;
};

export const DEFAULT_ROLE_FILTERS: RoleBoardFilters = { q: "", type: null, area: null, location: null, commitment: null };

export type RoleSearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Every board param, validated. Anything unknown or malformed falls back to the default. */
export function parseRoleParams(params: RoleSearchParams): RoleBoardFilters {
  const type = first(params.type);
  const area = first(params.area);
  const location = first(params.location);
  const commitment = first(params.commitment);
  return {
    q: normalizeQuery(first(params.q) ?? ""),
    type: isRoleType(type) ? type : null,
    area: isRoleArea(area) ? area : null,
    location: isRoleLocation(location) ? location : null,
    commitment: isRoleCommitment(commitment) ? commitment : null,
  };
}

export function hasRoleFilters(f: RoleBoardFilters): boolean {
  return Boolean(f.q || f.type || f.area || f.location || f.commitment);
}

/** A link to the board with `filters`, leaving out defaults so URLs stay short and shareable. */
export function rolesHref(filters: Partial<RoleBoardFilters>): string {
  const f = { ...DEFAULT_ROLE_FILTERS, ...filters };
  const params = new URLSearchParams();
  if (f.q) params.set("q", f.q);
  if (f.type) params.set("type", f.type);
  if (f.area) params.set("area", f.area);
  if (f.location) params.set("location", f.location);
  if (f.commitment) params.set("commitment", f.commitment);
  const query = params.toString();
  return query ? `${ROLES_PATH}?${query}` : ROLES_PATH;
}
