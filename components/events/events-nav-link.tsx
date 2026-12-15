"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";
import { EVENTS_PATH } from "./format";

type Props = { className?: string; currentClassName?: string; children?: React.ReactNode };

function CurrentEventsLink({ className, currentClassName, children }: Props) {
  const path = usePathname();
  const current = path === EVENTS_PATH ? "page" : path.startsWith(`${EVENTS_PATH}/`) ? "true" : undefined;
  return (
    <Link href={EVENTS_PATH} aria-current={current} className={cn(className, current && currentClassName)}>
      {children}
    </Link>
  );
}

/**
 * "Events" in the header and the phone menu, marked current on /events and
 * event pages like RolesNavLink. The path is known only at request time, so
 * the link prerenders plain and the mark streams in.
 */
export function EventsNavLink({ className, currentClassName, children = "Events" }: Props) {
  return (
    <Suspense
      fallback={
        <Link href={EVENTS_PATH} className={className}>
          {children}
        </Link>
      }
    >
      <CurrentEventsLink className={className} currentClassName={currentClassName}>
        {children}
      </CurrentEventsLink>
    </Suspense>
  );
}
