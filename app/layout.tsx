import type { Metadata, Viewport } from "next";
import { Backdrop } from "@/components/backdrop/backdrop";
import { CommandPaletteShortcut } from "@/components/paper/command-palette-shortcut";
import { PaperTint } from "@/components/paper/tint";
import { ToastProvider } from "@/components/paper/toast";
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

// Two surfaces, one continuous world (DESIGN.md §1–§2): the single Backdrop
// canvas lives here so it never remounts between navigations and renders all
// three scene forms (home, masthead, card) via lib/page-form.ts. Body is
// `relative min-h-lvh` so MastheadPage's full-width paper layer spans cleanly
// from `top: var(--mh)` to the bottom of every page. Fonts (Schibsted Grotesk,
// IBM Plex Mono, Doto ROND 100) and the pre-paint day/night tint script live
// once on <html>.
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
      <body className="relative min-h-lvh font-sans text-paper-board antialiased">
        <PaperTint />
        <Backdrop />
        <ToastProvider>
          {children}
          <CommandPaletteShortcut />
        </ToastProvider>
      </body>
    </html>
  );
}
