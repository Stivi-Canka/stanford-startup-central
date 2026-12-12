import { cn } from "@/lib/utils";
import { RolePickerForm } from "@/components/auth/role-picker-form";
import { GRID_12, H2 } from "@/components/paper/tokens";

/**
 * /dashboard for accounts without a type (older ones, or legacy "general"):
 * Student, Founder or Investor on paper, then Continue (the email is in the masthead).
 * Uses h2 because MastheadPage owns the page <h1> ("Dashboard").
 */
export function RolePicker() {
  return (
    <div className={GRID_12}>
      <h2 className={cn(H2, "col-span-full lg:col-span-4")}>Choose your account type</h2>
      <div className="col-span-full min-w-0 lg:col-span-8">
        <RolePickerForm />
      </div>
    </div>
  );
}
