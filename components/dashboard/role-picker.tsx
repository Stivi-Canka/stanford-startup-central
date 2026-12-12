import { RolePickerForm } from "@/components/auth/role-picker-form";
import { H2, META } from "@/components/paper/tokens";
import type { Viewer } from "@/lib/auth";
import { cn } from "@/lib/utils";

/**
 * /dashboard for accounts without a type (older ones, or legacy "general"):
 * Founder or Investor on paper, then Continue to that dashboard.
 * Uses h2 because MastheadPage owns the page <h1> ("Dashboard").
 */
export function RolePicker({ viewer }: { viewer: Viewer }) {
  return (
    <div className="w-full max-w-[640px]">
      <h2 className={H2}>Choose your account type</h2>
      <p className="mt-2 text-[15px] leading-[22px] text-ink-2">
        Pick how you&apos;re using Stanford Startup Central. You can change this anytime in Settings.
      </p>
      <div className="mt-6">
        <RolePickerForm />
      </div>
      {viewer.email && (
        <p className={cn(META, "mt-10 border-t border-rule pt-4")}>
          Signed in as <span className="break-all text-ink-2">{viewer.email}</span>
        </p>
      )}
    </div>
  );
}
