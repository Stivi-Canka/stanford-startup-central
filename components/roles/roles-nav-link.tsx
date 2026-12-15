"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { ROLES_PATH } from "@/components/roles/board-params";
import { cn } from "@/lib/utils";

type Props = { className?: string; currentClassName?: string; children?: React.ReactNode };

function CurrentRolesLink({ className, currentClassName, children }: Props) {
  const path = usePathname();
  const current = path === ROLES_PATH ? "page" : undefined;
  return (
    <Link href={ROLES_PATH} aria-current={current} className={cn(className, current && currentClassName)}>
      {children}
    </Link>
  );
}

/**
 * "Open roles" in the header and the phone menu, marked current on /roles like
 * NavLink marks its sections. The path is known only at request time, so the
 * link prerenders plain and the mark streams in.
 */
export function RolesNavLink({ className, currentClassName, children = "Open roles" }: Props) {
  return (
    <Suspense
      fallback={
        <Link href={ROLES_PATH} className={className}>
          {children}
        </Link>
      }
    >
      <CurrentRolesLink className={className} currentClassName={currentClassName}>
        {children}
      </CurrentRolesLink>
    </Suspense>
  );
}
