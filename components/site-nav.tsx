import { ViewTransition } from "react";
import { AboutPanel } from "@/components/about/about-panel";
import { AddStartupLink, HeaderAccount, MenuAccount } from "@/components/nav/account";
import { MobileMenu } from "@/components/nav/mobile-menu";
import { NavLink } from "@/components/nav/nav-link";
import { SiteName } from "@/components/nav/site-name";
import { HEADER_LINK, HEADER_ROW, type NavVariant } from "@/components/nav/styles";
import { buttonClass } from "@/components/paper/button";
import { SkyModeToggle } from "@/components/sky-mode-toggle";
import { cn } from "@/lib/utils";

const ABOUT_HEADING_ID = "about-title-menu";

/**
 * The right side of the header row. From md up: the sun/moon button (Scene
 * pages only), Browse startups, then Sign in, or Dashboard and the account
 * menu once the session is read. Below md: the menu button and its paper menu,
 * which also holds About and, on the Scene, the sun/moon switch.
 */
function HeaderActions({ variant }: { variant: NavVariant }) {
  const scene = variant === "scene";
  return (
    <div className="flex min-w-0 items-center">
      <ul className="flex min-w-0 items-center gap-1 max-md:hidden">
        {scene && (
          <li className="mr-1.5">
            <SkyModeToggle />
          </li>
        )}
        <li>
          <NavLink
            href="/startups"
            section="startups"
            transitionTypes={scene ? ["to-paper"] : undefined}
            className={HEADER_LINK[variant].base}
            currentClassName={HEADER_LINK[variant].current}
          >
            Browse startups
          </NavLink>
        </li>
        <HeaderAccount variant={variant} />
      </ul>
      <MobileMenu
        className="md:hidden"
        variant={variant}
        showSkyToggle={scene}
        account={<MenuAccount />}
        aboutHeadingId={ABOUT_HEADING_ID}
        about={<AboutPanel headingId={ABOUT_HEADING_ID} addStartup={<AddStartupLink className={buttonClass({ variant: "secondary" })} />} />}
      />
    </div>
  );
}

/**
 * The site header (DESIGN.md §6.1): the site name on the left, the actions on
 * the right, in one 64px row inside the page width. The same component and the
 * same box on every page; only the colours change: `"scene"` over the sky
 * (fixed over the homepage's full-screen scene, `overlay`), `"paper"` on the
 * Print pages. It is a named view transition, so it holds still while the
 * homepage prints onto paper (DESIGN.md §10). The current section is marked
 * with aria-current.
 */
export function SiteNav({ variant = "paper", overlay = false }: { variant?: NavVariant; overlay?: boolean }) {
  return (
    <ViewTransition name="site-header" share="site-header" default="none">
      <header className={cn("z-30", overlay ? "fixed inset-x-0 top-0" : "relative")}>
        <nav aria-label="Main" className={HEADER_ROW}>
          <SiteName variant={variant} />
          <HeaderActions variant={variant} />
        </nav>
      </header>
    </ViewTransition>
  );
}
