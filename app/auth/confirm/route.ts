import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/components/auth/landing";
import { type EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";

/**
 * Where to go after confirming: `next` when it points within this site, else
 * home. Email templates may pass it as a full URL on this site, or as this
 * route's own URL (when `next` is the sign-up's redirect URL), so both are
 * unwrapped to a path. Anything on another domain is ignored.
 */
function nextPath(raw: string | null, origin: string, depth = 0): string {
  if (!raw) return "/";
  let url: URL;
  try {
    url = new URL(raw, origin);
  } catch {
    return "/";
  }
  if (url.origin !== origin) return "/";
  if (url.pathname === "/auth/confirm") {
    return depth < 2 ? nextPath(url.searchParams.get("next"), origin, depth + 1) : "/";
  }
  return safeNextPath(`${url.pathname}${url.search}${url.hash}`) ?? "/";
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const next = nextPath(searchParams.get("next"), origin);

  if ((token_hash && type) || code) {
    const supabase = await createClient();

    // Links built from the token hash, or (with the default email template) a
    // PKCE code from Supabase's own verify step.
    const { error } =
      token_hash && type
        ? await supabase.auth.verifyOtp({ type, token_hash })
        : await supabase.auth.exchangeCodeForSession(code!);
    if (!error) {
      redirect(next);
    } else {
      // redirect the user to an error page with some instructions
      redirect(`/auth/error?error=${encodeURIComponent(error.message)}`);
    }
  }

  // redirect the user to an error page with some instructions
  redirect(`/auth/error?error=${encodeURIComponent("No token hash or type")}`);
}
