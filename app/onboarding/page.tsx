import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { RolePickerForm } from "@/components/auth/role-picker-form";
import { CardPage } from "@/components/card-page";
import { FounderOnboarding } from "@/components/onboarding/founder-wizard";
import { InvestorApplication } from "@/components/onboarding/investor-application";
import { OnboardingSkeleton } from "@/components/onboarding/onboarding-skeleton";
import { StudentOnboarding } from "@/components/onboarding/student-wizard";
import { VerifyStep } from "@/components/onboarding/verify-step";
import { CARD_TITLE } from "@/components/paper/tokens";
import { reapply } from "@/lib/access";
import { getOwnProfiles, requireViewer } from "@/lib/auth";
import { normalizeRole } from "@/lib/profiles";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Onboarding",
  description: "Finish setting up your Stanford Startup Central profile.",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<{ step?: string | string[]; role?: string | string[] }>;
};

// What a role needs next: choosing one, verifying a Stanford email (Student,
// Founder), applying (Investor), then the profile. Protected by default via proxy.ts (not in isPublic()). All dynamic viewer,
// profile, and searchParam reads live inside <Suspense> for Next.js 16
// cacheComponents safety. Uses <CardPage maxWidth="lg"> on the sky backdrop.
export default function OnboardingPage({ searchParams }: Props) {
  return (
    <CardPage maxWidth="lg" align="top">
      <Suspense fallback={<OnboardingSkeleton />}>
        <OnboardingContent searchParams={searchParams} />
      </Suspense>
    </CardPage>
  );
}

async function OnboardingContent({ searchParams }: Props) {
  const [viewer, params] = await Promise.all([requireViewer("/onboarding"), searchParams]);

  const rawRole = Array.isArray(params.role) ? params.role[0] : params.role;
  const role = normalizeRole(rawRole) ?? viewer.role ?? viewer.chosenRoles[0] ?? null;

  if (!role) {
    return (
      <div className="space-y-6">
        <h1 className={cn(CARD_TITLE, "text-balance")}>Choose your role</h1>
        <RolePickerForm />
      </div>
    );
  }

  if (role === "investor") {
    // Approved, waiting, or declined for now: the dashboard says which.
    // getViewer() awaited io(), so the clock is per request.
    const again = viewer.investor.status === "declined" && reapply(viewer.investor, Date.now()).can;
    if (viewer.investor.status !== "none" && !again) redirect("/dashboard");
    const saved = (await getOwnProfiles(viewer.id)).investor;
    return (
      <InvestorApplication
        again={again}
        defaults={{
          display_name: viewer.displayName,
          firm_name: saved?.firm_name,
          title: saved?.title,
          investor_type: saved?.investor_type,
          linkedin_url: saved?.linkedin_url,
          website: saved?.firm_website,
        }}
      />
    );
  }

  // An invited editor is a founder without a Stanford email of their own.
  if (!viewer.stanfordVerified && !viewer.roles.includes(role)) return <VerifyStep role={role} />;

  const profiles = await getOwnProfiles(viewer.id);
  const rawStep = Array.isArray(params.step) ? params.step[0] : params.step;
  const parsedStep = rawStep ? Number.parseInt(rawStep, 10) : NaN;
  const inProgressStudentStep = role === "student" && parsedStep >= 1 && parsedStep <= 3;

  // Already onboarded for the target role -> go straight to the dashboard
  // (unless a student is mid-wizard: Step 1 is saved early to allow a resume upload).
  if (profiles[role] && !inProgressStudentStep) redirect("/dashboard");

  const displayName = viewer.displayName ?? "";
  if (role === "student") {
    return (
      <StudentOnboarding
        key="student"
        initialDisplayName={displayName}
        initialProfile={profiles.student}
        initialStep={inProgressStudentStep ? parsedStep - 1 : 0}
      />
    );
  }
  return <FounderOnboarding key="founder" initialDisplayName={displayName} initialProfile={profiles.founder} />;
}
