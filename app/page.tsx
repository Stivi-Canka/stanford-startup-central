import type { Metadata } from "next";
import { ABOUT_ACTION, AboutPanel } from "@/components/about/about-panel";
import { Hero } from "@/components/home/hero";
import { SiteHeader } from "@/components/home/site-header";
import { AddStartupLink } from "@/components/nav/account";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: SITE_NAME },
  description: SITE_DESCRIPTION,
};

const ABOUT_HEADING_ID = "about-title-hero";

// The landing page is the scene and nothing else: the full-screen hero with
// its heading and actions, the About sign on the plaza, and the fixed header.
// No sections below and no footer; the disclaimer is in the About panel.
export default function Home() {
  return (
    // Always dark; `dark` pins the shadcn tokens (the buttons) to dark mode.
    <div className="dark bg-site-ink text-white [color-scheme:dark]">
      <SiteHeader />
      <main>
        <Hero
          addStartup={<AddStartupLink className={ABOUT_ACTION.marketing.secondary} />}
          aboutHeadingId={ABOUT_HEADING_ID}
          about={
            <AboutPanel
              headingId={ABOUT_HEADING_ID}
              addStartup={<AddStartupLink className={ABOUT_ACTION.marketing.secondary} />}
            />
          }
        />
      </main>
    </div>
  );
}
