import Link from "next/link";
import { APP_BUTTON, AppSection } from "@/components/app/ui";
import { cn } from "@/lib/utils";

// Empty and error states for the investor pages (DESIGN.md §2.5): a framed
// section with one sentence and one action. No illustration in the app.
// Plain components, so the client following list can use them too.

export function EmptyState({
  title,
  message,
  action,
  id,
}: {
  title: string;
  message: string;
  action: { href: string; label: string };
  id?: string;
}) {
  return (
    <AppSection id={id} title={title}>
      <p className="max-w-prose text-sm leading-relaxed text-app-muted">{message}</p>
      <Link href={action.href} className={cn(APP_BUTTON.primary, "mt-4 [@media(pointer:coarse)]:h-11")}>
        {action.label}
      </Link>
    </AppSection>
  );
}

/**
 * A section that couldn't load. "Try again" is a plain link to `retryHref`,
 * so it reloads the page for real.
 */
export function LoadError({ title, message, retryHref, id }: { title: string; message: string; retryHref: string; id?: string }) {
  return (
    <AppSection id={id} title={title}>
      <p className="max-w-prose text-sm leading-relaxed text-app-danger">{message}</p>
      <a href={retryHref} className={cn(APP_BUTTON.secondary, "mt-4 [@media(pointer:coarse)]:h-11")}>
        Try again
      </a>
    </AppSection>
  );
}
