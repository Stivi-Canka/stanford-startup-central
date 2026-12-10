import type { Metadata, Viewport } from "next";
import { AboutPanel } from "@/components/about/about-panel";
import { BackdropHome } from "@/components/backdrop/backdrop";
import { HomeArrival } from "@/components/home/arrival";
import { Hero } from "@/components/home/hero";
import { AddStartupLink } from "@/components/nav/account";
import { buttonClass } from "@/components/paper/button";
import { SiteNav } from "@/components/site-nav";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: SITE_NAME },
  description: SITE_DESCRIPTION,
};

export const viewport: Viewport = { themeColor: "#04060b", colorScheme: "dark" };

const ABOUT_HEADING_ID = "about-title-hero";

// The landing page is the scene and nothing else: the full-screen hero with
// its heading and actions, the About sign on the plaza, and the shared header
// (fixed over the scene). No sections below and no footer; the disclaimer is
// in the About panel. There's no background of its own: until the scene
// draws, and while it fades in or out on a page transition, the shared sky
// backdrop shows through (BackdropHome keeps it paused under the scene).
export default function Home() {
  // No wrapping element: the hero's scene and text are view-transition layers,
  // which only animate at the top of the page's tree (DESIGN.md §10).
  return (
    <>
      <BackdropHome />
      <HomeArrival />
      <SiteNav home />
      <Hero
        addStartup={<AddStartupLink fromHome className={buttonClass({ variant: "secondary", scene: true })} />}
        aboutHeadingId={ABOUT_HEADING_ID}
        about={<AboutPanel headingId={ABOUT_HEADING_ID} addStartup={<AddStartupLink className={buttonClass({ variant: "secondary" })} />} />}
      />
    </>
  );
}
