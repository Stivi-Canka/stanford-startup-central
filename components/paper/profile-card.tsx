import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Monogram, type MonogramTone } from "./monogram";
import { CARD, EASE, FOCUS, H3, LABEL, LINK, META, TOUCH_LINK } from "./tokens";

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
  /** Account type label, e.g. "Student", "Founder", "Investor". Empty: no label (the name already says it). */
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
      className={cn(CARD, "p-5", className)}
    >
      <div className="flex items-start gap-3.5">
        {avatar ?? <Monogram name={displayName} initials={initials} tone={monogramTone} size="md" />}
        <div className="min-w-0 flex-1">
          {(accountType || badge) && (
            <div className="mb-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              {accountType && <span className={LABEL}>{accountType}</span>}
              {badge}
            </div>
          )}
          <h2 className={cn(H3, "break-words")}>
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
        // On touch each link is a 44px row target, so the rows sit flush instead of 8px apart.
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-rule pt-4 [@media(pointer:coarse)]:gap-x-5 [@media(pointer:coarse)]:gap-y-0 [@media(pointer:coarse)]:pt-1">
          {links?.map((item) =>
            item.external ? (
              <a
                key={`${item.href}:${item.label}`}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                className={cn(
                  "inline-flex items-center gap-1 rounded-paper text-sm font-medium text-ink underline decoration-rule-strong decoration-1 underline-offset-[3px] hover:decoration-gold-ink [@media(pointer:coarse)]:min-h-11",
                  EASE,
                  FOCUS,
                )}
              >
                {item.label}
                <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-2" strokeWidth={1.5} />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : (
              <Link
                key={`${item.href}:${item.label}`}
                href={item.href}
                className={cn(LINK, TOUCH_LINK, "text-sm font-medium")}
              >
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
