import { type EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";
import { DEFAULT_DESTINATION, safeNextPath } from "@/components/auth/landing";
import { getViewer, twoFactorPath } from "@/lib/auth";
import { chooseRole } from "@/lib/choose-role";
import { isRole } from "@/lib/profiles";
import { createClient } from "@/lib/supabase/server";

// Every link in Supabase's emails (confirm sign-up, reset password) lands here,
// and so does coming back from Google (signing in, or connecting it in
// Settings). Two shapes:
// - Google and the default email templates: Supabase does its part first, then sends the
//   browser here with ?code= (PKCE). Exchanging it needs the code verifier the
//   browser stored when it started, so it only works in that browser.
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

/** Connecting Google comes back to Settings, which explains what went wrong there. */
const SETTINGS_PATH = "/dashboard/account";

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

type Flow = "recovery" | "signup" | "google";

function errorPath(reason: string, flow: Flow) {
  const params = new URLSearchParams({ error: reason });
  if (flow !== "signup") params.set("flow", flow);
  return `/auth/error?${params}`;
}

/**
 * Google sign-up can't carry the role someone picked on our form, so it comes
 * back in `next` (/onboarding?role=). Record it for an account without one.
 */
async function keepChosenRole(next: string) {
  const role = new URL(next, "http://localhost").searchParams.get("role");
  if (!next.startsWith("/onboarding?") || !isRole(role)) return;
  const viewer = await getViewer();
  if (!viewer || viewer.chosenRoles.length > 0) return;
  const error = await chooseRole(viewer, role);
  if (error) console.error("Keeping the chosen role failed:", error.code, error.message);
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type");
  const code = searchParams.get("code");
  const flowId = searchParams.get("sb_flow_id");
  const next = nextPath(searchParams.get("next"), origin);
  // What this was, so the error page can offer the right way forward.
  const flow: Flow =
    searchParams.get("via") === "google"
      ? "google"
      : rawType === "recovery" || next.startsWith("/auth/update-password")
        ? "recovery"
        : "signup";

  // Supabase's own verify step reports failures (e.g. an expired link) here as
  // ?error_code=, without a code.
  if (!code && !tokenHash) {
    const upstream = searchParams.get("error_code") ?? searchParams.get("error");
    const reason = upstream ? reasonFor(upstream) : "missing_link";
    if (flow === "google" && next.startsWith(SETTINGS_PATH)) redirect(`${SETTINGS_PATH}?google=${reason}#connected-accounts`);
    redirect(errorPath(reason, flow));
  }
  if (tokenHash && !code && !isOtpType(rawType)) redirect(errorPath("link_invalid", flow));

  const supabase = await createClient();
  const { error } =
    tokenHash && isOtpType(rawType)
      ? await supabase.auth.verifyOtp({ type: rawType, token_hash: tokenHash })
      : await supabase.auth.exchangeCodeForSession(code!, flowId ? { flowId } : undefined);

  if (error) {
    console.error("Auth link failed:", error.code ?? error.name, error.message);
    redirect(errorPath(reasonFor(error.code), flow));
  }
  if (flow === "google") await keepChosenRole(next);
  // A new sign-in: someone with an authenticator enters a code first.
  const { data: level } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (level?.nextLevel === "aal2" && level.currentLevel !== "aal2") redirect(twoFactorPath(next));
  redirect(next);
}
