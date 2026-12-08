import { type EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";
import { DEFAULT_DESTINATION, safeNextPath } from "@/components/auth/landing";
import { createClient } from "@/lib/supabase/server";

// Every link in Supabase's emails (confirm sign-up, reset password) lands here.
// Two shapes:
// - The default templates: Supabase verifies the token first, then sends the
//   browser here with ?code= (PKCE). Exchanging it needs the code verifier the
//   browser stored when it asked for the email, so it only works in that browser.
// - Custom templates with {{ .TokenHash }}: ?token_hash=&type=, verified here,
//   from any browser.
// Either way the session cookies are set on this response, then we go to `next`.

const OTP_TYPES: readonly EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];
const isOtpType = (value: string | null): value is EmailOtpType =>
  value !== null && (OTP_TYPES as readonly string[]).includes(value);

/**
 * Where to go after confirming: `next` when it points within this site, else
 * the dashboard. Email templates may pass it as a full URL on this site, or as
 * this route's own URL (when `next` is the sign-up's redirect URL), so both are
 * unwrapped to a path. Anything on another domain is ignored.
 */
function nextPath(raw: string | null, origin: string, depth = 0): string {
  if (!raw) return DEFAULT_DESTINATION;
  let url: URL;
  try {
    url = new URL(raw, origin);
  } catch {
    return DEFAULT_DESTINATION;
  }
  if (url.origin !== origin) return DEFAULT_DESTINATION;
  if (url.pathname === "/auth/confirm") {
    return depth < 2 ? nextPath(url.searchParams.get("next"), origin, depth + 1) : DEFAULT_DESTINATION;
  }
  return safeNextPath(`${url.pathname}${url.search}${url.hash}`) ?? DEFAULT_DESTINATION;
}

/** Supabase's error codes as the short reasons /auth/error explains. */
function reasonFor(code: string | null | undefined): string {
  switch (code) {
    case "otp_expired":
    case "flow_state_expired":
      return "link_expired";
    case "pkce_code_verifier_not_found":
    case "bad_code_verifier":
      return "other_browser";
    case "flow_state_not_found":
    case "validation_failed":
    case "otp_disabled":
    case "access_denied":
      return "link_invalid";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "rate_limited";
    default: {
      // Anything else is passed on as a short code (letters, digits, underscores).
      const safe = (code ?? "").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 64);
      return safe || "unknown";
    }
  }
}

function errorPath(reason: string, flow: "recovery" | "signup") {
  const params = new URLSearchParams({ error: reason });
  if (flow === "recovery") params.set("flow", "recovery");
  return `/auth/error?${params}`;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type");
  const code = searchParams.get("code");
  const flowId = searchParams.get("sb_flow_id");
  const next = nextPath(searchParams.get("next"), origin);
  // Which email this was, so the error page can offer the right way forward.
  const flow = rawType === "recovery" || next.startsWith("/auth/update-password") ? "recovery" : "signup";

  // Supabase's own verify step reports failures (e.g. an expired link) here as
  // ?error_code=, without a code.
  if (!code && !tokenHash) {
    const upstream = searchParams.get("error_code") ?? searchParams.get("error");
    redirect(errorPath(upstream ? reasonFor(upstream) : "missing_link", flow));
  }
  if (tokenHash && !code && !isOtpType(rawType)) redirect(errorPath("link_invalid", flow));

  const supabase = await createClient();
  const { error } =
    tokenHash && isOtpType(rawType)
      ? await supabase.auth.verifyOtp({ type: rawType, token_hash: tokenHash })
      : await supabase.auth.exchangeCodeForSession(code!, flowId ? { flowId } : undefined);

  if (error) {
    console.error("Email link failed:", error.code ?? error.name, error.message);
    redirect(errorPath(reasonFor(error.code), flow));
  }
  redirect(next);
}
