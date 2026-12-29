import { signOut } from "@/app/actions/auth";
import { GoogleButton } from "@/components/auth/google-button";
import { SecondaryEmailSettings, type SecondaryEmail } from "@/components/access/secondary-email";
import { buttonClass } from "@/components/paper/button";
import { SMALL } from "@/components/paper/tokens";
import { googleEnabled } from "@/lib/auth-providers";
import { emailEnabled } from "@/lib/email/config";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

// The ways to verify a Stanford email from an account that signs in with
// another one: connect the Google account behind it, or confirm the address by
// link. Only ways that work on this site today are offered. Reads the session,
// so render it inside <Suspense>.

export async function VerifyOptions({ next }: { /** A same-site path to come back to from Google. */ next: string }) {
  const supabase = await createClient();
  const [google, account, secondary, ready] = await Promise.all([
    googleEnabled(),
    supabase.auth.getUser(),
    supabase.from("secondary_emails").select("email, verified_at").maybeSingle(),
    // Only ask the database when the deployment has email switched on.
    emailEnabled() ? supabase.rpc("email_sending_ready") : null,
  ]);
  if (secondary.error) console.error("Loading secondary email failed:", secondary.error.code, secondary.error.message);
  if (ready?.error) console.error("Checking email sending failed:", ready.error.code, ready.error.message);
  const emailOn = ready !== null && !ready.error && ready.data === true;
  const current: SecondaryEmail | null = secondary.data
    ? { email: secondary.data.email, verified: secondary.data.verified_at !== null }
    : null;

  // Connected, yet the account isn't verified: say why before they try again.
  const connected = account.data.user?.identities?.find((identity) => identity.provider === "google");

  if (!google && !emailOn && !current) {
    return (
      <div>
        <p className={cn(SMALL, "max-w-prose text-ink-2")}>
          This account uses another email. Create one with your stanford.edu or alumni.stanford.edu address instead.
        </p>
        <form action={signOut} className="mt-4">
          <input type="hidden" name="next" value="/auth/sign-up" />
          <button type="submit" className={buttonClass({ variant: "secondary", size: "sm" })}>
            Sign out and start over
          </button>
        </form>
      </div>
    );
  }

  const byEmail = emailOn || current !== null;
  return (
    <div className="flex flex-col gap-6">
      {google && (
        <div>
          {connected ? (
            <p className={cn(SMALL, "mb-3 break-words text-ink-2")}>
              {`${connected.identity_data?.email ?? "Your Google account"} can't verify you. It isn't a Stanford address, or another account uses it.`}
            </p>
          ) : (
            <p className={cn(SMALL, "mb-3 text-ink-2")}>Connect the Google account behind your Stanford email.</p>
          )}
          <GoogleButton mode="connect" next={next} />
        </div>
      )}
      {byEmail && (
        <div className={cn(google && "border-t border-rule pt-6")}>
          {google && <p className={cn(SMALL, "mb-3 text-ink-2")}>Or get a link by email.</p>}
          <SecondaryEmailSettings current={current} emailOn={emailOn} />
        </div>
      )}
    </div>
  );
}
