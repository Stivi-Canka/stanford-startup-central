import { ArchiveBackground } from "@/components/archive/background";
import { SiteNav } from "@/components/site-nav";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s | Dashboard | Stanford Startup Central" },
  robots: { index: false, follow: false },
};

// Everything under /dashboard, in the Archive system: pressboard panels on the
// shared background (components/archive/background.tsx, night and day
// tints), Plex Mono for mono text. No sun/moon toggle. Signed-out visitors never get here (proxy.ts),
// and every page checks again with requireViewer().
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex min-h-svh flex-col text-app-text [color-scheme:dark] [--font-geist-mono:var(--font-plex-mono)]">
      <ArchiveBackground />
      <SiteNav variant="app" showSkyToggle={false} />
      <main id="main" className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 pb-20 pt-8 sm:px-8 sm:pt-12">{children}</main>
    </div>
  );
}
