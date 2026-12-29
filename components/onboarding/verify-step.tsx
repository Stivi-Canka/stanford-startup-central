import Link from "next/link";
import { Suspense } from "react";
import { VerifyOptionsSkeleton } from "@/components/access/locked";
import { VerifyOptions } from "@/components/access/verify-options";
import { STEP_LEDE, STEP_TITLE } from "@/components/onboarding/shared";
import { buttonClass } from "@/components/paper/button";
import { roleLabel, type Role } from "@/lib/profiles";

/** Student or Founder chosen from an account without a Stanford email: verify now, or later. */
export function VerifyStep({ role }: { role: Exclude<Role, "investor"> }) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className={STEP_TITLE}>Verify your Stanford email</h1>
        <p className={STEP_LEDE}>{`It opens your ${roleLabel(role)} tools.`}</p>
      </div>
      <Suspense fallback={<VerifyOptionsSkeleton />}>
        <VerifyOptions next={`/onboarding?role=${role}`} />
      </Suspense>
      <div className="flex flex-col gap-3 border-t border-rule pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-5 text-ink-3">You can follow startups meanwhile.</p>
        <Link href="/dashboard" className={buttonClass({ variant: "quiet" })}>
          Not now
        </Link>
      </div>
    </div>
  );
}
