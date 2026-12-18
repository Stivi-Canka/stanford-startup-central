import { ViewTransition } from "react";
import { AboutPanel } from "@/components/about/about-panel";
import { EventsNavLink } from "@/components/events/events-nav-link";
import { AddStartupLink, HeaderAccount, MenuAccount } from "@/components/nav/account";
import { MobileMenu } from "@/components/nav/mobile-menu";
import { HeldLabel, NavLink } from "@/components/nav/nav-link";
import { SiteName } from "@/components/nav/site-name";
import { SkipLink } from "@/components/nav/skip-link";
import { HEADER_LINK, HEADER_ROW } from "@/components/nav/styles";
import { buttonClass } from "@/components/paper/button";
import { RolesNavLink } from "@/components/roles/roles-nav-link";
import { SkyModeToggle } from "@/components/sky-mode-toggle";
import { cn } from "@/lib/utils";

const ABOUT_HEADING_ID = "about-title-menu";

/**
 * The right side of the header row. From lg up: the sun/moon button, Browse
 * startups, Open roles, Events, then Sign in, or Dashboard, the bell and the
 * account menu once the session is read. Below lg (the row no longer fits
 * at md with Events): the menu button and its paper menu, which also holds
 * About and the sun/moon switch.
 */
function HeaderActions({ home = false }: { home?: boolean }) {
  return (
    <div className="flex min-w-0 items-center">
      <ul className="flex min-w-0 items-center gap-1 max-lg:hidden">
        <li className="mr-1.5">
          <SkyModeToggle />
        </li>
        <li>
          <NavLink
            href="/startups"
            section="startups"
            className={HEADER_LINK.base}
            currentClassName={HEADER_LINK.current}
          >
            <HeldLabel>Browse startups</HeldLabel>
          </NavLink>
        </li>
        <li>
          <RolesNavLink className={HEADER_LINK.base} currentClassName={HEADER_LINK.current}>
            <HeldLabel>Open roles</HeldLabel>
          </RolesNavLink>
        </li>
        <li>
          <EventsNavLink className={HEADER_LINK.base} currentClassName={HEADER_LINK.current}>
            <HeldLabel>Events</HeldLabel>
          </EventsNavLink>
        </li>
        <HeaderAccount />
      </ul>
      <MobileMenu
        className="lg:hidden"
        variant="scene"
        home={home}
        showSkyToggle
        account={<MenuAccount />}
        aboutHeadingId={ABOUT_HEADING_ID}
        about={<AboutPanel headingId={ABOUT_HEADING_ID} addStartup={<AddStartupLink className={buttonClass({ variant: "secondary" })} />} />}
      />
    </div>
  );
}

/**
 * The site header (DESIGN.md §6.1): the site name on the left, actions on the
 * right, in one 64px row aligned to the 1200px content grid (HEADER_ROW).
 * Sits light on the sky on every page, absolute at the top of the homepage
 * scene (`home`) so it scrolls naturally off before the Paper section, and
 * in-flow above masthead/card content elsewhere. Named view transition
 * `site-header`, held rock-steady on top during every navigation (DESIGN.md §8).
 */
export function SiteNav({ home = false }: { home?: boolean }) {
  return (
    <ViewTransition name="site-header" share="auto" default="none">
      <header data-site-nav="" className={cn("z-30 print:hidden", home ? "absolute inset-x-0 top-0" : "relative")}>
        {/* A light veil keeps the links readable over bright stars on masthead
            and card pages; the homepage scene stays untouched. */}
        {!home && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-20 bg-gradient-to-b from-[rgb(4_6_12/0.5)] via-[rgb(4_6_12/0.22)] to-transparent"
          />
        )}
        <SkipLink />
        <nav aria-label="Main" className={HEADER_ROW}>
          <SiteName variant="scene" />
          <HeaderActions home={home} />
        </nav>
      </header>
    </ViewTransition>
  );
}
