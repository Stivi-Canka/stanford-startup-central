"use client";

import Link from "next/link";
import { LinkPending } from "@/components/catalogue/pending";

// "Clear filters" and "Show more" can disappear once they've done their job
// (the filters are cleared, the last page is shown), and a focused element that
// unmounts drops keyboard focus to <body>. So the link notes where focus should
// go, and the view that renders for its URL moves it there: the search field
// (CatalogueControls) or the first newly shown folder (FolderGrid). Module
// state, like opener.ts: it survives the client navigation in between.

/** The catalogue search field's id, so focus can be moved to it. */
export const CATALOGUE_SEARCH_ID = "catalogue-search";

type Target = { kind: "search" } | { kind: "folder"; index: number };
type Intent = { href: string; target: Target };

let intent: Intent | null = null;

/** Remember that after navigating to `href`, focus should go to `target`. */
export function noteFocusIntent(href: string, target: Target) {
  intent = { href, target };
}

/** The target noted for `href` with this `kind`, once (it's cleared); else null. */
export function takeFocusIntent<K extends Target["kind"]>(href: string, kind: K): Extract<Target, { kind: K }> | null {
  if (!intent || intent.href !== href || intent.target.kind !== kind) return null;
  const { target } = intent;
  intent = null;
  return target as Extract<Target, { kind: K }>;
}

/** Focus the catalogue's search field, if it's on the page. */
export function focusCatalogueSearch() {
  document.getElementById(CATALOGUE_SEARCH_ID)?.focus();
}

/**
 * A link (for Server Components) that, when followed in this tab, notes where
 * focus should go once its URL has rendered: the search field, or the folder
 * at `folderIndex` (the first one "Show more" adds).
 */
export function FocusIntentLink({
  href,
  focus,
  folderIndex = 0,
  className,
  children,
}: {
  href: string;
  focus: "search" | "folder";
  folderIndex?: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      className={className}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        noteFocusIntent(href, focus === "search" ? { kind: "search" } : { kind: "folder", index: folderIndex });
      }}
    >
      {children}
      <LinkPending />
    </Link>
  );
}
