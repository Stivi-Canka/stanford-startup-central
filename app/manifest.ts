import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

// The web app manifest (/manifest.webmanifest), for "Add to Home Screen":
// opens on the catalogue, in its own window, with the night sky's colours
// behind the splash and the status bar (the root layout's themeColor). Icons
// are the favicon's dot folder (app/icon.svg) and the home-screen tile
// (app/apple-icon.tsx, 180 px). Public in the proxy (isPublic).

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: "Startup Central",
    description: SITE_DESCRIPTION,
    id: "/",
    start_url: "/startups",
    scope: "/",
    display: "standalone",
    background_color: "#0e111e",
    theme_color: "#0e111e",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
