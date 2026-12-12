import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { RolePickerForm } from "@/components/auth/role-picker-form";
import { CardPage } from "@/components/card-page";
import { FounderOnboarding } from "@/components/onboarding/founder-wizard";
import { InvestorOnboarding } from "@/components/onboarding/investor-wizard";
import { OnboardingSkeleton } from "@/components/onboarding/onboarding-skeleton";
import { StudentOnboarding } from "@/components/onboarding/student-wizard";
import { H1 } from "@/components/paper/tokens";
import { getOwnProfiles, requireViewer } from "@/lib/auth";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Onboarding",
  description: "Finish setting up your Stanford Startup Central profile.",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<{ step?: string | string[] }>;
};

// Protected by default via proxy.ts (not in isPublic()). All dynamic viewer,
// profile, and searchParam reads live inside <Suspense> for Next.js 16
// cacheComponents safety. Uses <CardPage maxWidth="lg"> on the sky backdrop.
export default function OnboardingPage({ searchParams }: Props) {
  return (
    <CardPage maxWidth="lg">
      <Suspense fallback={<OnboardingSkeleton />}>
        <OnboardingContent searchParams={searchParams} />
      </Suspense>
    </CardPage>
  );
}

async function OnboardingContent({ searchParams }: Props) {
  const [viewer, params] = await Promise.all([requireViewer("/onboarding"), searchParams]);

  // Accounts without a role yet pick Student, Founder, or Investor first.
  if (!viewer.role) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className={cn(H1, "text-[26px] leading-[30px] sm:text-[30px] sm:leading-[34px]")}>
            How are you joining?
          </h1>
          <p className="mt-1.5 text-[15px] leading-[22px] text-ink-2">
            Choose an account type to set up your profile and dashboard.
          </p>
        </div>
        <RolePickerForm />
      </div>
    );
  }

  const profiles = await getOwnProfiles(viewer.id);
  const rawStep = Array.isArray(params.step) ? params.step[0] : params.step;
  const parsedStep = rawStep ? Number.parseInt(rawStep, 10) : NaN;
  const inProgressStudentStep = viewer.role === "student" && parsedStep >= 1 && parsedStep <= 3;

  // Already onboarded for the active role -> go straight to the dashboard
  // (unless a student is mid-wizard: Step 1 is saved early to allow a resume upload).
  if (profiles[viewer.role] && !inProgressStudentStep) {
    redirect("/dashboard");
  }

  const displayName = viewer.displayName ?? "";

  if (viewer.role === "student") {
    const initialStep = inProgressStudentStep ? parsedStep - 1 : 0;
    return (
      <StudentOnboarding
        initialDisplayName={displayName}
        initialProfile={profiles.student}
        initialStep={initialStep}
      />
    );
  }

  if (viewer.role === "founder") {
    return <FounderOnboarding initialDisplayName={displayName} initialProfile={profiles.founder} />;
  }

  return <InvestorOnboarding initialDisplayName={displayName} initialProfile={profiles.investor} />;
}
