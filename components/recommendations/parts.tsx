import Link from "next/link";
import { FOLDER_GRID } from "@/components/dashboard/investor/states";
import { StartupFolder } from "@/components/paper/folder";
import { StartupMark } from "@/components/paper/mark";
import { LINK, META } from "@/components/paper/tokens";
import type { RecommendedRole, RecommendedStartup } from "@/lib/recommendations";
import { formatComp, formatEquity, roleAnchor, roleFacts } from "@/lib/roles";
import { startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";

// Pieces shared by the student and investor recommendations: compact role
// rows, folders with their reason underneath, and the one-line reason style
// (also used on cofounder suggestions). Plain markup, safe on server and client.

/** The one concise reason a person, role or startup is suggested ("Matches: Intern, Engineering"). */
export const REASON = "font-mono text-xs font-medium leading-4 text-gold-ink";

/** A sub-heading inside a recommendations section. */
export const SUBHEAD = "text-base font-semibold leading-6 text-ink";

/** Open roles as compact rows: logo, title (to the role on the dossier), startup, facts, pay, reason. */
export function RoleRows({ roles }: { roles: RecommendedRole[] }) {
  return (
    <ul className="divide-y divide-rule border-y border-rule">
      {roles.map((role) => {
        const startupName = role.startup.name.trim() || "A startup";
        const facts = roleFacts(role);
        const pay = [formatComp(role), formatEquity(role)].filter((x): x is string => Boolean(x));
        return (
          <li key={role.id} className="flex items-start gap-3 py-4">
            <StartupMark id={role.startup.id} name={startupName} logoPath={role.startup.logo_path} size={40} decorative />
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold leading-5">
                <Link
                  href={`${startupHref(role.startup.slug)}#${roleAnchor(role.id)}`}
                  className={cn(LINK, "[overflow-wrap:anywhere]")}
                >
                  {role.title}
                </Link>
              </p>
              <p className="mt-0.5 text-sm leading-5 text-ink-2 [overflow-wrap:anywhere]">{startupName}</p>
              {(facts.length > 0 || pay.length > 0) && (
                <p className={cn(META, "mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5")}>
                  {[...facts, ...pay].map((f) => (
                    <span key={f}>{f}</span>
                  ))}
                </p>
              )}
              {role.reason && <p className={cn(REASON, "mt-2")}>{role.reason}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Startups as catalogue folders, each with its reason underneath. */
export function FolderReasons({ items, nameAs = "h3" }: { items: RecommendedStartup[]; nameAs?: "h3" | "span" }) {
  return (
    <ul className={FOLDER_GRID}>
      {items.map(({ startup, reason }, i) => (
        <li key={startup.id} className="flex flex-col">
          <StartupFolder startup={startup} index={i} nameAs={nameAs} />
          {reason && <p className={cn(REASON, "mt-3")}>{reason}</p>}
        </li>
      ))}
    </ul>
  );
}
