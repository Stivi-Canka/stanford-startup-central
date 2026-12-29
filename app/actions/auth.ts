"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/components/auth/landing";
import { createClient } from "@/lib/supabase/server";

/**
 * Sign out on the server (clears the session cookies), then go home, or to the
 * same-site path in a hidden `next` field. Use as a form action:
 * <form action={signOut}><button>Sign out</button></form>, so it works before
 * JavaScript loads.
 */
export async function signOut(formData?: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) console.error("Sign out failed:", error.code, error.message);
  revalidatePath("/", "layout");
  redirect(safeNextPath(formData?.get("next")?.toString()) ?? "/");
}
