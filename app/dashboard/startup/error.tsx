"use client";

import Link from "next/link";
import { useEffect } from "react";
import { APP_BUTTON, AppSection } from "@/components/app/ui";

// Unexpected errors on the founder pages, in the app system. The dashboard
// layout (header, background) stays; only the page area is replaced.
export default function FounderPagesError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <AppSection as="div" title="Something went wrong" className="mt-4" bodyClassName="grid justify-items-start gap-4 pt-6">
      <p role="alert" className="max-w-prose text-sm text-app-muted">
        This page couldn&apos;t load. Try again, or go back to your dashboard.
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => retry()} className={APP_BUTTON.primary}>
          Try again
        </button>
        <Link href="/dashboard" className={APP_BUTTON.secondary}>
          Back to dashboard
        </Link>
      </div>
    </AppSection>
  );
}
