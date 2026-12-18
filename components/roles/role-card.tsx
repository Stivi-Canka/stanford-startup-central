import Link from "next/link";
import { Fragment } from "react";
import { StartupMark } from "@/components/paper/mark";
import { RelativeTime } from "@/components/paper/relative-time";
import { FOCUS_WITHIN, H3, LABEL, META, TABULAR } from "@/components/paper/tokens";
import type { BoardRole } from "@/lib/roles-data";
import { formatComp, formatEquity, roleAnchor, roleFacts } from "@/lib/roles";
import { isSector, sectorLabel, startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";

/** Where a role card leads: the role on its startup's dossier. */
export const roleHref = (slug: string, roleId: string) => `${startupHref(slug)}#${roleAnchor(roleId)}`;

/**
 * One open role on the board (DESIGN.md §6.9a): startup mark and name,
 * Schibsted H3 role title (single stretched card link), one quiet mono facts
 * line (as on the dossier), mono pay/equity, and relative posted date.
 */
export function RoleCard({ role, preload = false }: { role: BoardRole; preload?: boolean }) {
  const { startup } = role;
  const name = startup.name.trim() || "Untitled startup";
  const facts = roleFacts(role);
  const comp = formatComp(role);
  const equity = formatEquity(role);
  const sectors = startup.sectors.filter(isSector).map(sectorLabel);

  return (
    // The whole card is the link, so hover, press and focus show on its edge
    // (hover the lighter field grey, press and focus ink, as on folders).
    <article
      className={cn(
        "relative flex h-full flex-col rounded-paper border border-rule-strong bg-paper-board p-4 transition-colors duration-120 ease-out hover:border-field active:border-ink has-[a:focus-visible]:border-ink sm:p-5",
        FOCUS_WITHIN,
      )}
    >
      <div className="flex items-center gap-3">
        <StartupMark id={role.startup_id} name={name} logoPath={startup.logo_path} size={40} decorative preload={preload} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-sans text-sm font-semibold leading-5 text-ink">{name}</p>
          {sectors.length > 0 && <p className={cn(META, "truncate")}>{sectors.join(", ")}</p>}
        </div>
      </div>

      <h2 className={cn(H3, "mt-4 text-balance [overflow-wrap:anywhere]")}>
        <Link
          href={roleHref(startup.slug, role.id)}
          className="after:absolute after:inset-0 after:rounded-paper focus-visible:outline-none"
        >
          {role.title}
          <span className="sr-only"> at {name}</span>
        </Link>
      </h2>
      {/* One quiet line rather than boxed chips (the dossier's). Lines break only between facts, never after a dot. */}
      {facts.length > 0 && (
        <p className={cn(LABEL, "mt-2 text-ink-3")}>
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

      <div className="mt-auto pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-rule pt-3">
          {comp || equity ? (
            <p className={cn(LABEL, TABULAR, "text-ink-2")}>{[comp, equity].filter(Boolean).join(" · ")}</p>
          ) : (
            <span />
          )}
          <RelativeTime date={role.created_at} prefix="Posted" className={cn(META, TABULAR)} />
        </div>
      </div>
    </article>
  );
}
