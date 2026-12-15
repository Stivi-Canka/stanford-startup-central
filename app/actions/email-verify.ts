"use server";

import { revalidatePath } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";

// Confirms a secondary Stanford email from its one-time link (/email/verify).
// Only ever runs from the page's form (a POST), never on opening the link, so
// mail scanners that prefetch links can't use up the token. The token is the
// proof, so it works signed out too (verify_secondary_email is anon-callable).

export type VerifyEmailState = { status: "idle" | "ok" | "expired" | "wrong_account" | "error" };

/** Same shape the database accepts for a token. */
const TOKEN = /^[A-Za-z0-9_-]{32,128}$/;

export async function confirmSecondaryEmail(_prev: VerifyEmailState, formData: FormData): Promise<VerifyEmailState> {
  const raw = formData.get("token");
  const token = typeof raw === "string" ? raw.trim() : "";
  if (!TOKEN.test(token)) return { status: "expired" };

  const session = await createClient();
  const { data: claims } = await session.auth.getClaims();
  const supabase = claims?.claims?.sub ? session : await createPublicClient();

  const { data, error } = await supabase.rpc("verify_secondary_email", { verify_token: token });
  if (error) {
    // Signed in as another account than the one that asked for the link.
    if (error.hint === "wrong_account") return { status: "wrong_account" };
    console.error("confirmSecondaryEmail failed:", error.code, error.message);
    return { status: "error" };
  }
  if (data !== true) return { status: "expired" };

  // The Stanford-verified badge shows across the site.
  revalidatePath("/", "layout");
  return { status: "ok" };
}
