import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";
import { SITE_NAME_CLASS, type NavVariant } from "./styles";

/**
 * The site name at the left of the header and the phone menu, linking home:
 * Schibsted 17/24 650, one line that never wraps (the links collapse into the
 * menu before it would). On touch screens its hit area is 44px tall.
 * `transitionTypes`: ["to-home"] from the header on every page but the homepage.
 */
export function SiteName({
  variant,
  transitionTypes,
  className,
}: {
  variant: NavVariant;
  transitionTypes?: string[];
  className?: string;
}) {
  return (
    <Link
      href="/"
      transitionTypes={transitionTypes}
      className={cn(
        "relative inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-[2px] text-[17px] font-[650] leading-6 tracking-[-0.01em] transition-colors duration-120 ease-out",
        SITE_NAME_CLASS[variant],
        className,
      )}
    >
      {SITE_NAME}
    </Link>
  );
}
