import Link from "next/link";
import { FOCUS } from "@/components/paper/tokens";
import { DISCLAIMER } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * The footer (DESIGN.md §6.14): a 1px rule line, then the disclaimer and a
 * Privacy link in IBM Plex Mono. Sits at the foot of paper surfaces (the
 * homepage Paper section, MastheadPage, and optionally inside CardPage),
 * including bottom safe-area inset padding so mobile home indicators stay on
 * white Paper.
 */
export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer className={cn("mt-auto pb-[env(safe-area-inset-bottom)] pt-12 sm:pt-16", className)}>
      <div className="flex flex-col gap-x-6 gap-y-2 border-t border-rule py-6 font-mono text-xs leading-5 text-ink-3 sm:flex-row sm:items-center sm:justify-between">
        <p>{DISCLAIMER}</p>
        <Link
          href="/privacy"
          className={cn(
            "-my-3 inline-flex min-h-11 w-fit items-center rounded-paper underline decoration-rule-strong underline-offset-[3px] transition-colors duration-120 ease-out hover:text-ink hover:decoration-gold-ink",
            FOCUS,
          )}
        >
          Privacy
        </Link>
      </div>
    </footer>
  );
}
