import Link from "next/link";
import { Fragment } from "react";
import { FOLDER_GRID, FOLDER_ITEM, FOLDER_ROWS } from "@/components/dashboard/investor/states";
import { StartupFolder } from "@/components/paper/folder";
import { StartupMark } from "@/components/paper/mark";
import { FOCUS_WITHIN, LABEL, SMALL, TABULAR } from "@/components/paper/tokens";
import type { RecommendedRole, RecommendedStartup } from "@/lib/recommendations";
import { formatComp, formatEquity, roleAnchor, roleFacts } from "@/lib/roles";
import { startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";

// Pieces shared by the student and investor recommendations: compact role
// rows, folders with their reason underneath, and the one-line reason style
// (also used on cofounder suggestions). Plain markup, safe on server and client.

/** The one concise reason a person, role or startup is suggested ("Matches: Intern, Engineering"): one mono gold-ink line (DESIGN.md §6.6). */
export const REASON = cn(LABEL, "text-gold-ink");

/** A sub-heading inside a recommendations section: a clear step under its H3. */
export const SUBHEAD = cn(SMALL, "font-semibold text-ink-2");

/**
 * Open roles as compact rows, in the role cards' voice (DESIGN.md §6.9a): logo,
 * title (one stretched link to the role on the dossier), startup, one quiet
 * mono facts line, pay and equity, then the reason.
 */
export function RoleRows({ roles }: { roles: RecommendedRole[] }) {
  return (
    <ul className="divide-y divide-rule border-y border-rule">
      {roles.map((role) => {
        const startupName = role.startup.name.trim() || "A startup";
        const facts = roleFacts(role);
        const pay = [formatComp(role), formatEquity(role)].filter((x): x is string => Boolean(x));
        return (
          <li key={role.id} className={cn("group relative flex items-start gap-3 rounded-paper py-4", FOCUS_WITHIN)}>
            <StartupMark id={role.startup.id} name={startupName} logoPath={role.startup.logo_path} size={40} decorative />
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold leading-5 text-ink">
                <Link
                  href={`${startupHref(role.startup.slug)}#${roleAnchor(role.id)}`}
                  className="decoration-gold-ink decoration-1 underline-offset-[3px] [overflow-wrap:anywhere] after:absolute after:inset-0 after:rounded-paper focus-visible:outline-none group-hover:underline"
                >
                  {role.title}
                  <span className="sr-only"> at {startupName}</span>
                </Link>
              </p>
              <p className="mt-0.5 text-sm leading-5 text-ink-2 [overflow-wrap:anywhere]">{startupName}</p>
              {/* Lines break only between facts, never after a dot. */}
              {facts.length > 0 && (
                <p className={cn(LABEL, "mt-1.5 text-ink-3")}>
                  {facts.map((fact, i) => (
                    <Fragment key={`${i}-${fact}`}>
                      {i > 0 && " "}
                      <span className="whitespace-nowrap">
                        {i > 0 && "· "}
                        {fact}
                      </span>
                    </Fragment>
                  ))}
                </p>
              )}
              {pay.length > 0 && <p className={cn(LABEL, TABULAR, "mt-1 text-ink-2")}>{pay.join(" · ")}</p>}
              {role.reason && <p className={cn(REASON, "mt-2")}>{role.reason}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Startups as catalogue folders, each with its reason underneath. Covers in a row start on one line. */
export function FolderReasons({ items, nameAs = "h3" }: { items: RecommendedStartup[]; nameAs?: "h3" | "span" }) {
  return (
    <ul className={FOLDER_GRID}>
      {items.map(({ startup, reason }, i) => (
        <li key={startup.id} className={FOLDER_ITEM}>
          <StartupFolder startup={startup} index={i} nameAs={nameAs} className={FOLDER_ROWS} />
          <div>{reason && <p className={cn(REASON, "mt-3")}>{reason}</p>}</div>
        </li>
      ))}
    </ul>
  );
}
