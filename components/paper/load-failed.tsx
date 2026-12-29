"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { cn } from "@/lib/utils";
import { Button, type ButtonSize } from "./button";

/**
 * "Try again" for data that didn't load: asks the server for the page again
 * without leaving it, so the scroll position and anything typed stay.
 */
export function TryAgain({ size = "xs", className }: { size?: ButtonSize; className?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="secondary"
      size={size}
      loading={pending}
      loadingLabel="Loading…"
      onClick={() => startTransition(() => router.refresh())}
      className={className}
    >
      Try again
    </Button>
  );
}

/** One quiet line for a part of a page that didn't load, with the way to fix it. */
export function LoadFailed({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div role="alert" className={cn("flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm leading-5 text-ink-2", className)}>
      <p>{children}</p>
      <TryAgain />
    </div>
  );
}
