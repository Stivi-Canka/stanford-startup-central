import { SKY_CARD } from "@/components/page-sky/styles";
import { cn } from "@/lib/utils";

/**
 * The calm card every auth page sits in (DESIGN.md §1.4-1.5): the page's
 * heading, one line of context, the form, and a footer row of links.
 * No server-only imports, so client forms can render it too.
 */
export function AuthCard({
  title,
  titleId,
  description,
  children,
  footer,
  className,
}: {
  title: React.ReactNode;
  /** Makes the heading focusable from script (tabIndex -1), for moving focus to a new step. */
  titleId?: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn(SKY_CARD, "w-full max-w-sm p-6 sm:p-8", className)}>
      <h1
        id={titleId}
        tabIndex={titleId ? -1 : undefined}
        className="text-2xl font-semibold leading-tight tracking-tight text-white focus:outline-none"
      >
        {title}
      </h1>
      {description && <div className="mt-2 text-sm leading-relaxed text-zinc-300">{description}</div>}
      {children && <div className="mt-6">{children}</div>}
      {footer && (
        <div className="mt-6 flex flex-col gap-2 border-t border-white/10 pt-5 text-sm text-zinc-300">{footer}</div>
      )}
    </div>
  );
}

/**
 * The honest note under "Check your email": confirmation and reset emails come
 * from Supabase's built-in service until the site has its own email delivery.
 */
export function EmailDeliveryNote({ className }: { className?: string }) {
  return (
    <p className={cn("text-xs leading-relaxed text-zinc-400", className)}>
      Nothing after a few minutes? Check your spam folder. For now, these emails come from Supabase&apos;s built-in
      email service, which only delivers to a small set of addresses and sends a few emails an hour, so yours may not
      arrive yet. We&apos;re setting up the site&apos;s own email delivery; until then, try again later.
    </p>
  );
}
