"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

/** The site's sections, for marking the current one. */
export type NavSection = "startups" | "dashboard" | "settings";

/** "page" on the section's own page, "true" elsewhere in it, else undefined. */
function currentFor(section: NavSection, path: string | null): "page" | "true" | undefined {
  if (!path) return undefined;
  const at = (base: string) => (path === base ? "page" : path.startsWith(`${base}/`) ? "true" : undefined);
  if (section === "startups") return at("/startups");
  if (section === "settings") return at("/dashboard/account");
  // Settings (/dashboard/account) is marked on its own item, not on Dashboard.
  if (path === "/dashboard/account" || path.startsWith("/dashboard/account/")) return undefined;
  return at("/dashboard");
}

type Props = {
  href: string;
  /** View transition types for this navigation (["to-sheet"] from the homepage). */
  transitionTypes?: string[];
  section: NavSection;
  className?: string;
  /** Added when this is the current section. */
  currentClassName?: string;
  children: React.ReactNode;
};

function CurrentNavLink({ href, section, className, currentClassName, transitionTypes, children }: Props) {
  const current = currentFor(section, usePathname());
  return (
    <Link href={href} transitionTypes={transitionTypes} aria-current={current} className={cn(className, current && currentClassName)}>
      {children}
    </Link>
  );
}

/**
 * A header or menu link that marks its section as current (aria-current, and
 * `currentClassName`). The path is only known at request time on dynamic
 * routes, so the link prerenders plain and the mark streams in.
 */
export function NavLink(props: Props) {
  return (
    <Suspense
      fallback={
        <Link href={props.href} transitionTypes={props.transitionTypes} className={props.className}>
          {props.children}
        </Link>
      }
    >
      <CurrentNavLink {...props} />
    </Suspense>
  );
}

type SignInProps = { className?: string; transitionTypes?: string[]; children?: React.ReactNode };

function CurrentSignInLink({ className, transitionTypes, children }: SignInProps) {
  const path = usePathname();
  // Come back here after signing in, except from the landing page and the auth pages.
  const back = path && path !== "/" && !path.startsWith("/auth") && path.startsWith("/") && !path.startsWith("//");
  return (
    <Link
      href={back ? `/auth/login?next=${encodeURIComponent(path)}` : "/auth/login"}
      transitionTypes={transitionTypes}
      className={className}
    >
      {children}
    </Link>
  );
}

/** "Sign in", returning to the current page afterwards (a same-site ?next=). */
export function SignInLink({ className, transitionTypes, children = "Sign in" }: SignInProps) {
  return (
    <Suspense
      fallback={
        <Link href="/auth/login" transitionTypes={transitionTypes} className={className}>
          {children}
        </Link>
      }
    >
      <CurrentSignInLink className={className} transitionTypes={transitionTypes}>
        {children}
      </CurrentSignInLink>
    </Suspense>
  );
}
