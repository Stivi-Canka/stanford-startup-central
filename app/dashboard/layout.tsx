import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s | Dashboard | Stanford Startup Central" },
  robots: { index: false, follow: false },
};

// Thin layout: every page under /dashboard renders <MastheadPage> at the top of
// its tree with NO wrapping DOM element so React 19.3 <ViewTransition> fires.
// Signed-out visitors are redirected by proxy.ts, and each page verifies the
// session again with requireViewer() inside <Suspense>.
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
