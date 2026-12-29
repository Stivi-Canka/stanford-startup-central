import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { LABEL, META, SMALL, TABULAR } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// Shared Swiss editorial operations table shell and pagination controls for /admin/*.
// Keeps header typography (LABEL 12px mono), cell padding (py-3 px-4), borders,
// and URL ?page= pagination uniform across all five admin sections.
//
// Below 640px every row stacks its cells into one block, so nothing is cut off
// or scrolled sideways. Changing a table's display drops its built-in semantics,
// so the elements state their roles (role="table", "row", "cell"…), and a cell
// that needs its column's name there carries it in a PHONE_ONLY span.

/** Section headings of the queues: a decided row that leaves the list hands its focus there. */
export const APPROVALS_HEADING_ID = "approvals-title";
export const MODERATION_HEADING_ID = "moderation-title";

export const TABLE_SHELL = "relative rounded-paper border border-rule-strong bg-paper-sheet sm:overflow-x-auto";
export const TABLE = "w-full border-collapse text-left max-sm:block";
export const THEAD = "border-b border-rule bg-paper-board/60 max-sm:sr-only";
export const TBODY = "max-sm:block";
export const TH = cn(LABEL, "whitespace-nowrap px-4 py-3 font-medium");
export const TR =
  "border-b border-rule last:border-b-0 transition-colors duration-120 ease-out hover:bg-paper-wash/60 max-sm:flex max-sm:flex-col max-sm:gap-2.5 max-sm:p-4";
export const TD = cn(SMALL, "px-4 py-3 align-top max-sm:p-0");
/** A full-width row under another one (an open editor or drawer); stays hidden while it has `hidden`. */
export const TR_WIDE = "border-b border-rule bg-paper-board/40 last:border-b-0 max-sm:[&:not([hidden])]:block";
export const PHONE_ONLY = "sm:hidden";

/** Parse a 1-based page number from searchParams, defaulting to 1. */
export function parsePage(raw: string | string[] | undefined): number {
  const first = Array.isArray(raw) ? raw[0] : raw;
  const n = first ? Number.parseInt(first, 10) : 1;
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

/** Clamp a 1-based page number to [1, totalPages]. */
export function clampPage(page: number, totalItems: number, pageSize: number): {
  page: number;
  totalPages: number;
  start: number;
  end: number;
} {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const clamped = Math.min(Math.max(1, page), totalPages);
  const start = (clamped - 1) * pageSize;
  const end = Math.min(totalItems, start + pageSize);
  return { page: clamped, totalPages, start, end };
}

export function AdminPagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  hrefForPage,
  className,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  hrefForPage: (page: number) => string;
  className?: string;
}) {
  if (totalPages <= 1) return null;
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <nav
      aria-label="Pagination"
      className={cn("mt-4 flex flex-wrap items-center justify-between gap-3", className)}
    >
      <p className={cn(META, TABULAR)}>
        Showing {start.toLocaleString("en-US")}–{end.toLocaleString("en-US")} of {totalItems.toLocaleString("en-US")}
      </p>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link href={hrefForPage(page - 1)} className={buttonClass({ variant: "secondary", size: "xs" })}>
            <ChevronLeft aria-hidden="true" strokeWidth={1.5} />
            Previous
          </Link>
        ) : (
          <span role="link" aria-disabled="true" className={buttonClass({ variant: "secondary", size: "xs" })}>
            <ChevronLeft aria-hidden="true" strokeWidth={1.5} />
            Previous
          </span>
        )}
        <span className={cn(META, TABULAR, "px-1")}>
          Page {page.toLocaleString("en-US")} of {totalPages.toLocaleString("en-US")}
        </span>
        {page < totalPages ? (
          <Link href={hrefForPage(page + 1)} className={buttonClass({ variant: "secondary", size: "xs" })}>
            Next
            <ChevronRight aria-hidden="true" strokeWidth={1.5} />
          </Link>
        ) : (
          <span role="link" aria-disabled="true" className={buttonClass({ variant: "secondary", size: "xs" })}>
            Next
            <ChevronRight aria-hidden="true" strokeWidth={1.5} />
          </span>
        )}
      </div>
    </nav>
  );
}
