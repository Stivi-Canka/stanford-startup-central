import Link from "next/link";
import { StartupMark } from "@/components/paper/mark";
import { StatusTag } from "@/components/paper/marks";
import { RelativeTime } from "@/components/paper/relative-time";
import { FOCUS, H3, LABEL, META, TABULAR } from "@/components/paper/tokens";
import type { BoardRole } from "@/lib/roles-data";
import { formatComp, formatEquity, roleAnchor, roleFacts } from "@/lib/roles";
import { isSector, sectorLabel, startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";

/** Where a role card leads: the role on its startup's dossier. */
export const roleHref = (slug: string, roleId: string) => `${startupHref(slug)}#${roleAnchor(roleId)}`;

/**
 * One open role on the board (DESIGN.md §6.9a): startup mark and name,
 * Schibsted H3 role title (single stretched card link), compact StatusTag
 * metadata, mono pay/equity, and relative posted date.
 */
export function RoleCard({ role, preload = false }: { role: BoardRole; preload?: boolean }) {
  const { startup } = role;
  const name = startup.name.trim() || "Untitled startup";
  const facts = roleFacts(role);
  const comp = formatComp(role);
  const equity = formatEquity(role);
  const sectors = startup.sectors.filter(isSector).map(sectorLabel);

  return (
    <article className="group relative flex h-full flex-col rounded-paper border border-rule-strong bg-paper-board p-4 transition-colors duration-120 ease-out hover:border-ink sm:p-5">
      <div className="flex items-center gap-3">
        <StartupMark id={role.startup_id} name={name} logoPath={startup.logo_path} size={40} decorative preload={preload} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-sans text-sm font-semibold leading-5 text-ink">{name}</p>
          {sectors.length > 0 && <p className={cn(META, "truncate")}>{sectors.join(", ")}</p>}
        </div>
      </div>

      <h2 className={cn(H3, "mt-4 font-bold [overflow-wrap:anywhere]")}>
        <Link
          href={roleHref(startup.slug, role.id)}
          className={cn(
            "rounded-paper underline decoration-transparent underline-offset-[3px] transition-colors duration-120 ease-out after:absolute after:inset-0 after:rounded-paper group-hover:decoration-rule-strong",
            FOCUS,
          )}
        >
          {role.title}
          <span className="sr-only"> at {name}</span>
        </Link>
      </h2>
      {facts.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {facts.map((fact) => (
            <StatusTag key={fact} tone="default">
              {fact}
            </StatusTag>
          ))}
        </div>
      )}

      <div className="mt-auto pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-rule pt-3">
          {comp || equity ? (
            <p className={cn(LABEL, TABULAR, "text-ink")}>{[comp, equity].filter(Boolean).join(" · ")}</p>
          ) : (
            <span />
          )}
          <RelativeTime date={role.created_at} prefix="Posted" className={cn(META, TABULAR)} />
        </div>
      </div>
    </article>
  );
}
