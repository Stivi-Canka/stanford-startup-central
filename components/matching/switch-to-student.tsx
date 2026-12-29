"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { switchActiveRole } from "@/app/actions/account";
import { Button } from "@/components/paper/button";
import { Notice } from "@/components/paper/notice";
import { useToast } from "@/components/paper/toast";
import { reach } from "@/lib/reach";

// Opportunities and Matches are student tabs. An account that holds the student role but is in
// another mode sees this instead of being sent away: one button switches the
// dashboard to student mode, then the page reloads its data.

export function SwitchToStudent({ modeLabel }: { modeLabel: string | null }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const onSwitch = () => {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await reach(() => switchActiveRole("student"));
      if ("ok" in result) return setError(result.error);
      if (result.status !== "ok") return setError(result.message);
      toast({ message: result.message, tone: "ok" });
      if (result.needsOnboarding) return router.push("/onboarding?role=student");
      // The page's own content replaces this notice and the button in it.
      document.getElementById("main")?.focus({ preventScroll: true });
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
        {modeLabel ? `You're in ${modeLabel.toLowerCase()} mode.` : "Your student tabs need student mode."}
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
