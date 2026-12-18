import { AUTH_EMAIL } from "@/components/auth/styles";
import { CARD_TITLE, SMALL } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

/**
 * Inner content frame for auth pages inside <CardPage> (DESIGN.md §2.3, §4):
 * page heading, optional context copy, form or actions, and a hairlined footer
 * of secondary links. CardPage owns the outer paper card, shadow, padding, and
 * responsive max-width (`sm` 440px / `md` 520px / `lg` 640px). No server-only
 * imports, so client forms can render it directly.
 */
export function AuthCard({
  title,
  titleId,
  description,
  children,
  footer,
  // Kept for backwards compatibility; outer card width is governed by <CardPage maxWidth>.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  size = "form",
  className,
}: {
  title: React.ReactNode;
  /** Makes the heading focusable from script (tabIndex -1), for moving focus to a new step. */
  titleId?: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  /** @deprecated Width is now controlled by <CardPage maxWidth="sm" | "md" | "lg">. */
  size?: "form" | "message";
  className?: string;
}) {
  return (
    <div className={cn("w-full text-ink", className)}>
      <h1
        id={titleId}
        tabIndex={titleId ? -1 : undefined}
        className={cn(CARD_TITLE, "focus:outline-none")}
      >
        {title}
      </h1>
      {description && <div className={cn(SMALL, "mt-2.5 space-y-2 text-pretty text-ink-2")}>{description}</div>}
      {children && <div className="mt-5 sm:mt-6">{children}</div>}
      {footer && (
        <div className="mt-5 flex flex-col gap-2 border-t border-rule pt-4 sm:mt-6 sm:pt-5 text-sm leading-5 text-ink-2">{footer}</div>
      )}
    </div>
  );
}

/**
 * The note under "Check your email": confirmation and reset emails come from
 * Supabase's built-in email service, which is rate-limited and often lands in
 * spam. Revisit when custom SMTP is configured.
 */
export function EmailDeliveryNote({ className }: { className?: string }) {
  return (
    <p className={cn(SMALL, "text-ink-3", className)}>
      Not there? Check spam.
    </p>
  );
}

/**
 * An email address in card copy. The address moves to the next line whole, and
 * `end` (punctuation such as ".") stays glued to it rather than starting a line.
 */
export function AuthEmail({ email, end }: { email: string; end?: string }) {
  if (!end) return <span className={AUTH_EMAIL}>{email}</span>;
  return (
    <span className="whitespace-nowrap">
      <span className={AUTH_EMAIL}>{email}</span>
      {end}
    </span>
  );
}
