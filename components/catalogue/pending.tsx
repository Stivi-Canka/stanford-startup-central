"use client";

import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, useTransition } from "react";
import { cn } from "@/lib/utils";

// Feedback while a search, filter or sort change loads. Client navigations are
// transitions, so the old folders stay on screen until the new ones arrive; on
// a slow connection a click would look like it did nothing. The controls report
// their pending navigation here and the results fade (CatalogueResultsFrame).
// Visual only: the links and URLs are the same as without it.

type Pending = {
  pending: boolean;
  navigate: (href: string, mode: "push" | "replace") => void;
  setLinkPending: (pending: boolean) => void;
};

const PendingContext = createContext<Pending | null>(null);

/** Wraps the controls and the results, so a change in one dims the other. */
export function CataloguePendingProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [transitionPending, startTransition] = useTransition();
  const [linkPending, setLinkPending] = useState(false);
  const navigate = useCallback(
    (href: string, mode: "push" | "replace") =>
      startTransition(() => (mode === "push" ? router.push(href, { scroll: false }) : router.replace(href, { scroll: false }))),
    [router],
  );
  return (
    <PendingContext.Provider value={{ pending: transitionPending || linkPending, navigate, setLinkPending }}>
      {children}
    </PendingContext.Provider>
  );
}

/** Navigate within the catalogue, reporting the wait. Outside the provider (the static fallback) it's a plain router call. */
export function useCatalogueNavigate() {
  const router = useRouter();
  const context = useContext(PendingContext);
  return (
    context?.navigate ??
    ((href: string, mode: "push" | "replace") =>
      mode === "push" ? router.push(href, { scroll: false }) : router.replace(href, { scroll: false }))
  );
}

/** Rendered inside a catalogue <Link>: reports that link's pending navigation. */
export function LinkPending() {
  const { pending } = useLinkStatus();
  const setLinkPending = useContext(PendingContext)?.setLinkPending;
  useEffect(() => {
    if (!setLinkPending || !pending) return;
    setLinkPending(true);
    return () => setLinkPending(false);
  }, [pending, setLinkPending]);
  return null;
}

/** A catalogue link (scroll kept) that reports its pending navigation. */
export function CatalogueLink({ children, ...props }: Omit<React.ComponentProps<typeof Link>, "scroll">) {
  return (
    <Link {...props} scroll={false}>
      {children}
      <LinkPending />
    </Link>
  );
}

/**
 * The results' wrapper: fades to 60% while a change loads. The fade waits
 * 150ms, so fast (prefetched) changes never flicker.
 */
export function CatalogueResultsFrame({ className, children }: { className?: string; children: React.ReactNode }) {
  const pending = useContext(PendingContext)?.pending ?? false;
  return (
    <div
      data-pending={pending || undefined}
      aria-busy={pending || undefined}
      className={cn(
        "transition-opacity duration-200 ease-out data-[pending=true]:opacity-60 data-[pending=true]:delay-150 motion-reduce:duration-0",
        className,
      )}
    >
      {children}
    </div>
  );
}
