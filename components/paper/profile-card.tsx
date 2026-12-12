import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Monogram, type MonogramTone } from "./monogram";
import { EASE, FOCUS, LINK, META } from "./tokens";

// Profile summary card for dashboards (DESIGN.md): sits on paper-board stock
// with hairline rules, monogram/avatar, display name, account type label,
// metadata rows, optional completeness meter slot, and action links.

export type ProfileCardMeta = {
  label: string;
  value: React.ReactNode;
};

export type ProfileCardLink = {
  href: string;
  label: string;
  external?: boolean;
};

export type ProfileCardProps = {
  /** Display name (or fallback label when unset). */
  name: string;
  /** Account type label, e.g. "Student", "Founder", "Investor". */
  accountType: string;
  /** Optional concise line under the name, e.g. program or firm. */
  subtitle?: string | null;
  /** Optional custom avatar slot; defaults to <Monogram />. */
  avatar?: React.ReactNode;
  /** Monogram initials override when using the default <Monogram />. */
  initials?: string;
  /** Monogram surface tone. Default: "paper". */
  monogramTone?: MonogramTone;
  /** Optional quiet status badge beside the account type label. */
  badge?: React.ReactNode;
  /** Key/value metadata rows separated by hairline rules. */
  meta?: readonly ProfileCardMeta[];
  /** Optional profile completeness meter slot (e.g. <Meter />). */
  meter?: React.ReactNode;
  /** Optional action links rendered in the card footer. */
  links?: readonly ProfileCardLink[];
  /** Optional custom action controls (buttons/links) in the card footer. */
  actions?: React.ReactNode;
  /** Optional extra body content. */
  children?: React.ReactNode;
  className?: string;
};

export function ProfileCard({
  name,
  accountType,
  subtitle,
  avatar,
  initials,
  monogramTone = "paper",
  badge,
  meta,
  meter,
  links,
  actions,
  children,
  className,
}: ProfileCardProps) {
  const displayName = name.trim() || "Account";
  const visibleMeta = (meta ?? []).filter(
    (row) => row.value !== null && row.value !== undefined && row.value !== "" && row.value !== false,
  );
  const hasFooter = Boolean((links && links.length > 0) || actions);

  return (
    <section
      aria-label="Profile summary"
      className={cn("rounded-paper border border-rule-strong bg-paper-board p-5 text-ink", className)}
    >
      <div className="flex items-start gap-3.5">
        {avatar ?? <Monogram name={displayName} initials={initials} tone={monogramTone} size="md" />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-mono text-xs font-medium leading-4 text-ink-2">{accountType}</span>
            {badge}
          </div>
          <h2 className="mt-0.5 break-words text-[17px] font-semibold leading-6 tracking-[-0.01em] text-ink">
            {displayName}
          </h2>
          {subtitle && <p className="mt-0.5 break-words text-sm leading-5 text-ink-2">{subtitle}</p>}
        </div>
      </div>

      {visibleMeta.length > 0 && (
        <dl className="mt-4 border-t border-rule pt-1">
          {visibleMeta.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-[88px_minmax(0,1fr)] items-baseline gap-x-3 border-b border-rule py-2.5 last:border-b-0"
            >
              <dt className={META}>{row.label}</dt>
              <dd className="min-w-0 break-words text-sm leading-5 text-ink">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {meter && <div className="mt-4 border-t border-rule pt-4">{meter}</div>}

      {children && <div className="mt-4 border-t border-rule pt-4">{children}</div>}

      {hasFooter && (
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-rule pt-4">
          {links?.map((item) =>
            item.external ? (
              <a
                key={`${item.href}:${item.label}`}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                className={cn(
                  "inline-flex items-center gap-1 rounded-paper text-sm font-medium text-ink underline decoration-rule-strong decoration-1 underline-offset-[3px] hover:decoration-gold-ink",
                  EASE,
                  FOCUS,
                )}
              >
                {item.label}
                <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-ink-2" strokeWidth={1.5} />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : (
              <Link key={`${item.href}:${item.label}`} href={item.href} className={cn(LINK, "text-sm font-medium")}>
                {item.label}
              </Link>
            ),
          )}
          {actions}
        </div>
      )}
    </section>
  );
}
