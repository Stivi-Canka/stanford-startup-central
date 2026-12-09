import type { Metadata } from "next";
import { PREVIEW_FONT_VARS } from "@/app/preview/_shared/fonts";
import { cn } from "@/lib/utils";

// TEMPORARY (design-pass preview): three still directions for the catalogue,
// the dossier and the dashboards, on sample data. Public (proxy.ts) so it can
// be opened on a phone without signing in, and never indexed. Remove the
// whole app/preview folder, and its line in isPublic(), once a direction is picked.

export const metadata: Metadata = {
  title: "Design preview",
  robots: { index: false, follow: false },
};

export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return <div className={cn(PREVIEW_FONT_VARS, "min-h-svh bg-site-ink text-white [color-scheme:dark]")}>{children}</div>;
}
