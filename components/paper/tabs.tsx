import Link from "next/link";
import { ViewTransition } from "react";
import { cn } from "@/lib/utils";
import { TabRow } from "./tab-row";
import { FOCUS } from "./tokens";

// Tabs (DESIGN.md): page-level navigation over a 1px rule; the current tab is
// marked with an ink rule and a stronger label. Links, so each tab has its own URL;
// the current one has aria-current="page". Following one slides the ink rule to
// its new place (the tab-line rules in globals.css); nothing else in the row moves.

/** Marks a navigation as a move along a tab row, so only those slide the rule. */
const TAB_CHANGE = "tab-change";

export type Tab = {
  href: string;
  label: string;
  current?: boolean;
  count?: number;
  disabled?: boolean;
};

/**
 * 4px of padding each side gives the focus ring room off the letters; the row's
 * -4px margin keeps the first label on the content edge, and the underline is
 * drawn inside the padding so it stays as wide as the text.
 */
const TAB =
  "relative inline-flex h-10 items-center gap-2 rounded-control px-1 text-sm font-medium leading-5 [@media(pointer:coarse)]:h-11 after:absolute after:inset-x-1 after:bottom-0 after:h-0.5 after:content-['']";

/**
 * The label with the current tab's semibold width held in every tab, so
 * switching tabs never moves the ones after it. The visible label is centred
 * in that width, so the spare pixel or two splits evenly on both sides.
 */
function TabLabel({ children }: { children: string }) {
  return (
    <span className="inline-grid justify-items-center">
      <span className="col-start-1 row-start-1">{children}</span>
      <span aria-hidden="true" className="invisible col-start-1 row-start-1 font-semibold">
        {children}
      </span>
    </span>
  );
}

export function Tabs({
  tabs,
  label,
  className,
  name = "page",
}: {
  tabs: Tab[];
  label: string;
  className?: string;
  /** Tells rows on the same page apart: the page's own tabs keep the default. */
  name?: string;
}) {
  return (
    <nav aria-label={label} className={cn("border-b border-rule", className)}>
      <TabRow current={tabs.find((tab) => tab.current)?.href ?? null} className="-mx-1 -mb-px flex gap-2.5 sm:gap-3">
        {tabs.map((tab) => (
          <li key={tab.href} className="shrink-0">
            {tab.disabled ? (
              <span aria-disabled="true" className={cn(TAB, "cursor-not-allowed text-ink-3")}>
                <TabLabel>{tab.label}</TabLabel>
                {tab.count !== undefined && (
                  <span className="font-mono text-xs font-normal tabular-nums text-ink-3">{tab.count}</span>
                )}
              </span>
            ) : (
              <Link
                href={tab.href}
                aria-current={tab.current ? "page" : undefined}
                transitionTypes={[TAB_CHANGE]}
                className={cn(
                  TAB,
                  "transition-colors duration-120 ease-out after:transition-colors after:duration-120 after:ease-out active:text-ink",
                  tab.current
                    ? "font-semibold text-ink"
                    : "text-ink-3 hover:text-ink hover:after:h-px hover:after:bg-rule-strong",
                  FOCUS,
                  "focus-visible:-outline-offset-2",
                )}
              >
                <TabLabel>{tab.label}</TabLabel>
                {tab.count !== undefined && (
                  <span
                    className={cn(
                      "font-mono text-xs font-normal tabular-nums",
                      tab.current ? "text-ink-2" : "text-ink-3",
                    )}
                  >
                    {tab.count}
                  </span>
                )}
                {tab.current && (
                  <ViewTransition name={`tab-line-${name}`} share={{ [TAB_CHANGE]: "tab-line", default: "none" }} default="none">
                    <span aria-hidden="true" className="absolute inset-x-1 bottom-0 h-0.5 bg-ink" />
                  </ViewTransition>
                )}
              </Link>
            )}
          </li>
        ))}
      </TabRow>
    </nav>
  );
}
