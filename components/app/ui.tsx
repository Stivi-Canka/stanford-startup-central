import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// The app system's building blocks (DESIGN.md §2): graphite ASCII for
// everything under /dashboard. Shared by the founder and investor dashboards
// and the account page. Change them here, not per page.

/** The app's focus ring: 2px gold, offset 2px. */
export const APP_FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-gold";

/**
 * The border of form controls (inputs, textareas, choice boxes): #666b73, the
 * `app-field` colour. It's what shows where a field is, so it reaches 3:1
 * (WCAG 1.4.11): 3.65:1 on app-bg, 3.47:1 on app-surface, 3.26:1 on
 * app-raised. Frames and secondary buttons keep app-line-strong.
 */
export const APP_FIELD_BORDER = "border-app-field";

/** Text inputs and textareas. Add `aria-invalid` for the error border. */
export const APP_INPUT = cn(
  "w-full rounded-sm border bg-app-surface px-3 text-sm text-app-text placeholder:text-app-faint",
  APP_FIELD_BORDER,
  "transition-colors hover:border-app-muted focus-visible:border-app-gold",
  "aria-[invalid=true]:border-app-danger disabled:cursor-not-allowed disabled:opacity-60",
  APP_FOCUS,
);
/** Single-line inputs and selects are 40px tall. */
export const APP_INPUT_LINE = cn(APP_INPUT, "h-10");
/** Textareas: comfortable reading line height. */
export const APP_TEXTAREA = cn(APP_INPUT, "min-h-40 py-2.5 leading-relaxed");

export const APP_LABEL = "text-sm font-medium text-app-text";
export const APP_HINT = "font-mono text-xs text-app-faint";
export const APP_ERROR = "text-sm text-app-danger";

/**
 * 40px tall, 44px on touch screens (DESIGN.md §3.2). While a form saves, prefer
 * `aria-disabled` to `disabled` (a disabled button drops keyboard focus) and
 * ignore the click in the handler; both are styled the same.
 */
const BUTTON_BASE =
  "inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-sm px-4 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [@media(pointer:coarse)]:h-11";
export const APP_BUTTON = {
  primary: cn(BUTTON_BASE, "bg-app-gold text-app-gold-ink hover:bg-[#e3c171]", APP_FOCUS),
  secondary: cn(BUTTON_BASE, "border border-app-line-strong text-app-text hover:bg-app-raised", APP_FOCUS),
  danger: cn(BUTTON_BASE, "border border-app-danger/70 text-app-danger hover:bg-app-danger/10", APP_FOCUS),
  ghost: cn(BUTTON_BASE, "text-app-muted hover:bg-app-raised hover:text-app-text", APP_FOCUS),
} as const;

/** A small text link inside the app. */
export const APP_LINK = cn(
  "rounded-sm text-app-text underline decoration-app-line-strong underline-offset-4 hover:decoration-app-gold",
  APP_FOCUS,
);

/**
 * A character counter: "42 / 120", red past the limit. Point the field's
 * aria-describedby at `id`, so the count is read with the field. The count
 * itself isn't a live region (that would read it after every keystroke); only
 * going over the limit is announced.
 */
export function CharCount({ count, max, id, className }: { count: number; max: number; id?: string; className?: string }) {
  const over = count > max;
  return (
    <>
      <span id={id} className={cn("font-mono text-xs tabular-nums", over ? "text-app-danger" : "text-app-faint", className)}>
        {count} / {max}
        {over && <span className="sr-only"> (too long)</span>}
      </span>
      {/* Its text changes only when the count crosses the limit. */}
      <span aria-live="polite" className="sr-only">
        {over ? `Over the ${max}-character limit.` : ""}
      </span>
    </>
  );
}

/**
 * A page's heading block: a mono breadcrumb (e.g. ["dashboard", "updates"],
 * each with an optional href), the title, one line of context and an optional
 * action on the right.
 */
export function AppPageHeader({
  trail,
  title,
  description,
  action,
  className,
}: {
  trail?: { label: string; href?: string }[];
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {trail && trail.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-3 font-mono text-xs text-app-faint">
            <ol className="flex flex-wrap items-center gap-x-1.5">
              {trail.map((item, i) => (
                <li key={`${item.label}-${i}`} className="flex items-center gap-x-1.5">
                  {i > 0 && <span aria-hidden="true">/</span>}
                  {item.href ? (
                    <Link href={item.href} className={cn("rounded-sm hover:text-app-text", APP_FOCUS)}>
                      {item.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className="text-app-muted">
                      {item.label}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1 className="break-words text-[28px] font-semibold leading-tight tracking-tight text-app-text">{title}</h1>
        {description && <p className="mt-2 max-w-prose text-sm text-app-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

/**
 * A framed section whose title sits in the top border, like
 * "┌─ Updates ─────────┐". `meta` is optional mono text on the right of the
 * border. Pass `as="div"` when it isn't a document section.
 */
export function AppSection({
  title,
  meta,
  children,
  className,
  bodyClassName,
  id,
  as: Tag = "section",
}: {
  title: string;
  meta?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
  as?: "section" | "div";
}) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <Tag id={id} aria-labelledby={Tag === "section" ? headingId : undefined} className={cn("relative rounded-sm border border-app-line bg-app-bg/60", className)}>
      {/* One line at any width: a long title is cut short rather than wrapping below the border. */}
      <div className="absolute -top-2.5 left-3 right-3 flex items-center justify-between gap-1">
        <h2 id={headingId} className="min-w-0 truncate bg-app-bg px-1.5 font-mono text-xs text-app-muted">
          <span aria-hidden="true" className="text-app-line-strong">
            ─{" "}
          </span>
          {title}
        </h2>
        {meta && <div className="shrink-0 whitespace-nowrap bg-app-bg px-1.5 font-mono text-xs text-app-faint">{meta}</div>}
      </div>
      <div className={cn("px-4 pb-4 pt-5 sm:px-5 sm:pb-5", bodyClassName)}>{children}</div>
    </Tag>
  );
}

/** A 1px divider, optionally with a mono label set into it: "── label ──────". */
export function AppRule({ label, className }: { label?: string; className?: string }) {
  if (!label) return <hr className={cn("border-0 border-t border-app-line", className)} />;
  return (
    <div role="separator" aria-label={label} className={cn("flex items-center gap-2 font-mono text-xs text-app-faint", className)}>
      <span aria-hidden="true" className="h-px w-3 bg-app-line" />
      <span aria-hidden="true">{label}</span>
      <span aria-hidden="true" className="h-px flex-1 bg-app-line" />
    </div>
  );
}

/**
 * A mono status line with a leading ● (on, gold) or ○ (off). The children stay
 * in one text flow, so a sentence with a link wraps as a sentence.
 */
export function StatusLine({ on, children, className }: { on?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-baseline gap-1.5 font-mono text-xs", on ? "text-app-muted" : "text-app-faint", className)}>
      <span aria-hidden="true" className={cn("shrink-0", on ? "text-app-gold" : "text-app-faint")}>
        {on ? "●" : "○"}
      </span>
      <span className="min-w-0">{children}</span>
    </span>
  );
}

/**
 * The dashboard's grid of action tiles: one 1px frame divided into cells by
 * 1px lines (a grid, not floating cards). Put <Tile>s inside.
 */
export function TileGrid({ children, className, label }: { children: React.ReactNode; className?: string; label?: string }) {
  return (
    <ul
      aria-label={label}
      className={cn(
        "grid grid-cols-1 gap-px overflow-hidden rounded-sm border border-app-line bg-app-line min-[420px]:grid-cols-2 lg:grid-cols-3",
        className,
      )}
    >
      {children}
    </ul>
  );
}

/**
 * One action tile: a line icon, a label, and a mono status line. The whole
 * tile is the link (or button, with `onClick`). Hover and focus lift the
 * surface and turn the icon gold.
 */
export function Tile({
  href,
  icon: Icon,
  label,
  status,
  statusOn,
  external,
  className,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  /** One short line: "Listed", "3 updates", "No logo yet". */
  status?: React.ReactNode;
  /** Mark the status as active (gold ●). */
  statusOn?: boolean;
  /** Opens in a new tab (e.g. the public dossier). */
  external?: boolean;
  className?: string;
}) {
  return (
    <li className="flex">
      <Link
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener" : undefined}
        className={cn(
          "group flex min-h-[132px] w-full flex-col justify-between gap-6 bg-app-surface p-5 transition-colors hover:bg-app-raised",
          "focus-visible:relative focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-app-gold",
          className,
        )}
      >
        <Icon aria-hidden="true" strokeWidth={1.5} className="h-5 w-5 text-app-muted transition-colors group-hover:text-app-gold group-focus-visible:text-app-gold" />
        <span className="flex flex-col gap-1.5">
          <span className="text-[15px] font-medium text-app-text decoration-app-gold underline-offset-4 group-hover:underline">
            {label}
            {external && <span className="sr-only"> (opens in a new tab)</span>}
          </span>
          {status && <StatusLine on={statusOn}>{status}</StatusLine>}
        </span>
      </Link>
    </li>
  );
}
