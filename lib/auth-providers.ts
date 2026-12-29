import "server-only";

import { cacheLife } from "next/cache";

// Which sign-in providers this Supabase project offers, read from its public
// Auth settings, so "Continue with Google" appears once the provider is
// configured in the dashboard and never leads to an error page before that.

/** Whether Google sign-in is configured (checked again every few minutes). */
export async function googleEnabled(): Promise<boolean> {
  "use cache";
  cacheLife("minutes");
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const settings: unknown = await response.json();
    const external = (settings as { external?: { google?: unknown } } | null)?.external;
    return external?.google === true;
  } catch (error) {
    console.error("Reading the Auth settings failed:", error instanceof Error ? error.message : error);
    return false;
  }
}
