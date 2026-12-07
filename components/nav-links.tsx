"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/startups", label: "Startups" },
  { href: "/founders", label: "Founders" },
];

type Variant = "inline" | "menu";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200";

function LinkList({ path, variant, className }: { path: string | null; variant: Variant; className?: string }) {
  const menu = variant === "menu";
  return (
    <ul className={cn(menu ? "flex flex-col" : "flex items-center gap-1", className)}>
      {LINKS.map(({ href, label }) => {
        const current = path !== null && (path === href || path.startsWith(`${href}/`));
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className={cn(
                FOCUS,
                menu
                  ? // Large tap targets (48px), the current page marked with a gold bar.
                    "flex min-h-12 items-center rounded-md border-l-2 border-transparent px-3 text-base text-zinc-200 transition-colors hover:bg-white/5 hover:text-white"
                  : "rounded-md px-2.5 py-1.5 text-sm text-zinc-200 underline-offset-[6px] transition-colors hover:text-white",
                current &&
                  (menu
                    ? "border-amber-200/80 bg-white/[0.04] font-medium text-white"
                    : "text-white underline decoration-amber-200/80 decoration-2"),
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

function CurrentLinkList(props: { variant: Variant; className?: string }) {
  return <LinkList path={usePathname()} {...props} />;
}

/**
 * The site's main links (Startups, Founders). The current section is marked
 * (aria-current): underlined in gold in the header row (`"inline"`), or with a
 * gold bar in the phone menu (`"menu"`, stacked, large tap targets). The path
 * is only known at request time on dynamic routes, so the links prerender
 * plain and the mark streams in.
 */
export function NavLinks({ variant = "inline", className }: { variant?: Variant; className?: string }) {
  return (
    <Suspense fallback={<LinkList path={null} variant={variant} className={className} />}>
      <CurrentLinkList variant={variant} className={className} />
    </Suspense>
  );
}
