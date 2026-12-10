import { ViewTransition } from "react";
import { AboutPanel } from "@/components/about/about-panel";
import { AddStartupLink, HeaderAccount, MenuAccount } from "@/components/nav/account";
import { MobileMenu } from "@/components/nav/mobile-menu";
import { NavLink } from "@/components/nav/nav-link";
import { SiteName } from "@/components/nav/site-name";
import { HEADER_LINK, HEADER_ROW, TO_HOME, TO_SHEET } from "@/components/nav/styles";
import { buttonClass } from "@/components/paper/button";
import { SkyModeToggle } from "@/components/sky-mode-toggle";
import { cn } from "@/lib/utils";

const ABOUT_HEADING_ID = "about-title-menu";

/**
 * The right side of the header row. From md up: the sun/moon button, Browse
 * startups, then Sign in, or Dashboard and the account menu once the session
 * is read. Below md: the menu button and its paper menu, which also holds
 * About and the sun/moon switch.
 */
function HeaderActions({ home }: { home: boolean }) {
  return (
    <div className="flex min-w-0 items-center">
      <ul className="flex min-w-0 items-center gap-1 max-md:hidden">
        <li className="mr-1.5">
          <SkyModeToggle />
        </li>
        <li>
          <NavLink
            href="/startups"
            section="startups"
            transitionTypes={home ? TO_SHEET : undefined}
            className={HEADER_LINK.base}
            currentClassName={HEADER_LINK.current}
          >
            Browse startups
          </NavLink>
        </li>
        <HeaderAccount home={home} />
      </ul>
      <MobileMenu
        className="md:hidden"
        variant="scene"
        showSkyToggle
        account={<MenuAccount />}
        aboutHeadingId={ABOUT_HEADING_ID}
        about={<AboutPanel headingId={ABOUT_HEADING_ID} addStartup={<AddStartupLink className={buttonClass({ variant: "secondary" })} />} />}
      />
    </div>
  );
}

/**
 * The site header (DESIGN.md §6.1): the site name on the left, the actions on
 * the right, in one 64px row in the sheet's frame. It sits on the sky on every
 * page, identical everywhere, so it never changes when you navigate: fixed
 * over the homepage's full-screen scene (`home`), in the flow above the sheet
 * elsewhere. It is the named view transition `site-header`, drawn above
 * everything that moves during a page transition (DESIGN.md §10). On the
 * homepage its links carry the "to-sheet" transition; elsewhere the site name
 * carries "to-home". The current section is marked with aria-current.
 */
export function SiteNav({ home = false }: { home?: boolean }) {
  return (
    <ViewTransition name="site-header" share="site-header" default="none">
      <header className={cn("z-30", home ? "fixed inset-x-0 top-0" : "relative")}>
        <nav aria-label="Main" className={HEADER_ROW}>
          <SiteName variant="scene" transitionTypes={home ? undefined : TO_HOME} />
          <HeaderActions home={home} />
        </nav>
      </header>
    </ViewTransition>
  );
}
