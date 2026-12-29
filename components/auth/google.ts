import { confirmUrl } from "@/components/auth/landing";
import { createClient } from "@/lib/supabase/client";

// Google through Supabase Auth, basic scopes only. Both calls leave the page
// for Google and come back through /auth/confirm, like an email link.

const SCOPES = "openid email profile";

function options(next: string) {
  return {
    // `via` tells /auth/confirm this isn't an email link, for its error messages.
    redirectTo: `${confirmUrl(window.location.origin, next)}&via=google`,
    scopes: SCOPES,
    // People often have a personal and a Stanford account: let them pick.
    queryParams: { prompt: "select_account" },
  };
}

/** Sign in (or up) with Google, then go to `next`. */
export function signInWithGoogle(next: string) {
  return createClient().auth.signInWithOAuth({ provider: "google", options: options(next) });
}

/** Add Google to the signed-in account, then come back to `next`. Never creates another account. */
export function connectGoogle(next: string) {
  return createClient().auth.linkIdentity({ provider: "google", options: options(next) });
}
