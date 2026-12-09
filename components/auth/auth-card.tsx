import { cn } from "@/lib/utils";

/**
 * SCENE_CARD from components/page-shell.tsx, repeated here because that module
 * pulls in the header's server-only code and the forms are client components.
 * Keep the two in step.
 */
const CARD =
  "sky-avoid w-full rounded-[2px] bg-paper-sheet p-6 text-ink shadow-scene [color-scheme:light] sm:p-8";

/**
 * The paper card every auth page sits in (DESIGN.md §6.17): the page's
 * heading, an optional line of context, the form, and a footer row of links.
 * Forms are 400px wide, messages 480. No server-only imports, so client forms
 * can render it too.
 */
export function AuthCard({
  title,
  titleId,
  description,
  children,
  footer,
  size = "form",
  className,
}: {
  title: React.ReactNode;
  /** Makes the heading focusable from script (tabIndex -1), for moving focus to a new step. */
  titleId?: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  /** "form" (400px) or "message" (480px). */
  size?: "form" | "message";
  className?: string;
}) {
  return (
    <div className={cn(CARD, size === "form" ? "max-w-[400px]" : "max-w-[480px]", className)}>
      <h1
        id={titleId}
        tabIndex={titleId ? -1 : undefined}
        className="text-2xl font-bold leading-[30px] tracking-[-0.02em] text-ink focus:outline-none"
      >
        {title}
      </h1>
      {description && <div className="mt-3 space-y-2 text-[15px] leading-[22px] text-ink-2">{description}</div>}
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
 * of addresses. Change this note when the site sends its own email.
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
