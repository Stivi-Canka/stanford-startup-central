"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/startups", label: "Startups" },
  { href: "/founders", label: "Founders" },
  { href: "/investors", label: "Investors" },
];

function LinkList({ path, className }: { path: string | null; className?: string }) {
  return (
    <ul className={cn("flex items-center gap-1", className)}>
      {LINKS.map(({ href, label }) => {
        const current = path !== null && (path === href || path.startsWith(`${href}/`));
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-sm text-zinc-200 underline-offset-[6px] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200",
                current && "text-white underline decoration-amber-200/80 decoration-2",
              )}
            >
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function CurrentLinkList({ className }: { className?: string }) {
  return <LinkList path={usePathname()} className={className} />;
}

/**
 * The site's main links. The current section is marked (aria-current) and
 * underlined in gold. Laid out by the parent: in the header row on wider
 * screens, in a row of their own on phones. The path is only known at request
 * time on dynamic routes, so the links prerender plain and the mark streams in.
 */
export function NavLinks({ className }: { className?: string }) {
  return (
    <Suspense fallback={<LinkList path={null} className={className} />}>
      <CurrentLinkList className={className} />
    </Suspense>
  );
}
