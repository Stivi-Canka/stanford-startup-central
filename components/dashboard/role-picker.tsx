import { RolePickerForm } from "@/components/auth/role-picker-form";
import { DOSSIER_SHEET } from "@/components/paper/dossier";
import { H1, META } from "@/components/paper/tokens";
import type { Viewer } from "@/lib/auth";
import { cn } from "@/lib/utils";

/**
 * /dashboard for accounts without a type (older ones, or legacy "general"):
 * a paper sheet with Founder or Investor, then Continue to that dashboard.
 */
export function RolePicker({ viewer }: { viewer: Viewer }) {
  return (
    <div className={cn(DOSSIER_SHEET, "mx-auto w-full max-w-[720px]")}>
      <h1 className={H1}>Choose your account type</h1>
      <div className="mt-8">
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
