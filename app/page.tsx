import type { Metadata, Viewport } from "next";
import { AboutPanel } from "@/components/about/about-panel";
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

// The landing page is the full scene and nothing else (DESIGN.md §2.1): the
// full-screen Stanford dot-art hero with its heading and actions, the About
// sign on the plaza, and the shared header fixed over the scene. No sections
// below and no footer (the disclaimer lives in the About panel). Hero mounts
// <PageForm form="home" /> so the shared Backdrop pauses behind the scene and
// glides cleanly into masthead or card form on navigation.
export default function Home() {
  // No wrapping DOM element: `site-header`, `scene`, and `home-copy` must be
  // top-level <ViewTransition>s in the page tree (DESIGN.md §8).
  return (
    <>
      <SiteNav home />
      <Hero
        addStartup={<AddStartupLink className={buttonClass({ variant: "secondary", scene: true })} />}
        aboutHeadingId={ABOUT_HEADING_ID}
        about={<AboutPanel headingId={ABOUT_HEADING_ID} addStartup={<AddStartupLink className={buttonClass({ variant: "secondary" })} />} />}
      />
    </>
  );
}
