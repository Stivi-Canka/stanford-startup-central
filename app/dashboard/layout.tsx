import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { PAGE } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s | Dashboard | Stanford Startup Central" },
  robots: { index: false, follow: false },
};

// Everything under /dashboard, on the sheet (DESIGN.md §5). Signed-out
// visitors never get here (proxy.ts), and every page checks again with
// requireViewer(). template.tsx files cross-fade the content between pages.
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <PageShell>
      <main id="main" className={cn(PAGE, "flex flex-1 flex-col")}>
        {children}
      </main>
    </PageShell>
  );
}
