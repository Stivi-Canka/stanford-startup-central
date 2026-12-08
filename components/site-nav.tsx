import { ABOUT_ACTION, AboutPanel } from "@/components/about/about-panel";
import { AddStartupLink, HeaderAccount, MenuAccount } from "@/components/nav/account";
import { MobileMenu } from "@/components/nav/mobile-menu";
import { NavLink } from "@/components/nav/nav-link";
import { SiteName } from "@/components/nav/site-name";
import { HEADER_LINK, type NavVariant } from "@/components/nav/styles";
import { SkyModeToggle } from "@/components/sky-mode-toggle";
import { cn } from "@/lib/utils";

const ABOUT_HEADING_ID = "about-title-menu";

/**
 * The right side of a header row. From sm up: the sun/moon button (marketing
 * pages, unless `showSkyToggle` is false), Browse startups, then Sign in, or
 * Dashboard and the account menu once the session is read (signed-out items
 * until then). Below sm: the menu button and its full-screen menu, which also
 * holds About and the sun/moon switch. Also used by the landing page's header.
 */
export function HeaderActions({
  variant = "marketing",
  showSkyToggle = true,
}: {
  variant?: NavVariant;
  showSkyToggle?: boolean;
}) {
  const sky = variant === "marketing" && showSkyToggle;
  return (
    <div className="flex min-w-0 items-center">
      <ul className="flex min-w-0 items-center gap-1.5 max-sm:hidden">
        {sky && (
          <li className="mr-1">
            <SkyModeToggle />
          </li>
        )}
        <li>
          <NavLink href="/startups" section="startups" className={HEADER_LINK[variant].base} currentClassName={HEADER_LINK[variant].current}>
            Browse startups
          </NavLink>
        </li>
        <HeaderAccount variant={variant} />
      </ul>
      <MobileMenu
        className="sm:hidden"
        variant={variant}
        showSkyToggle={sky}
        account={<MenuAccount variant={variant} />}
        aboutHeadingId={ABOUT_HEADING_ID}
        about={
          <AboutPanel
            headingId={ABOUT_HEADING_ID}
            variant={variant}
            addStartup={<AddStartupLink className={ABOUT_ACTION[variant].secondary} />}
          />
        }
      />
    </div>
  );
}

/**
 * The site header: the site name on the left, HeaderActions on the right, in
 * one 64px row. `"marketing"` (default) sits over the scenes (DESIGN.md §1).
 * `"app"` is the dashboards' graphite header (§2): mono items, a 1px bottom
 * border, a solid surface and never the sun/moon button. The current section
 * (Browse startups, Dashboard) is marked with aria-current.
 */
export function SiteNav({
  showSkyToggle = true,
  variant = "marketing",
}: {
  showSkyToggle?: boolean;
  variant?: NavVariant;
}) {
  const app = variant === "app";
  return (
    <header className={cn("relative z-20", app && "border-b border-app-line bg-app-bg")}>
      <nav
        aria-label="Main"
        className={cn("mx-auto flex h-16 items-center justify-between gap-3 px-5 sm:px-8", app ? "max-w-5xl" : "max-w-6xl")}
      >
        <SiteName variant={variant} />
        <HeaderActions variant={variant} showSkyToggle={showSkyToggle && !app} />
      </nav>
    </header>
  );
}
