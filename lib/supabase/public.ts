import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { io } from "next/cache";
import type { Database } from "./database.types";

/**
 * A server-side client that reads public data as `anon`, without the session
 * cookie: for data anyone may read (RLS still applies), where reading cookies
 * would be wasted or unwanted, such as generateMetadata. Create one per call.
 * Like createClient() in ./server.ts it awaits io() first, because supabase-js
 * reads the clock (see CLAUDE.md).
 */
export async function createPublicClient() {
  await io();
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  );
}
