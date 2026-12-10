import type { Metadata, Viewport } from "next";
import { Backdrop } from "@/components/backdrop/backdrop";
import { PaperTint } from "@/components/paper/tint";
import { PAPER_FONT_VARS } from "@/lib/fonts";
import { PAPER_TINT_SCRIPT } from "@/lib/paper-tint";
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

// The browser's chrome matches the top of the sky, which every page shows behind its header.
export const viewport: Viewport = {
  themeColor: "#0e111e",
  colorScheme: "dark",
};

// One world (DESIGN.md): the sky lives behind every page. The homepage draws
// the full scene; every other page shows the same sky, muted, as a shared
// backdrop with its content on a paper sheet. The backdrop is mounted here,
// once, so it never remounts or cuts between pages; under the homepage's own
// scene it waits, paused. The faces are set once here: Schibsted Grotesk
// (font-sans), IBM Plex Mono (font-mono), Doto (font-dots). The inline script
// sets the day or night look (html[data-sky]: the paper's tint and the
// sky's CSS fallback) before the first paint (a static string, no user data).
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={PAPER_FONT_VARS} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PAPER_TINT_SCRIPT }} />
      </head>
      <body className="font-sans text-paper-board antialiased">
        <PaperTint />
        <Backdrop />
        {children}
      </body>
    </html>
  );
}
