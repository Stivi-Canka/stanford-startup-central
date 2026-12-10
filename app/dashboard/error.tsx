"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Button, buttonClass } from "@/components/paper/button";
import { Notice } from "@/components/paper/notice";

// Unexpected errors on any dashboard page (founder, investor, Settings). It
// sits inside the dashboard layout, so the header and the sheet stay and only
// the page area is replaced, with the same message as the site's other error
// pages (Notice). It never shows the error itself; server errors arrive with a
// digest that matches the server logs.
export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  const pathname = usePathname();

  useEffect(() => {
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
    console.error(digest ? `Dashboard error (digest ${digest})` : "Dashboard error", error);
  }, [error]);

  // On /dashboard itself, going "back" is the same page: Try again covers it.
  return (
    <Notice
      as="div"
      role="alert"
      title="Something went wrong"
      actions={
        <>
          <Button onClick={() => retry()}>Try again</Button>
          {pathname !== "/dashboard" && (
            <Link href="/dashboard" className={buttonClass({ variant: "secondary" })}>
              Back to dashboard
            </Link>
          )}
        </>
      }
    >
      This page couldn&apos;t load.
    </Notice>
  );
}
