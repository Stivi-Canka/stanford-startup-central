"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { APP_BUTTON, AppPageHeader } from "@/components/app/ui";

// Unexpected errors on any dashboard page (founder, investor, Settings), in
// the app system (DESIGN.md §2). It sits inside the dashboard layout, so the
// header and background stay and only the page area is replaced. It never
// shows the error itself; server errors arrive with a digest that matches the
// server logs.
export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  const pathname = usePathname();

  useEffect(() => {
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
    console.error(digest ? `Dashboard error (digest ${digest})` : "Dashboard error", error);
  }, [error]);

  return (
    <>
      <AppPageHeader
        trail={[{ label: "dashboard", href: "/dashboard" }]}
        title="Something went wrong"
        description="This page couldn't load. Try again, or go back to your dashboard."
      />
      <p role="alert" className="sr-only">
        Something went wrong. This page couldn&apos;t load.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={() => retry()} className={APP_BUTTON.primary}>
          Try again
        </button>
        {/* On /dashboard itself, going "back" is the same page: Try again covers it. */}
        {pathname !== "/dashboard" && (
          <Link href="/dashboard" className={APP_BUTTON.secondary}>
            Back to dashboard
          </Link>
        )}
      </div>
    </>
  );
}
