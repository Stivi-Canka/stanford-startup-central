import { Facts } from "@/components/paper/facts";
import { LABEL, TABULAR } from "@/components/paper/tokens";
import { formatComp, formatEquity, roleAnchor, roleFacts, type StartupRole } from "@/lib/roles";
import { cn } from "@/lib/utils";

// The dossier's "Open roles" section (DESIGN.md §6.10): on the reading page,
// after About and before Updates. Each role is addressable at #role-<id> (the
// roles board links there) and carries an action slot the route fills per
// viewer (Apply, Applied, or a sign-in link). No session reads here: the
// dossier renders the same for everyone.

export type DossierRole = StartupRole;

export function DossierRoles({
  roles,
  heading: Heading,
  headClassName,
  titleClassName,
  action,
}: {
  roles: readonly DossierRole[];
  heading: "h2" | "h3";
  /** The dossier's ruled section head, shared with Updates. */
  headClassName?: string;
  /** The dossier's section title style. */
  titleClassName?: string;
  /** The action for one role, or nothing (hidden previews, signed-in viewers who can't apply). */
  action?: (role: DossierRole) => React.ReactNode;
}) {
  if (roles.length === 0) return null;
  const Title = Heading === "h2" ? "h3" : "h4";
  return (
    <section>
      <div className={headClassName}>
        <Heading className={titleClassName}>Open roles</Heading>
      </div>
      <ul className="divide-y divide-rule">
        {roles.map((role) => {
          const pay = [formatComp(role), formatEquity(role)].filter(Boolean);
          const description = role.description?.trim();
          return (
            <li key={role.id} id={roleAnchor(role.id)} className="scroll-mt-24 py-5 last:pb-0 print:break-inside-avoid">
              {/* The action sits at the right of the title while both fit, else under it. */}
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
                <div className="min-w-0 flex-[1_1_15rem]">
                  <Title className="font-sans text-base font-semibold leading-6 text-ink [overflow-wrap:anywhere]">
                    {role.title}
                  </Title>
                  <Facts items={roleFacts(role)} className={cn(LABEL, "mt-1.5 text-ink-3")} />
                  {pay.length > 0 && <p className={cn(LABEL, TABULAR, "mt-1.5 text-ink-2")}>{pay.join(" · ")}</p>}
                </div>
                {action && <div className="flex shrink-0 items-center gap-2 empty:hidden print:hidden">{action(role)}</div>}
              </div>
              {description && (
                <p className="mt-3 whitespace-pre-line text-[15px] leading-6 text-ink-2 [overflow-wrap:anywhere] [text-wrap:pretty]">
                  {description}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
