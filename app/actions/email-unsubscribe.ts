"use server";

import { createPublicClient } from "@/lib/supabase/public";

// One-click unsubscribe from an email link (Milestone 7). No session: the
// token in the link is the proof, and the database checks it (only its hash
// is stored). Runs only from the confirm button, never on GET, so link
// scanners that open the page don't unsubscribe anyone.

export type UnsubscribeScope = "digest" | "notifications";

export type UnsubscribeState =
  | { status: "idle" }
  | { status: "done"; scope: UnsubscribeScope }
  | { status: "expired" }
  | { status: "error"; message: string };

const TOKEN = /^[A-Za-z0-9_-]{32,128}$/;

export async function unsubscribeWithToken(_prev: UnsubscribeState, formData: FormData): Promise<UnsubscribeState> {
  const token = formData.get("token");
  if (typeof token !== "string" || !TOKEN.test(token)) return { status: "expired" };

  const supabase = await createPublicClient();
  const { data, error } = await supabase.rpc("email_unsubscribe", { unsubscribe_token: token });
  if (error) {
    console.error("email_unsubscribe failed:", error.code);
    return { status: "error", message: "Couldn't unsubscribe you. Please try again." };
  }
  if (data === "digest" || data === "notifications") return { status: "done", scope: data };
  return { status: "expired" };
}
