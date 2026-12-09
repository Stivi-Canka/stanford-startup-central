import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";
import { FOCUS, type NavVariant } from "./styles";

/** The name is one 20px line; on touch screens its hit area is stretched to 44px tall, with no change to the look. */
const HIT_44 =
  "relative [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:inset-x-0 [@media(pointer:coarse)]:after:-inset-y-3 [@media(pointer:coarse)]:after:content-['']";

const NAME: Record<NavVariant, string> = {
  marketing: "font-semibold text-white/90 hover:text-white",
  app: "font-semibold text-app-text transition-colors duration-[120ms] hover:text-white",
};

/**
 * The site name at the left of the header and the phone menu, linking home.
 * Always the full name: it fits beside the phone menu button at 320px and
 * beside the signed-in links from sm up.
 */
export function SiteName({ variant, className }: { variant: NavVariant; className?: string }) {
  return (
    <Link
      href="/"
      className={cn("shrink-0 whitespace-nowrap rounded-sm text-sm", HIT_44, NAME[variant], FOCUS[variant], className)}
    >
      {SITE_NAME}
    </Link>
  );
}
