"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { switchActiveRole } from "@/app/actions/account";
import { Button } from "@/components/paper/button";
import { Notice } from "@/components/paper/notice";

// Matches is a student tab. An account that holds the student role but is in
// another mode sees this instead of being sent away: one button switches the
// dashboard to student mode, then the page reloads its data.

export function SwitchToStudent({ modeLabel }: { modeLabel: string | null }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const onSwitch = () => {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await switchActiveRole("student");
      if (result.status !== "ok") {
        setError(result.message);
        return;
      }
      router.refresh();
    });
  };

  return (
    <Notice
      as="div"
      headingLevel="h2"
      title="Switch to student mode"
      actions={
        <Button onClick={onSwitch} loading={pending} aria-describedby={error ? "switch-to-student-error" : undefined}>
          Switch to student
        </Button>
      }
    >
      <p>
        {modeLabel ? `Currently in ${modeLabel} mode; switch to student to view matches.` : "Switch to student mode to view matches."}
      </p>
      <p
        id="switch-to-student-error"
        aria-live="polite"
        className={error ? "mt-2 text-sm leading-5 text-danger" : "sr-only"}
      >
        {error}
      </p>
    </Notice>
  );
}
