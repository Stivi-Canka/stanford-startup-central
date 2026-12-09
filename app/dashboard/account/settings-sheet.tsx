import { signOut } from "@/app/actions/auth";
import { buttonClass } from "@/components/paper/button";
import { DOSSIER_SHEET } from "@/components/paper/dossier";
import { H1, META } from "@/components/paper/tokens";
import type { Viewer } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { AccountTypeForm, DisplayNameForm, PasswordForm } from "./settings-forms";

// The Settings sheet's pieces. No session reads here: the page passes the viewer.

/** One paper sheet, max 720px, centred, with the page title. */
export function SettingsSheet({ children }: { children: React.ReactNode }) {
  return (
    <div className={cn(DOSSIER_SHEET, "mx-auto w-full max-w-[720px]")}>
      <h1 className={H1}>Settings</h1>
      {children}
    </div>
  );
}

/** A settings section: its title, then its content, under a rule. */
function SettingsSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`${id}-title`} className="border-t border-rule py-8 last:pb-0">
      <h2 id={`${id}-title`} className="text-lg font-semibold leading-6 tracking-[-0.01em] text-ink">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** The five sections for `viewer`. */
export function SettingsContent({ viewer }: { viewer: Pick<Viewer, "email" | "role" | "displayName"> }) {
  return (
    <div className="mt-8">
      <SettingsSection id="account-type" title="Account type">
        <AccountTypeForm current={viewer.role} />
      </SettingsSection>

      <SettingsSection id="display-name" title="Display name">
        <DisplayNameForm current={viewer.displayName} />
      </SettingsSection>

      <SettingsSection id="email" title="Email">
        <p className="break-all text-[15px] leading-[22px] text-ink">{viewer.email ?? "No email address on this account."}</p>
        <p className={cn(META, "mt-1.5")}>You sign in with this address.</p>
      </SettingsSection>

      <SettingsSection id="password" title="Password">
        <PasswordForm />
      </SettingsSection>

      <SettingsSection id="sign-out" title="Sign out">
        <form action={signOut} className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="submit" className={buttonClass({ variant: "secondary" })}>
            Sign out
          </button>
          <p className={META}>Signs you out on every device.</p>
        </form>
      </SettingsSection>
    </div>
  );
}

const BAR = "rounded-[1px] bg-rule/80";

/** Static blocks while the session loads (no shimmer): the five sections with their fields and buttons. */
export function SettingsSkeleton() {
  const section = (title: string, body: React.ReactNode) => (
    <div className="border-t border-rule py-8 last:pb-0">
      <div className={cn(BAR, "h-4", title)} />
      <div className="mt-5">{body}</div>
    </div>
  );
  const field = <div className="h-10 w-full max-w-md rounded-md border border-rule bg-paper-sheet [@media(pointer:coarse)]:h-11" />;
  const button = (width: string) => <div className={cn("mt-5 h-10 rounded-md bg-rule/60 [@media(pointer:coarse)]:h-11", width)} />;
  return (
    <div role="status" aria-label="Loading your settings" className="mt-8">
      <div aria-hidden="true">
        {section(
          "w-32",
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="h-[148px] rounded-[2px] border border-rule bg-paper-board" />
              <div className="h-[148px] rounded-[2px] border border-rule bg-paper-board" />
            </div>
            {button("w-40")}
          </>,
        )}
        {section(
          "w-28",
          <>
            <div className={cn(BAR, "mb-2 h-3 w-24")} />
            {field}
            {button("w-40")}
          </>,
        )}
        {section("w-14", <div className={cn(BAR, "h-4 w-56")} />)}
        {section(
          "w-24",
          <>
            <div className={cn(BAR, "mb-2 h-3 w-28")} />
            {field}
            <div className={cn(BAR, "mb-2 mt-5 h-3 w-40")} />
            {field}
            {button("w-36")}
          </>,
        )}
        {section("w-20", <div className="h-10 w-24 rounded-md bg-rule/60 [@media(pointer:coarse)]:h-11" />)}
      </div>
    </div>
  );
}
