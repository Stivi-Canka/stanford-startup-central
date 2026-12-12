import { RolePickerForm } from "@/components/auth/role-picker-form";
import { H2 } from "@/components/paper/tokens";

/**
 * /dashboard for accounts without a type (older ones, or legacy "general"):
 * Student, Founder or Investor on paper, then Continue (the email is in the masthead).
 * Uses h2 because MastheadPage owns the page <h1> ("Dashboard").
 */
export function RolePicker() {
  return (
    <div className="w-full max-w-[640px]">
      <h2 className={H2}>Choose your account type</h2>
      <p className="mt-2 text-[15px] leading-[22px] text-ink-2">
        Pick how you&apos;re using Stanford Startup Central. You can change this anytime in Settings.
      </p>
      <div className="mt-6">
        <RolePickerForm />
      </div>
    </div>
  );
}
