import type { Metadata, Viewport } from "next";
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

export const viewport: Viewport = {
  themeColor: "#e9e7e2",
  colorScheme: "light",
};

// One system in two editions (DESIGN.md): the Scene pages (the homepage, the
// auth pages, the 404) draw their own night or golden-hour sky; every other
// page is the Print, paper and ink. The body is paper. The faces are set once
// here: Schibsted Grotesk (font-sans), IBM Plex Mono (font-mono), Doto
// (font-dots). The inline script tints the paper for the time of day before
// the first paint (a static string, no user data).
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
      <body className="bg-paper font-sans text-ink antialiased">
        <PaperTint />
        {children}
      </body>
    </html>
  );
}
