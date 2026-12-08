import { AppBackground } from "@/components/app/background";
import { SiteNav } from "@/components/site-nav";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s | Dashboard | Stanford Startup Central" },
  robots: { index: false, follow: false },
};

// The app system (DESIGN.md §2) for everything under /dashboard: graphite on
// near-black with a faint dot grid, the same by day and night. No scene, no
// canvas, no sun/moon toggle. Signed-out visitors never get here (proxy.ts),
// and every page checks again with requireViewer().
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex min-h-svh flex-col bg-app-bg text-app-text [color-scheme:dark]">
      <AppBackground />
      <SiteNav variant="app" showSkyToggle={false} />
      <main id="main" className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 pb-20 pt-8 sm:px-8 sm:pt-12">{children}</main>
    </div>
  );
}
