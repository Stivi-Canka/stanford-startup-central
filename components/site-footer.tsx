import Link from "next/link";
import { SITE_FOCUS } from "@/components/nav/styles";
import { DISCLAIMER } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * The footer on the catalogue, privacy and error pages (PageShell): the
 * disclaimer and a link to the privacy page. The landing page has none, and
 * the auth pages turn it off.
 */
export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer className={cn("border-t border-white/10 bg-site-ink/80 text-zinc-400 backdrop-blur-sm", className)}>
      <div className="mx-auto flex max-w-6xl flex-col gap-x-6 gap-y-3 px-5 py-8 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>{DISCLAIMER}</p>
        <Link
          href="/privacy"
          className={cn(
            "-my-3 inline-flex min-h-11 w-fit items-center rounded-sm text-zinc-300 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-amber-200",
            SITE_FOCUS,
          )}
        >
          Privacy
        </Link>
      </div>
    </footer>
  );
}
