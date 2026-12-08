import { AppPageHeader } from "@/components/app/ui";
import { RolePickerForm } from "@/components/auth/role-picker-form";
import type { Viewer } from "@/lib/auth";

/**
 * /dashboard for accounts without a type (older ones, or legacy "general"):
 * choose Founder or Investor, then continue to that dashboard.
 */
export function RolePicker({ viewer }: { viewer: Viewer }) {
  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <AppPageHeader
        trail={[{ label: "dashboard" }]}
        title="Choose your account type"
        description="It decides what your dashboard shows. You can switch later in Settings."
      />
      <RolePickerForm />
      {viewer.email && (
        <p className="font-mono text-xs text-app-faint">
          Signed in as <span className="break-all text-app-muted">{viewer.email}</span>
        </p>
      )}
    </div>
  );
}
