import Link from "next/link";
import { FocusIntentLink } from "@/components/catalogue/focus-intent";
import { buttonClass } from "@/components/paper/button";
import { EmptyState } from "@/components/paper/empty";
import { Skeleton } from "@/components/paper/skeleton";
import { META, TABULAR } from "@/components/paper/tokens";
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

// The board's results: a results bar (the count, and Clear filters when filtered),
// the role cards (one column on phones, two from 1024px), or a designed empty,
// no-results or error state.

const GRID = "grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6";

const count = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "role" : "roles"}`;

/**
 * Always one row of the same height (the catalogue's results line), so
 * applying or clearing a filter never moves the cards, and loading, empty and
 * error states keep the same top edge. It always carries the count once roles
 * load, so it's never an empty band. A fixed height, not a minimum: Clear
 * filters grows to 44px on touch screens and may overhang into the padding.
 */
function ResultsBar({ children }: { children?: React.ReactNode }) {
  return <div className="flex h-10 items-center gap-x-2 border-b border-rule pb-2">{children}</div>;
}

function Count({ children }: { children: string }) {
  return (
    <p role="status" className={cn(META, TABULAR, "min-w-0 truncate")}>
      {children}
    </p>
  );
}

/** The roles for the URL's filters. Awaits search params and data: render inside <Suspense>. */
export async function RoleBoard({ searchParams }: { searchParams: Promise<RoleSearchParams> }) {
  const filters = parseRoleParams(await searchParams);
  const result = await getOpenRoles(filters);
  const filtered = hasRoleFilters(filters);

  if (!result.ok) {
    return (
      <div role="alert">
        <ResultsBar />
        <EmptyState
          art="folder"
          title="Couldn't load roles"
          message="Try again in a moment."
          className="border-t-0"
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
    return (
      <>
        <ResultsBar>{filtered && <Count>{count(0)}</Count>}</ResultsBar>
        {filtered ? (
          <EmptyState
            art="folder"
            title="No matches"
            message="Try a different title or fewer filters."
            className="border-t-0"
            action={
              <FocusIntentLink href={ROLES_PATH} focus="search" className={buttonClass({ variant: "secondary" })}>
                Clear filters
              </FocusIntentLink>
            }
          />
        ) : (
          <EmptyState
            art="folder"
            title="No open roles yet"
            message="Roles from listed startups will appear here."
            className="border-t-0"
            action={
              <Link href={CATALOGUE_PATH} className={buttonClass({ variant: "secondary" })}>
                Browse startups
              </Link>
            }
          />
        )}
      </>
    );
  }

  const capped = roles.length >= ROLE_BOARD_LIMIT;
  return (
    <>
      <ResultsBar>
        <Count>{capped ? `Newest ${count(roles.length)}` : count(roles.length)}</Count>
        {filtered && (
          <FocusIntentLink
            href={ROLES_PATH}
            focus="search"
            className={buttonClass({ variant: "quiet", size: "xs", className: "-mr-2.5 ml-auto shrink-0" })}
          >
            Clear filters
          </FocusIntentLink>
        )}
      </ResultsBar>
      <ul className={cn(GRID, "mt-6")}>
        {roles.map((role, index) => (
          <li key={role.id} className="min-w-0">
            <RoleCard role={role} preload={index < 2} />
          </li>
        ))}
      </ul>
    </>
  );
}

/** The board's loading state: the results bar and card-shaped placeholders (RoleCard's structure). */
export function RoleBoardSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading roles…</span>
      <ResultsBar />
      <ul aria-hidden="true" className={cn(GRID, "mt-6")}>
        {Array.from({ length: 4 }, (_, i) => (
          <li key={i} className="flex flex-col rounded-paper border border-rule-strong bg-paper-board p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <Skeleton radius="paper" className="size-10 shrink-0" />
              <div className="min-w-0 flex-1">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="mt-1 h-3 w-24" />
              </div>
            </div>
            <Skeleton className="mt-4 h-6 w-3/5" />
            <Skeleton className="mt-2 h-4 w-2/3" />
            {/* Phones usually wrap the facts onto a second line. */}
            <Skeleton className="mt-1 h-3 w-1/3 sm:hidden" />
            <div className="mt-auto pt-4">
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-rule pt-3">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-4 w-28" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
