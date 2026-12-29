// Supabase Auth errors in plain words: what happened and what to do next.
// Shared by the browser forms and the account Server Actions.

type AuthErrorLike = { code?: string | null; message?: string; status?: number; name?: string } | null | undefined;

const MESSAGES: Record<string, string> = {
  invalid_credentials: "Wrong email or password.",
  email_not_confirmed: "Confirm your email first.",
  user_already_exists: "An account with this email already exists. Sign in instead.",
  email_exists: "An account with this email already exists. Sign in instead.",
  weak_password: "Choose a longer, harder-to-guess password.",
  same_password: "That's your current password. Choose a different one.",
  over_email_send_rate_limit: "Too many emails were sent just now. Wait a few minutes, then try again.",
  over_request_rate_limit: "Too many attempts. Wait a few minutes, then try again.",
  email_address_invalid: "That email address doesn't look right. Check it and try again.",
  email_address_not_authorized: "We can't send email to this address right now. Try again later.",
  signup_disabled: "New accounts can't be created right now. Try again later.",
  email_provider_disabled: "Signing in with email is turned off right now. Try again later.",
  user_banned: "This account can't sign in.",
  reauthentication_needed: "For your security, sign out and sign in again, then change your password.",
  reauthentication_not_valid: "For your security, sign out and sign in again, then change your password.",
  session_not_found: "Your session has ended. Sign in again.",
  session_expired: "Your session has ended. Sign in again.",
  request_timeout: "That took too long. Check your connection and try again.",
  mfa_verification_failed: "That code didn't work. Enter the newest one.",
  mfa_verification_rejected: "That code didn't work. Enter the newest one.",
  mfa_challenge_expired: "That code didn't work. Enter the newest one.",
  mfa_totp_enroll_not_enabled: "Two-factor isn't switched on for this site yet.",
  too_many_enrolled_mfa_factors: "Remove an authenticator in Settings first.",
  insufficient_aal: "Enter your two-factor code first, then try again.",
  identity_already_exists: "That Google account already belongs to another account here.",
  manual_linking_disabled: "Connecting Google isn't switched on for this site yet.",
  single_identity_not_deletable: "It's your only way to sign in, so it stays.",
};

/** A friendly message for a Supabase Auth error, or `fallback` for anything unexpected. */
export function authErrorMessage(error: AuthErrorLike, fallback = "Something went wrong. Please try again."): string {
  if (!error) return fallback;
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
  // Network failures (offline, blocked) come back as a retryable fetch error.
  if (error.name === "AuthRetryableFetchError" || error.status === 0) {
    return "Couldn't reach the server. Check your connection and try again.";
  }
  if (error.status === 429) return MESSAGES.over_request_rate_limit;
  if (/sending .*email/i.test(error.message ?? "")) {
    return "We couldn't send the email just now. Try again in a few minutes.";
  }
  return fallback;
}

/** Use the browser's email syntax check without opening its validation bubble. */
export function emailProblem(form: HTMLFormElement) {
  const input = form.elements.namedItem("email");
  if (!(input instanceof HTMLInputElement) || input.validity.valid) return null;
  input.focus();
  return input.validity.valueMissing ? "Enter your email address." : "Enter a valid email.";
}
