import Link from "next/link";
import { StartupMark } from "@/components/paper/mark";
import { RelativeTime } from "@/components/paper/relative-time";
import { FOCUS, META } from "@/components/paper/tokens";
import type { BoardRole } from "@/lib/roles-data";
import { formatComp, formatEquity, roleAnchor, roleFacts } from "@/lib/roles";
import { isSector, sectorLabel, startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";

/** Where a role card leads: the role on its startup's dossier. */
export const roleHref = (slug: string, roleId: string) => `${startupHref(slug)}#${roleAnchor(roleId)}`;

/**
 * One open role on the board: the startup's mark and name, the role's title,
 * its facts, pay and equity, and when it was posted. A single link (the title,
 * stretched over the card) to the role on the startup's dossier.
 */
export function RoleCard({ role, preload = false }: { role: BoardRole; preload?: boolean }) {
  const { startup } = role;
  const name = startup.name.trim() || "Untitled startup";
  const facts = roleFacts(role);
  const comp = formatComp(role);
  const equity = formatEquity(role);
  const sectors = startup.sectors.filter(isSector).map(sectorLabel);

  return (
    <article className="group relative flex h-full flex-col rounded-paper border border-rule-strong bg-paper-board p-4 transition-colors duration-120 ease-out hover:border-ink-2 sm:p-5">
      <div className="flex items-center gap-3">
        <StartupMark id={role.startup_id} name={name} logoPath={startup.logo_path} size={40} decorative preload={preload} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold leading-[22px] text-ink">{name}</p>
          {sectors.length > 0 && <p className={cn(META, "truncate")}>{sectors.join(", ")}</p>}
        </div>
      </div>

      <h2 className="mt-4 text-lg font-semibold leading-6 tracking-[-0.01em] text-ink [overflow-wrap:anywhere]">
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
      {facts.length > 0 && <p className="mt-1 text-sm leading-5 text-ink-2">{facts.join(", ")}</p>}

      <div className="mt-auto flex flex-wrap items-end justify-between gap-x-4 gap-y-1 pt-4">
        {comp || equity ? (
          <p className="font-mono text-[13px] leading-5 text-ink">{[comp, equity].filter(Boolean).join(" and ")}</p>
        ) : (
          <span />
        )}
        <RelativeTime date={role.created_at} prefix="Posted" className={META} />
      </div>
    </article>
  );
}
