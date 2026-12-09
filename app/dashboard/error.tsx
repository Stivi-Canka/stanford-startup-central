"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Button, buttonClass } from "@/components/paper/button";
import { DotPatch } from "@/components/paper/empty";
import { H1 } from "@/components/paper/tokens";

// Unexpected errors on any dashboard page (founder, investor, Settings), in
// the Print. It sits inside the dashboard layout, so the header and the paper
// stay and only the page area is replaced. It never shows the error itself;
// server errors arrive with a digest that matches the server logs.
export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  const pathname = usePathname();

  useEffect(() => {
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
    console.error(digest ? `Dashboard error (digest ${digest})` : "Dashboard error", error);
  }, [error]);

  return (
    <div className="flex flex-col items-start">
      <h1 className={H1}>Something went wrong</h1>
      <DotPatch className="mb-5 mt-10" />
      <p role="alert" className="text-base leading-6 text-ink">
        This page couldn&apos;t load.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => retry()}>
          Try again
        </Button>
        {/* On /dashboard itself, going "back" is the same page: Try again covers it. */}
        {pathname !== "/dashboard" && (
          <Link href="/dashboard" className={buttonClass({ variant: "quiet" })}>
            Back to dashboard
          </Link>
        )}
      </div>
    </div>
  );
}
