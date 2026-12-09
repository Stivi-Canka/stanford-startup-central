import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { PAGE } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s | Dashboard | Stanford Startup Central" },
  robots: { index: false, follow: false },
};

// Everything under /dashboard, in the Print edition (DESIGN.md): paper, the
// faint skyline print, the paper header and footer. Signed-out visitors never
// get here (proxy.ts), and every page checks again with requireViewer().
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <PageShell>
      <main id="main" className={cn(PAGE, "flex flex-1 flex-col pb-20 pt-6 sm:pt-10")}>
        {children}
      </main>
    </PageShell>
  );
}
