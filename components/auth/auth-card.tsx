import { cn } from "@/lib/utils";

/**
 * Inner content frame for auth pages inside <CardPage> (DESIGN.md §2.3, §6.2):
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
        className="text-[26px] font-bold leading-[32px] tracking-[-0.02em] text-ink focus:outline-none sm:text-[30px] sm:leading-[34px]"
      >
        {title}
      </h1>
      {description && <div className="mt-2.5 space-y-2 text-[15px] leading-[22px] text-ink-2">{description}</div>}
      {children && <div className="mt-6">{children}</div>}
      {footer && (
        <div className="mt-6 flex flex-col gap-2 border-t border-rule pt-5 text-sm leading-5 text-ink-2">{footer}</div>
      )}
    </div>
  );
}

/**
 * The honest note under "Check your email": confirmation and reset emails come
 * from Supabase's built-in email service, which only delivers to a small set
 * of addresses. Update when custom SMTP is configured.
 */
export function EmailDeliveryNote({ className }: { className?: string }) {
  return (
    <p className={cn("text-[13px] leading-5 text-ink-3", className)}>
      Nothing after a few minutes? Check your spam folder. These emails come from Supabase&apos;s built-in email
      service, which only delivers to a small set of addresses and sends a few emails an hour, so yours may not
      arrive.
    </p>
  );
}
