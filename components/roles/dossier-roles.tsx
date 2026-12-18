import { Fragment } from "react";
import { LABEL, TABULAR } from "@/components/paper/tokens";
import { formatComp, formatEquity, roleAnchor, roleFacts, type StartupRole } from "@/lib/roles";
import { cn } from "@/lib/utils";

// The dossier's "Open roles" section (DESIGN.md §6.10): after the record and
// Team, before an investor's notes. Each role is addressable at #role-<id>
// (the roles board links there) and carries an action slot the route fills per
// viewer (Apply, Applied, or a sign-in link). No session reads here: the
// dossier renders the same for everyone.

export type DossierRole = StartupRole;

export function DossierRoles({
  roles,
  heading: Heading,
  className,
  titleClassName,
  action,
}: {
  roles: readonly DossierRole[];
  heading: "h2" | "h3";
  /** The section's frame (the dossier's rule and spacing). */
  className?: string;
  /** The dossier's section title style. */
  titleClassName?: string;
  /** The action for one role, or nothing (hidden previews, signed-in viewers who can't apply). */
  action?: (role: DossierRole) => React.ReactNode;
}) {
  if (roles.length === 0) return null;
  const Title = Heading === "h2" ? "h3" : "h4";
  return (
    <section className={className}>
      <Heading className={titleClassName}>Open roles</Heading>
      {/* The dossier's section frame sets a grid gap on lists; the rules divide these instead. */}
      <ul className="!mt-3 !block divide-y divide-rule">
        {roles.map((role) => {
          const facts = roleFacts(role);
          const pay = [formatComp(role), formatEquity(role)].filter(Boolean);
          const description = role.description?.trim();
          return (
            <li key={role.id} id={roleAnchor(role.id)} className="scroll-mt-24 py-4 first:pt-1 last:pb-0">
              <Title className="font-sans text-base font-semibold leading-6 text-ink [overflow-wrap:anywhere]">
                {role.title}
              </Title>
              {/* One quiet line rather than boxed chips, which wrapped in the narrow jacket. Lines break only between facts, never after a dot. */}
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
              {pay.length > 0 && (
                <p className={cn(LABEL, TABULAR, "mt-2 text-ink-2")}>{pay.join(" · ")}</p>
              )}
              {description && (
                <p className="mt-2 whitespace-pre-line text-sm leading-5 text-ink-2 [overflow-wrap:anywhere]">
                  {description}
                </p>
              )}
              {action && <div className="mt-3 flex flex-wrap items-center gap-2 empty:hidden print:hidden">{action(role)}</div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
