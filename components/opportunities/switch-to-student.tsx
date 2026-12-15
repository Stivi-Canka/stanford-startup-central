"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { switchActiveRole } from "@/app/actions/account";
import { buttonClass } from "@/components/paper/button";
import { useToast } from "@/components/paper/toast";

/**
 * "Switch to student" on Opportunities for an account that holds the student
 * role but is in another dashboard mode. Switches the active mode on the
 * server, then refreshes so the page renders the student's content.
 */
export function SwitchToStudent() {
  const router = useRouter();
  const { toast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const onClick = () => {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await switchActiveRole("student");
      if (result.status !== "ok") return setError(result.message);
      toast({ message: result.message, tone: "ok" });
      if (result.needsOnboarding) router.push("/onboarding?role=student");
      else router.refresh();
    });
  };

  return (
    <div>
      <button type="button" onClick={onClick} aria-disabled={pending || undefined} className={buttonClass({ loading: pending })}>
        Switch to student
      </button>
      <p aria-live="polite" className={error ? "mt-3 text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>
    </div>
  );
}
