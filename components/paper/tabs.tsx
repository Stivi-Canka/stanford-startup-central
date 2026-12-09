import Link from "next/link";
import { cn } from "@/lib/utils";
import { FOCUS } from "./tokens";

// Tabs (DESIGN.md §6.8): page-level navigation drawn as tabs over a 1px rule.
// Links, so each tab has its own URL; the current one has aria-current="page".

export type Tab = { href: string; label: string; current?: boolean; count?: number };

export function Tabs({ tabs, label, className }: { tabs: Tab[]; label: string; className?: string }) {
  return (
    <nav aria-label={label} className={cn("border-b border-rule", className)}>
      <ul className="-mb-px flex gap-5 overflow-x-auto">
        {tabs.map((tab) => (
          <li key={tab.href} className="shrink-0">
            <Link
              href={tab.href}
              aria-current={tab.current ? "page" : undefined}
              className={cn(
                "inline-flex h-10 items-center gap-2 border-b-2 px-1 text-[15px] transition-colors duration-120 ease-out [@media(pointer:coarse)]:h-11",
                tab.current
                  ? "border-ink font-semibold text-ink"
                  : "border-transparent font-medium text-ink-2 hover:text-ink",
                FOCUS,
                "focus-visible:-outline-offset-2",
              )}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span className="font-mono text-xs font-normal tabular-nums text-ink-3">{tab.count}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
