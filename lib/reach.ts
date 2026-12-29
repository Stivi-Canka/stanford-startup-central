import { unstable_rethrow } from "next/navigation";

/** Shown when a request never reached the server: offline, a dropped connection. */
export const UNREACHABLE = "Couldn't reach the server. Please try again.";

/**
 * Runs a server action from the browser. A request that never arrives comes
 * back as an ordinary error result, so the page keeps what was typed instead of
 * falling to its error page. Redirects and other Next.js signals pass through.
 */
export async function reach<T>(call: () => Promise<T>): Promise<T | { ok: false; error: string }> {
  try {
    return await call();
  } catch (error) {
    unstable_rethrow(error);
    console.warn("A request to the server failed:", error);
    return { ok: false, error: UNREACHABLE };
  }
}
