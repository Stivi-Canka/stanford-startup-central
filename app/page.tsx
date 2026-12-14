import type { Metadata, Viewport } from "next";
import { Hero } from "@/components/home/hero";
import { LandingIntro } from "@/components/home/landing-intro";
import { AddStartupLink } from "@/components/nav/account";
import { buttonClass } from "@/components/paper/button";
import { SiteNav } from "@/components/site-nav";
import { JsonLd, websiteJsonLd } from "@/lib/json-ld";
import { SITE_OG_IMAGE } from "@/lib/seo";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: SITE_NAME },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  // A page's openGraph replaces the root layout's whole object: restate it, with the site image.
  openGraph: {
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: "/",
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    images: [SITE_OG_IMAGE],
  },
};

export const viewport: Viewport = { themeColor: "#04060b", colorScheme: "dark" };

// The landing page (DESIGN.md §2.1, §6.17): the full-screen Stanford dot-art
// hero with the shared header absolute over the sky, flowing seamlessly out of
// the plaza ground into the Main Quad plaques, $5T+ readout, halftone dither
// edge and compact Stanford Founders' Club paper introduction. Hero mounts
// <PageForm form="home" /> so the shared Backdrop pauses behind the scene and
// glides cleanly into masthead or card form on navigation.
export default function Home() {
  // No wrapping DOM element: `site-header`, `scene`, and `home-copy` must be
  // top-level <ViewTransition>s in the page tree (DESIGN.md §8). The JSON-LD
  // script is a sibling, not a wrapper.
  return (
    <>
      <SiteNav home />
      <Hero addStartup={<AddStartupLink className={buttonClass({ variant: "secondary", scene: true })} />}>
        <LandingIntro
          addStartup={
            <AddStartupLink className={buttonClass({ variant: "secondary", className: "w-full sm:w-auto" })} />
          }
        />
      </Hero>
      <JsonLd data={websiteJsonLd()} />
    </>
  );
}
