import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { MastheadPage } from "@/components/masthead-page";
import { buttonClass } from "@/components/paper/button";
import { Skeleton, SkeletonField } from "@/components/paper/skeleton";
import { Tabs } from "@/components/paper/tabs";
import { H2 } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// The shared pieces of every /admin page: the masthead frame and the admin tabs.
// Render it only after requireAdmin() (lib/admin.ts) has passed, inside the
// page's <Suspense>, so nothing about the admin area reaches anyone else (the
// proxy already 404s non-admins before the page renders).

export type AdminSection = "overview" | "approvals" | "events" | "drafts" | "moderation" | "accounts" | "audit";

export const ADMIN_PATHS: Record<AdminSection, string> = {
  overview: "/admin",
  approvals: "/admin/approvals",
  events: "/admin/events",
  drafts: "/admin/drafts",
  moderation: "/admin/moderation",
  accounts: "/admin/accounts",
  audit: "/admin/audit",
};

const LABELS: Record<AdminSection, string> = {
  overview: "Overview",
  approvals: "Approvals",
  events: "Events",
  drafts: "Draft dossiers",
  moderation: "Moderation",
  accounts: "Accounts",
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

/** "All events", above a page inside a section: its arrow on the content edge. */
export function AdminBackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    // self-start: <main> is a flex column, which would stretch the link and centre its label.
    <Link href={href} className={buttonClass({ variant: "quiet", size: "sm", className: "-ml-3.5 mb-4 self-start" })}>
      <ArrowLeft aria-hidden="true" strokeWidth={1.5} />
      {children}
    </Link>
  );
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

/** One stacked or tabular row placeholder: a title line, a detail line, and a control at the end. */
function RowPlaceholder() {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-rule px-4 py-3 last:border-b-0">
      <div className="min-w-0 flex-1 basis-56">
        <div className="flex h-5 items-center">
          <Skeleton tone="strong" className="h-3.5 w-2/5" />
        </div>
        <div className="mt-1 flex h-5 items-center">
          <Skeleton className="h-3 w-3/5" />
        </div>
      </div>
      <Skeleton radius="control" className="h-8 w-24 [@media(pointer:coarse)]:h-11" />
    </div>
  );
}

function TablePlaceholder({ rows }: { rows: number }) {
  return (
    <div className="rounded-paper border border-rule-strong bg-paper-sheet">
      <div className="h-[41px] border-b border-rule bg-paper-board/60 max-sm:hidden" />
      {Array.from({ length: rows }, (_, i) => (
        <RowPlaceholder key={i} />
      ))}
    </div>
  );
}

/**
 * Loading state for an admin page body, in the page's own shape: the real tabs,
 * then the overview's tiles, a list's table, a form, or one search field. The proxy has already
 * turned away anyone who isn't an admin, so the tabs give nothing away.
 */
export function AdminSkeleton({
  current,
  shape = "table",
  title,
  back = false,
  filters = 0,
}: {
  current: AdminSection;
  shape?: "overview" | "table" | "form" | "lookup";
  /** The section's heading when it's the same for everyone; left out on one event's pages. */
  title?: string;
  /** Room for the back link above the heading. */
  back?: boolean;
  /** How many filter chips sit above the table. */
  filters?: number;
}) {
  return (
    <>
      <AdminTabs current={current} />
      <div role="status">
        <span className="sr-only">Loading…</span>
        <div aria-hidden="true">
          {back && <Skeleton className="mb-7 mt-2.5 h-3.5 w-24" />}
          <div className={cn("flex items-center", shape === "overview" ? "mb-10 min-h-9 sm:mb-12" : shape === "form" ? "mb-8" : "mb-6 min-h-[50px]")}>
            {title ? <p className={H2}>{title}</p> : <Skeleton tone="strong" className="h-5 w-48" />}
          </div>
          {filters > 0 && (
            <div className="mb-6 flex flex-wrap gap-2">
              {Array.from({ length: filters }, (_, i) => (
                <Skeleton key={i} radius="control" className="h-8 w-24 [@media(pointer:coarse)]:h-11" />
              ))}
            </div>
          )}
          {shape === "overview" && (
            <>
              <div className="mb-10 grid grid-cols-2 overflow-hidden rounded-paper border border-rule-strong bg-paper-board sm:mb-12 lg:grid-cols-5">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex h-[148px] flex-col justify-between border-rule-strong p-4 max-lg:first:col-span-2 max-lg:odd:border-l max-lg:first:border-l-0 max-lg:[&:not(:first-child)]:border-t sm:p-5 lg:[&:not(:first-child)]:border-l">
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton tone="strong" className="h-7 w-8" />
                    <Skeleton className="h-3 w-28 max-w-full" />
                  </div>
                ))}
              </div>
              <Skeleton tone="strong" className="mb-5 h-5 w-40" />
              <TablePlaceholder rows={5} />
            </>
          )}
          {shape === "table" && <TablePlaceholder rows={4} />}
          {shape === "lookup" && <SkeletonField className="max-w-2xl" />}
          {shape === "form" && (
            <div className="grid gap-x-8 gap-y-5 lg:grid-cols-12">
              <Skeleton tone="strong" className="h-4 w-24 lg:col-span-4" />
              <div className="space-y-5 lg:col-span-8">
                <SkeletonField />
                <SkeletonField className="sm:w-1/2" />
                <div className="grid gap-5 sm:grid-cols-2">
                  <SkeletonField />
                  <SkeletonField />
                </div>
                <SkeletonField />
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
