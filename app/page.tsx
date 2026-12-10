import type { Metadata, Viewport } from "next";
import { AboutPanel } from "@/components/about/about-panel";
import { Hero } from "@/components/home/hero";
import { AddStartupLink } from "@/components/nav/account";
import { buttonClass } from "@/components/paper/button";
import { SheetReveal } from "@/components/paper/sheet-reveal";
import { SiteNav } from "@/components/site-nav";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: SITE_NAME },
  description: SITE_DESCRIPTION,
};

export const viewport: Viewport = { themeColor: "#04060b", colorScheme: "dark" };

const ABOUT_HEADING_ID = "about-title-hero";

// The landing page is the Scene and nothing else: the full-screen hero with
// its heading and actions, the About sign on the plaza, and the shared header
// (fixed over the scene, in its scene tone). No sections below and no footer;
// the disclaimer is in the About panel.
export default function Home() {
  return (
    <div className="bg-[#04060b] text-paper-board [color-scheme:dark]">
      <SiteNav variant="scene" overlay />
      <SheetReveal />
      <main>
        <Hero
          addStartup={<AddStartupLink fromScene className={buttonClass({ variant: "secondary", scene: true })} />}
          aboutHeadingId={ABOUT_HEADING_ID}
          about={<AboutPanel headingId={ABOUT_HEADING_ID} addStartup={<AddStartupLink className={buttonClass({ variant: "secondary" })} />} />}
        />
      </main>
    </div>
  );
}
