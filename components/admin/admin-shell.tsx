import { MastheadPage } from "@/components/masthead-page";
import { Tabs } from "@/components/paper/tabs";

// The shared pieces of every /admin page: the masthead frame and the admin tabs.
// Render it only after requireAdmin() (lib/admin.ts) has passed, inside the
// page's <Suspense>, so nothing about the admin area reaches anyone else (the
// proxy already 404s non-admins before the page renders).

export type AdminSection = "overview" | "events" | "drafts" | "moderation" | "audit";

export const ADMIN_PATHS: Record<AdminSection, string> = {
  overview: "/admin",
  events: "/admin/events",
  drafts: "/admin/drafts",
  moderation: "/admin/moderation",
  audit: "/admin/audit",
};

const LABELS: Record<AdminSection, string> = {
  overview: "Overview",
  events: "Events",
  drafts: "Draft dossiers",
  moderation: "Moderation",
  audit: "Audit log",
};

/** The admin tabs. Render after requireAdmin(), inside the page's <Suspense>. */
export function AdminTabs({ current }: { current: AdminSection }) {
  const tabs = (Object.keys(LABELS) as AdminSection[]).map((key) => ({
    href: ADMIN_PATHS[key],
    label: LABELS[key],
    current: key === current,
  }));
  return <Tabs tabs={tabs} label="Admin sections" className="mb-8" />;
}

/**
 * The static frame of an /admin page (masthead and paper), so the header and
 * masthead show at once while the admin check and data stream in. Safe to
 * render outside <Suspense>: the proxy already 404s anyone not on the admin
 * allowlist before the page renders. Put <AdminTabs> and the body, after
 * requireAdmin(), inside a <Suspense> child (fallback: <AdminSkeleton />).
 */
export function AdminPage({ children }: { children: React.ReactNode }) {
  // One context line on every admin page: the tabs and the H2 below already
  // name the section, and a steady line keeps the masthead still between tabs.
  return (
    <MastheadPage title="Admin" context="Club operations">
      {children}
    </MastheadPage>
  );
}

/** Loading state for an admin page body: the tab row and a few paper blocks. */
export function AdminSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="mb-8 h-10 border-b border-rule" />
      <div className="space-y-4">
        <div className="h-24 rounded-paper border border-rule bg-paper-board" />
        <div className="h-24 rounded-paper border border-rule bg-paper-board" />
        <div className="h-24 rounded-paper border border-rule bg-paper-board" />
      </div>
    </div>
  );
}
