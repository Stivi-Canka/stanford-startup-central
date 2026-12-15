import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { Skeleton } from "@/components/paper/skeleton";
import { LINK, META, TOUCH_LINK } from "@/components/paper/tokens";
import {
  ROLES_PATH,
  hasRoleFilters,
  parseRoleParams,
  rolesHref,
  type RoleSearchParams,
} from "@/components/roles/board-params";
import { RoleCard } from "@/components/roles/role-card";
import { CATALOGUE_PATH } from "@/lib/catalogue";
import { ROLE_BOARD_LIMIT, getOpenRoles } from "@/lib/roles-data";
import { cn } from "@/lib/utils";

// The board's results: a count line when filtered, the role cards (one column
// on phones, two from 1024px), or a designed empty, no-results or error state.

const GRID = "grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6";

const count = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "role" : "roles"}`;

/** The roles for the URL's filters. Awaits search params and data: render inside <Suspense>. */
export async function RoleBoard({ searchParams }: { searchParams: Promise<RoleSearchParams> }) {
  const filters = parseRoleParams(await searchParams);
  const result = await getOpenRoles(filters);
  const filtered = hasRoleFilters(filters);

  if (!result.ok) {
    return (
      <div role="alert">
        <EmptyState
          art="folder"
          message="Couldn't load roles."
          action={
            // A plain link: a full reload retries the query.
            <a href={rolesHref(filters)} className={buttonClass({ variant: "secondary" })}>
              Try again
            </a>
          }
        />
      </div>
    );
  }

  const { roles } = result;
  if (roles.length === 0) {
    return filtered ? (
      <EmptyState
        art="folder"
        title="No matching roles"
        message="Try a different title or clear your filters."
        action={
          <Link href={ROLES_PATH} className={buttonClass({ variant: "secondary" })}>
            Clear filters
          </Link>
        }
      />
    ) : (
      <EmptyState
        art="folder"
        title="No open roles yet"
        message="When startups from the community post roles, they show up here."
        action={
          <Link href={CATALOGUE_PATH} className={buttonClass({ variant: "secondary" })}>
            Browse startups
          </Link>
        }
      />
    );
  }

  const capped = roles.length >= ROLE_BOARD_LIMIT;
  return (
    <>
      {(filtered || capped) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 sm:mb-5">
          <p role="status" className={cn(META, "text-[13px] leading-5")}>
            {capped ? `Showing the newest ${count(roles.length)}` : `Showing ${count(roles.length)}`}
          </p>
          {filtered && (
            <Link href={ROLES_PATH} scroll={false} className={cn(LINK, TOUCH_LINK, "text-sm leading-5")}>
              Clear filters
            </Link>
          )}
        </div>
      )}
      <ul className={GRID}>
        {roles.map((role, index) => (
          <li key={role.id} className="min-w-0">
            <RoleCard role={role} preload={index < 2} />
          </li>
        ))}
      </ul>
    </>
  );
}

/** The board's loading state: the same grid of card-sized placeholders. */
export function RoleBoardSkeleton() {
  return (
    <div role="status" aria-label="Loading roles">
      <ul aria-hidden="true" className={GRID}>
        {Array.from({ length: 4 }, (_, i) => (
          <li key={i} className="h-[196px] rounded-paper border border-rule bg-paper-board p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <Skeleton radius="paper" className="size-10" />
              <Skeleton className="h-4 w-32" />
            </div>
            <Skeleton className="mt-5 h-5 w-3/5" />
            <Skeleton className="mt-3 h-3.5 w-4/5" />
            <Skeleton className="mt-12 h-3 w-24" />
          </li>
        ))}
      </ul>
    </div>
  );
}
