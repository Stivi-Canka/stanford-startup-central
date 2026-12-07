"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { RoleChoice } from "@/components/auth/role-choice";
import { Button } from "@/components/ui/button";
import { roleLabel, type Role } from "@/lib/profiles";

/** The signed-in account's type, with a way to change it (profiles.role). */
export function AccountTypeForm({ userId, current }: { userId: string; current: Role }) {
  const [saved, setSaved] = useState<Role>(current);
  const [role, setRole] = useState<Role>(current);
  const [status, setStatus] = useState<{ kind: "saved" | "error"; message: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    setStatus(null);
    const supabase = createClient();

    try {
      const { data, error } = await supabase.from("profiles").update({ role }).eq("id", userId).select("id");
      if (error) throw error;
      // Every account should have a profile; create it if this one doesn't.
      if (data.length === 0) {
        const { error: insertError } = await supabase.from("profiles").insert({ id: userId, role });
        if (insertError) throw insertError;
      }
      setSaved(role);
      setStatus({ kind: "saved", message: `Saved. Your account type is now ${roleLabel(role)}.` });
      router.refresh();
    } catch (error: unknown) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Couldn't save your account type. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-md flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Your account type is <span className="font-medium text-foreground">{roleLabel(saved)}</span>.
      </p>
      <RoleChoice
        legend="Change account type"
        value={role}
        onChange={(next) => {
          setRole(next);
          setStatus(null);
        }}
        showDescription
        variant="theme"
        disabled={isSaving}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={isSaving || role === saved}>
          {isSaving ? "Saving..." : "Save"}
        </Button>
        <p
          aria-live="polite"
          className={status?.kind === "error" ? "text-sm text-red-700 dark:text-red-300" : "text-sm text-muted-foreground"}
        >
          {status?.message}
        </p>
      </div>
    </form>
  );
}
