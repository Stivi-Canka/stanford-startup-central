"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { joinCofounderMatching } from "@/app/actions/matching";
import { Button } from "@/components/paper/button";
import { useToast } from "@/components/paper/toast";
import { reach } from "@/lib/reach";
import type { CofounderSide } from "./data";

/**
 * Join matching in one step: turns on the settings listed above it. The board
 * replaces this button once it loads, so focus goes to the page's main region
 * rather than being lost with it.
 */
export function JoinMatching({ side }: { side: CofounderSide }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const join = () => {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await reach(() => joinCofounderMatching(side));
      if (!result.ok) return setError(result.error);
      toast({ message: "You joined matching", tone: "ok" });
      document.getElementById("main")?.focus({ preventScroll: true });
      router.refresh();
    });
  };

  return (
    <>
      <Button onClick={join} loading={pending} aria-describedby={error ? "join-matching-error" : undefined} className="max-sm:w-full">
        Join matching
      </Button>
      <p id="join-matching-error" aria-live="polite" className={error ? "basis-full text-sm leading-5 text-danger" : "sr-only"}>
        {error}
      </p>
    </>
  );
}
