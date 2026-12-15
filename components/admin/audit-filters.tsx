import Link from "next/link";
import { FOCUS } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

// A row of filter links for the admin lists (audit log, moderation queue).
// Plain links, so every filter has its own shareable URL; the current one
// is marked with ink, weight and aria-current.

export type FilterLink = { href: string; label: string; current: boolean };

export function FilterLinks({ links, label, className }: { links: FilterLink[]; label: string; className?: string }) {
  return (
    <nav aria-label={label} className={className}>
      <ul className="flex flex-wrap gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={link.current ? "page" : undefined}
              className={cn(
                "inline-flex h-8 items-center rounded-control border px-3 text-sm transition-colors duration-120 ease-out [@media(pointer:coarse)]:h-11",
                link.current
                  ? "border-ink bg-paper-board font-semibold text-ink"
                  : "border-rule text-ink-2 hover:border-rule-strong hover:text-ink",
                FOCUS,
              )}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
