import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";
import { SITE_NAME_CLASS, type NavVariant } from "./styles";

/**
 * The site name at the left of the header and the phone menu, linking home:
 * Schibsted Grotesk 16px on phones / 18px (H3) from sm+, one line that never
 * wraps. On touch screens its hit area is 44px tall.
 */
export function SiteName({
  variant,
  className,
}: {
  variant: NavVariant;
  className?: string;
}) {
  return (
    <Link
      href="/"
      translate="no"
      className={cn(
        "relative inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-paper text-base font-semibold leading-6 tracking-[-0.01em] transition-colors duration-120 ease-out sm:text-lg",
        SITE_NAME_CLASS[variant],
        className,
      )}
    >
      {SITE_NAME}
    </Link>
  );
}
