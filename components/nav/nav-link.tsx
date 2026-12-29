"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

/** The site's sections, for marking the current one. */
export type NavSection = "startups" | "dashboard" | "profile" | "settings" | "notifications" | "admin";

/** "page" on the section's own page, "true" elsewhere in it, else undefined. */
function currentFor(section: NavSection, path: string | null): "page" | "true" | undefined {
  if (!path) return undefined;
  const at = (base: string) => (path === base ? "page" : path.startsWith(`${base}/`) ? "true" : undefined);
  if (section === "startups") return at("/startups");
  if (section === "profile") return at("/dashboard/profile");
  if (section === "settings") return at("/dashboard/account");
  if (section === "notifications") return at("/dashboard/notifications");
  if (section === "admin") return at("/admin");
  if (path === "/dashboard/notifications") return undefined;
  // Profile (/dashboard/profile) and Settings (/dashboard/account) mark their own items, not Dashboard.
  if (path === "/dashboard/profile" || path.startsWith("/dashboard/profile/")) return undefined;
  if (path === "/dashboard/account" || path.startsWith("/dashboard/account/")) return undefined;
  return at("/dashboard");
}

type Props = {
  href: string;
  section: NavSection;
  className?: string;
  /** Added when this is the current section. */
  currentClassName?: string;
  /** A tooltip, for links that show only an icon. */
  title?: string;
  children: React.ReactNode;
};

function CurrentNavLink({ href, section, className, currentClassName, title, children }: Props) {
  const current = currentFor(section, usePathname());
  return (
    <Link href={href} title={title} aria-current={current} className={cn(className, current && currentClassName)}>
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
        <Link href={props.href} title={props.title} className={props.className}>
          {props.children}
        </Link>
      }
    >
      <CurrentNavLink {...props} />
    </Suspense>
  );
}

/**
 * A header link's label holding its semibold (current) width at all times, as
 * Tabs does, so marking the current page never widens the link and shifts the
 * right-aligned row on navigation. The invisible copy is hidden from assistive tech.
 */
export function HeldLabel({ children }: { children: string }) {
  return (
    <span className="inline-grid justify-items-center">
      <span className="col-start-1 row-start-1">{children}</span>
      <span aria-hidden="true" className="invisible col-start-1 row-start-1 font-semibold">
        {children}
      </span>
    </span>
  );
}

type SignInProps = { className?: string; children?: React.ReactNode };

function CurrentSignInLink({ className, children }: SignInProps) {
  const path = usePathname();
  // Come back here after signing in, except from the landing page and the auth pages.
  const back = path && path !== "/" && !path.startsWith("/auth") && path.startsWith("/") && !path.startsWith("//");
  return (
    <Link href={back ? `/auth/login?next=${encodeURIComponent(path)}` : "/auth/login"} className={className}>
      {children}
    </Link>
  );
}

/** "Sign in", returning to the current page afterwards (a same-site ?next=). */
export function SignInLink({ className, children = "Sign in" }: SignInProps) {
  return (
    <Suspense
      fallback={
        <Link href="/auth/login" className={className}>
          {children}
        </Link>
      }
    >
      <CurrentSignInLink className={className}>{children}</CurrentSignInLink>
    </Suspense>
  );
}
