import Link from "next/link";
import { cn } from "@/lib/utils";
import { FOCUS } from "./tokens";

// Tabs (DESIGN.md): page-level navigation over a 1px rule; the current tab is
// marked with an ink rule and a stronger label. Links, so each tab has its own URL;
// the current one has aria-current="page".

export type Tab = {
  href: string;
  label: string;
  current?: boolean;
  count?: number;
  disabled?: boolean;
};

export function Tabs({ tabs, label, className }: { tabs: Tab[]; label: string; className?: string }) {
  return (
    <nav aria-label={label} className={cn("border-b border-rule", className)}>
      <ul className="-mb-px flex gap-6 overflow-x-auto">
        {tabs.map((tab) => (
          <li key={tab.href} className="shrink-0">
            {tab.disabled ? (
              <span
                aria-disabled="true"
                className="inline-flex h-10 cursor-not-allowed items-center gap-2 text-sm font-medium leading-5 text-ink-3 [@media(pointer:coarse)]:h-11"
              >
                {tab.label}
                {tab.count !== undefined && (
                  <span className="font-mono text-xs font-normal tabular-nums text-ink-3">{tab.count}</span>
                )}
              </span>
            ) : (
              <Link
                href={tab.href}
                aria-current={tab.current ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center gap-2 text-sm font-medium leading-5 transition-colors duration-120 ease-out active:text-ink [@media(pointer:coarse)]:h-11",
                  tab.current ? "font-semibold text-ink shadow-[inset_0_-2px_var(--ink)]" : "text-ink-3 hover:text-ink hover:shadow-[inset_0_-1px_var(--rule-strong)]",
                  FOCUS,
                  "focus-visible:-outline-offset-2",
                )}
              >
                {tab.label}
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
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
