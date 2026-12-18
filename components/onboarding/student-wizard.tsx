"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { saveStudentOnboarding, type ProfileActionState } from "@/app/actions/profiles";
import { Button } from "@/components/paper/button";
import { ChipGroup } from "@/components/paper/chips";
import { ChoiceList } from "@/components/paper/choice-list";
import { Field, Input } from "@/components/paper/field";
import { FileUpload, type UploadedFileInfo } from "@/components/paper/file-upload";
import { useHydrated } from "@/components/paper/form";
import { Select } from "@/components/paper/select";
import { StepTrack, type StepItem } from "@/components/paper/step-track";
import { useToast } from "@/components/paper/toast";
import { SMALL } from "@/components/paper/tokens";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import {
  BACK_BUTTON,
  SAVING_QUIET,
  SAVING_SECONDARY,
  STEP_ENTER,
  STEP_LEDE,
  STEP_TITLE,
  STEP_TITLE_PROPS,
  useStepFocus,
} from "@/components/onboarding/shared";
import {
  AVAILABILITY_COMMITMENTS,
  DISPLAY_NAME_MAX,
  HEADLINE_MAX,
  MAJOR_MAX,
  STUDENT_AFFILIATIONS,
  STUDENT_EXPERTISE,
  STUDENT_OPPORTUNITIES,
  STUDENT_VISIBILITIES,
  WORK_LOCATIONS,
  availabilityWhenOptions,
  cleanSingleLine,
  codePointLength,
  githubUrlProblem,
  hasControlCharacters,
  httpsUrlProblem,
  isAvailabilityCommitment,
  isAvailabilityWhen,
  isGitHubUrl,
  isHttpsUrl,
  isLinkedInUrl,
  isStudentAffiliation,
  isStudentVisibility,
  isWorkLocation,
  linkedInUrlProblem,
  normalizeGitHubUrl,
  normalizeHttpsUrl,
  normalizeLinkedInUrl,
  validateGraduationYear,
  type StudentProfile,
  type StudentVisibility,
} from "@/lib/profiles";
import { RESUME_ACCEPT, RESUME_MAX_BYTES, RESUME_MIME } from "@/lib/resumes";
import { removeResumeFile, uploadResumeFile } from "@/lib/resume-upload";
import { SECTORS } from "@/lib/startups";
import { cn } from "@/lib/utils";

const STEPS: readonly StepItem[] = [
  { id: "basics", label: "Basics" },
  { id: "links", label: "Links" },
  { id: "goals", label: "Goals" },
];

const STATIC_AVAILABILITY_WHEN = [
  { value: "now", label: "Now" },
  { value: "next_summer", label: "Next summer" },
  { value: "after_graduation", label: "After graduation" },
  { value: "flexible", label: "Flexible" },
] as const;

const VISIBILITY_CHOICES = STUDENT_VISIBILITIES.map((item) => ({
  value: item.value,
  title: item.label,
  description: item.description,
}));

const INITIAL_PROFILE_STATE: ProfileActionState = { status: "idle" };

function isNextRedirect(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string" &&
    (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
  );
}

export function StudentOnboarding({
  initialDisplayName,
  initialProfile,
  initialStep = 0,
}: {
  initialDisplayName: string;
  initialProfile: StudentProfile | null;
  initialStep?: number;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const hydrated = useHydrated();
  const containerRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(Math.max(0, Math.min(2, initialStep)));
  const [saving, startSave] = useTransition();
  const [uploading, startUpload] = useTransition();
  const profileSavedRef = useRef(Boolean(initialProfile));
  const lastResumeFileRef = useRef<File | null>(null);
  const lastSubmitStep3Ref = useRef(true);

  const whenOptions = hydrated ? availabilityWhenOptions(new Date()) : STATIC_AVAILABILITY_WHEN;

  // Step 1 fields (affiliation required; name, headline, major, graduation year optional)
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [affiliation, setAffiliation] = useState(initialProfile?.stanford_affiliation ?? "");
  const [headline, setHeadline] = useState(initialProfile?.headline ?? "");
  const [major, setMajor] = useState(initialProfile?.major ?? "");
  const [graduationYear, setGraduationYear] = useState(
    initialProfile?.graduation_year != null ? String(initialProfile.graduation_year) : "",
  );

  // Step 2 fields (optional)
  const [linkedinUrl, setLinkedinUrl] = useState(initialProfile?.linkedin_url ?? "");
  const [githubUrl, setGithubUrl] = useState(initialProfile?.github_url ?? "");
  const [portfolioUrl, setPortfolioUrl] = useState(initialProfile?.portfolio_url ?? "");
  const [resumeFile, setResumeFile] = useState<UploadedFileInfo | null>(
    initialProfile?.resume_path
      ? { name: initialProfile.resume_name || "resume.pdf", meta: "Uploaded" }
      : null,
  );
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [resumeRetry, setResumeRetry] = useState<"upload" | "remove" | null>(null);
  const [resumeSuccess, setResumeSuccess] = useState<string | null>(null);

  // Step 3 fields (optional; visibility defaults to private)
  const initialVisibility: StudentVisibility = isStudentVisibility(initialProfile?.visibility)
    ? initialProfile.visibility
    : "private";
  const [availabilityWhen, setAvailabilityWhen] = useState(initialProfile?.availability_when ?? "");
  const [availabilityCommitment, setAvailabilityCommitment] = useState(initialProfile?.availability_commitment ?? "");
  const [workLocation, setWorkLocation] = useState(initialProfile?.work_location ?? "");
  const [opportunities, setOpportunities] = useState<string[]>(initialProfile?.opportunities ?? []);
  const [industries, setIndustries] = useState<string[]>(initialProfile?.preferred_industries ?? []);
  const [expertise, setExpertise] = useState<string[]>(initialProfile?.expertise ?? []);
  const [visibility, setVisibility] = useState<StudentVisibility>(initialVisibility);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  const hasUnsavedInput =
    !completed &&
    (displayName !== initialDisplayName ||
      affiliation !== (initialProfile?.stanford_affiliation ?? "") ||
      headline !== (initialProfile?.headline ?? "") ||
      major !== (initialProfile?.major ?? "") ||
      graduationYear !== (initialProfile?.graduation_year != null ? String(initialProfile.graduation_year) : "") ||
      linkedinUrl !== (initialProfile?.linkedin_url ?? "") ||
      githubUrl !== (initialProfile?.github_url ?? "") ||
      portfolioUrl !== (initialProfile?.portfolio_url ?? "") ||
      availabilityWhen !== (initialProfile?.availability_when ?? "") ||
      availabilityCommitment !== (initialProfile?.availability_commitment ?? "") ||
      workLocation !== (initialProfile?.work_location ?? "") ||
      opportunities.length > 0 ||
      industries.length > 0 ||
      expertise.length > 0 ||
      visibility !== initialVisibility);
  useUnsavedChangesWarning(hasUnsavedInput && !saving);
  useStepFocus(step, containerRef);

  function focusFirstInvalid() {
    requestAnimationFrame(() => {
      containerRef.current?.querySelector<HTMLElement>("[aria-invalid='true']:enabled")?.focus();
    });
  }

  function clearFieldError(field: string) {
    setFormError(null);
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function validateStep1(): boolean {
    const next: Record<string, string> = {};
    const name = cleanSingleLine(displayName);
    if (codePointLength(name) > DISPLAY_NAME_MAX) next.display_name = `Keep your name to ${DISPLAY_NAME_MAX} characters or fewer.`;
    else if (hasControlCharacters(name)) next.display_name = "Remove hidden control characters from your name.";

    if (!isStudentAffiliation(affiliation)) next.stanford_affiliation = "Choose your Stanford affiliation.";

    const cleanHeadline = cleanSingleLine(headline);
    if (cleanHeadline && codePointLength(cleanHeadline) > HEADLINE_MAX) {
      next.headline = `Keep your headline to ${HEADLINE_MAX} characters or fewer.`;
    } else if (cleanHeadline && hasControlCharacters(cleanHeadline)) {
      next.headline = "Remove hidden control characters from your headline.";
    }

    const cleanMajor = cleanSingleLine(major);
    if (cleanMajor && codePointLength(cleanMajor) > MAJOR_MAX) {
      next.major = `Keep your major to ${MAJOR_MAX} characters or fewer.`;
    } else if (cleanMajor && hasControlCharacters(cleanMajor)) {
      next.major = "Remove hidden control characters from your major.";
    }

    const gradCheck = validateGraduationYear(graduationYear);
    if (gradCheck.error) next.graduation_year = gradCheck.error;

    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length > 0) {
      focusFirstInvalid();
      return false;
    }
    return true;
  }

  function validateStep2(): boolean {
    const next: Record<string, string> = {};

    const normalizedLinkedIn = normalizeLinkedInUrl(cleanSingleLine(linkedinUrl));
    if (normalizedLinkedIn !== linkedinUrl && (normalizedLinkedIn === "" || isLinkedInUrl(normalizedLinkedIn))) {
      setLinkedinUrl(normalizedLinkedIn);
    }
    const linkedInErr = linkedInUrlProblem(normalizedLinkedIn);
    if (linkedInErr) next.linkedin_url = linkedInErr;

    const normalizedGitHub = normalizeGitHubUrl(cleanSingleLine(githubUrl));
    if (normalizedGitHub !== githubUrl && (normalizedGitHub === "" || isGitHubUrl(normalizedGitHub))) {
      setGithubUrl(normalizedGitHub);
    }
    const gitHubErr = githubUrlProblem(normalizedGitHub);
    if (gitHubErr) next.github_url = gitHubErr;

    const normalizedPortfolio = normalizeHttpsUrl(cleanSingleLine(portfolioUrl));
    if (normalizedPortfolio !== portfolioUrl && (normalizedPortfolio === "" || isHttpsUrl(normalizedPortfolio))) {
      setPortfolioUrl(normalizedPortfolio);
    }
    const portfolioErr = httpsUrlProblem(normalizedPortfolio);
    if (portfolioErr) next.portfolio_url = portfolioErr;

    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length > 0) {
      focusFirstInvalid();
      return false;
    }
    return true;
  }

  function validateStep3(): boolean {
    const next: Record<string, string> = {};
    if (availabilityWhen && !isAvailabilityWhen(availabilityWhen)) {
      next.availability_when = "Choose an availability timing from the list.";
    }
    if (availabilityCommitment && !isAvailabilityCommitment(availabilityCommitment)) {
      next.availability_commitment = "Choose a commitment level from the list.";
    }
    if (workLocation && !isWorkLocation(workLocation)) {
      next.work_location = "Choose a work location preference from the list.";
    }
    if (!isStudentVisibility(visibility)) {
      next.visibility = "Choose who can see your profile.";
    }
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length > 0) {
      focusFirstInvalid();
      return false;
    }
    return true;
  }

  function buildFormData({
    includeStep2,
    includeStep3,
    complete,
  }: {
    includeStep2: boolean;
    includeStep3: boolean;
    complete: boolean;
  }): FormData {
    const fd = new FormData();
    fd.set("display_name", cleanSingleLine(displayName));
    fd.set("stanford_affiliation", affiliation);
    fd.set("headline", cleanSingleLine(headline));
    fd.set("major", cleanSingleLine(major));
    fd.set("graduation_year", cleanSingleLine(graduationYear));
    if (includeStep2) {
      fd.set("linkedin_url", normalizeLinkedInUrl(cleanSingleLine(linkedinUrl)));
      fd.set("github_url", normalizeGitHubUrl(cleanSingleLine(githubUrl)));
      fd.set("portfolio_url", normalizeHttpsUrl(cleanSingleLine(portfolioUrl)));
    }
    if (includeStep3) {
      fd.set("availability_when", availabilityWhen);
      fd.set("availability_commitment", availabilityCommitment);
      fd.set("work_location", workLocation);
      fd.set("opportunities_present", "1");
      opportunities.forEach((v) => fd.append("opportunities", v));
      fd.set("preferred_industries_present", "1");
      industries.forEach((v) => fd.append("preferred_industries", v));
      fd.set("expertise_present", "1");
      expertise.forEach((v) => fd.append("expertise", v));
      fd.set("visibility", visibility);
    }
    if (complete) fd.set("complete", "1");
    return fd;
  }

  function goToStep(nextStep: number) {
    setStep(nextStep);
    setFormError(null);
    // Preserve ?role=student&step= so a saved Step 1 (needed before a resume upload)
    // keeps the student on the right onboarding role and step mid-flow.
    router.replace(`/onboarding?role=student&step=${nextStep + 1}`, { scroll: false });
  }

  function handleStep1Next(event: React.FormEvent) {
    event.preventDefault();
    if (saving || uploading) return;
    if (!validateStep1()) return;
    goToStep(1);
  }

  function handleStep2Next(event: React.FormEvent) {
    event.preventDefault();
    if (saving || uploading) return;
    if (!validateStep2()) return;
    goToStep(2);
  }

  function handleResumeSelect(file: File) {
    if (saving || uploading) return;
    lastResumeFileRef.current = file;
    setResumeError(null);
    setResumeRetry(null);
    setResumeSuccess(null);
    setFormError(null);
    startUpload(async () => {
      // A resume upload requires the student_profiles row from Step 1; persist Step 1 first
      // while URL is already at /onboarding?role=student&step=2 so revalidation keeps the user on Step 2.
      if (!profileSavedRef.current) {
        const res = await saveStudentOnboarding(
          INITIAL_PROFILE_STATE,
          buildFormData({ includeStep2: false, includeStep3: false, complete: false }),
        ).catch((): ProfileActionState => ({ status: "error", message: "Couldn't save your basics. Please try again." }));
        if (res.status === "error") {
          setErrors(res.errors ?? {});
          setFormError(res.message ?? "Save your basics first.");
          if (
            res.errors?.display_name ||
            res.errors?.stanford_affiliation ||
            res.errors?.headline ||
            res.errors?.major ||
            res.errors?.graduation_year
          ) {
            goToStep(0);
          }
          return;
        }
        profileSavedRef.current = true;
      }

      const res = await uploadResumeFile(file);
      if (res.status === "error") {
        const msg = res.message ?? "Couldn't upload your resume. Please try again.";
        setResumeError(msg);
        setResumeRetry("upload");
        toast({ message: msg, tone: "danger" });
        return;
      }
      lastResumeFileRef.current = null;
      setResumeRetry(null);
      setResumeFile({ name: res.resumeName || file.name, size: file.size, meta: "Uploaded" });
      setResumeSuccess(res.message ?? "Resume uploaded.");
      toast({ message: "Resume uploaded.", tone: "ok" });
    });
  }

  function handleResumeRemove() {
    if (saving || uploading) return;
    setResumeError(null);
    setResumeRetry(null);
    setResumeSuccess(null);
    startUpload(async () => {
      const res = await removeResumeFile();
      if (res.status === "error") {
        const msg = res.message ?? "Couldn't remove your resume. Please try again.";
        setResumeError(msg);
        setResumeRetry("remove");
        toast({ message: msg, tone: "danger" });
        return;
      }
      setResumeFile(null);
      setResumeSuccess(res.message ?? "Resume removed.");
      toast({ message: "Resume removed.", tone: "ok" });
    });
  }

  function submitFinal(includeStep3: boolean) {
    if (saving || uploading) return;
    lastSubmitStep3Ref.current = includeStep3;
    if (!validateStep1()) {
      goToStep(0);
      return;
    }
    if (!validateStep2()) {
      goToStep(1);
      return;
    }
    if (includeStep3 && !validateStep3()) return;

    setErrors({});
    setFormError(null);
    startSave(async () => {
      try {
        const res = await saveStudentOnboarding(
          INITIAL_PROFILE_STATE,
          buildFormData({ includeStep2: true, includeStep3, complete: true }),
        );
        if (res.status === "error") {
          const fieldErrors = res.errors ?? {};
          setErrors(fieldErrors);
          setFormError(
            Object.keys(fieldErrors).length === 0 ? (res.message ?? "Couldn't save your profile. Please try again.") : null,
          );
          if (
            fieldErrors.display_name ||
            fieldErrors.stanford_affiliation ||
            fieldErrors.headline ||
            fieldErrors.major ||
            fieldErrors.graduation_year
          ) {
            goToStep(0);
          } else if (fieldErrors.linkedin_url || fieldErrors.github_url || fieldErrors.portfolio_url) {
            goToStep(1);
          }
          focusFirstInvalid();
          return;
        }
        setCompleted(true);
        toast({ tone: "ok", message: "Student profile ready." });
        router.replace("/dashboard");
      } catch (error) {
        if (isNextRedirect(error)) {
          setCompleted(true);
          toast({ tone: "ok", message: "Student profile ready." });
          throw error;
        }
        setFormError("Couldn't save your profile. Please try again.");
      }
    });
  }

  return (
    <div ref={containerRef} className="space-y-6">
      <StepTrack
        steps={STEPS}
        current={step}
        ariaLabel="Student onboarding progress"
        onStepSelect={(index) => {
          if (!saving && !uploading && index < step) goToStep(index);
        }}
      />

      {step === 0 && (
        <form onSubmit={handleStep1Next} noValidate className={cn("space-y-5", STEP_ENTER)}>
          <div>
            <h1 {...STEP_TITLE_PROPS} className={STEP_TITLE}>
              Student profile
            </h1>
            <p className={STEP_LEDE}>Private by default.</p>
          </div>

          <Field id="student-display-name" label="Full name" error={errors.display_name}>
            {(control) => (
              <Input
                {...control}
                name="display_name"
                autoComplete="name"
                maxLength={DISPLAY_NAME_MAX}
                placeholder="Maya Okafor"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  clearFieldError("display_name");
                }}
                onBlur={() => {
                  const name = cleanSingleLine(displayName);
                  if (codePointLength(name) > DISPLAY_NAME_MAX) {
                    setErrors((prev) => ({ ...prev, display_name: `Keep your name to ${DISPLAY_NAME_MAX} characters or fewer.` }));
                  } else if (hasControlCharacters(name)) {
                    setErrors((prev) => ({ ...prev, display_name: "Remove hidden control characters from your name." }));
                  }
                }}
              />
            )}
          </Field>

          <Select
            id="student-affiliation"
            name="stanford_affiliation"
            label="Stanford affiliation"
            tag="Required"
            placeholder="Select your affiliation"
            options={STUDENT_AFFILIATIONS}
            value={affiliation}
            error={errors.stanford_affiliation}
            onChange={(e) => {
              setAffiliation(e.target.value);
              clearFieldError("stanford_affiliation");
            }}
            required
          />

          <Field
            id="student-headline"
            label="Headline"
            count={codePointLength(headline)}
            max={HEADLINE_MAX}
            error={errors.headline}
          >
            {(control) => (
              <Input
                {...control}
                name="headline"
                placeholder="CS master's, ML systems"
                value={headline}
                onChange={(e) => {
                  setHeadline(e.target.value);
                  clearFieldError("headline");
                }}
                onBlur={() => {
                  const cleanHeadline = cleanSingleLine(headline);
                  if (cleanHeadline && codePointLength(cleanHeadline) > HEADLINE_MAX) {
                    setErrors((prev) => ({ ...prev, headline: `Keep your headline to ${HEADLINE_MAX} characters or fewer.` }));
                  } else if (cleanHeadline && hasControlCharacters(cleanHeadline)) {
                    setErrors((prev) => ({ ...prev, headline: "Remove hidden control characters from your headline." }));
                  }
                }}
              />
            )}
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="student-major" label="Major or field of study" error={errors.major}>
              {(control) => (
                <Input
                  {...control}
                  name="major"
                  maxLength={MAJOR_MAX}
                  placeholder="Computer Science, Economics…"
                  value={major}
                  onChange={(e) => {
                    setMajor(e.target.value);
                    clearFieldError("major");
                  }}
                  onBlur={() => {
                    const cleanMajor = cleanSingleLine(major);
                    if (cleanMajor && codePointLength(cleanMajor) > MAJOR_MAX) {
                      setErrors((prev) => ({ ...prev, major: `Keep your major to ${MAJOR_MAX} characters or fewer.` }));
                    }
                  }}
                />
              )}
            </Field>

            <Field
              id="student-graduation-year"
              label="Graduation year"
              error={errors.graduation_year}
            >
              {(control) => (
                <Input
                  {...control}
                  name="graduation_year"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={4}
                  placeholder="2027"
                  value={graduationYear}
                  onChange={(e) => {
                    setGraduationYear(e.target.value);
                    clearFieldError("graduation_year");
                  }}
                  onBlur={() => {
                    const check = validateGraduationYear(graduationYear);
                    if (check.error) setErrors((prev) => ({ ...prev, graduation_year: check.error! }));
                  }}
                />
              )}
            </Field>
          </div>

          {formError && (
            <p role="alert" className="text-sm leading-5 text-danger">
              {formError}
            </p>
          )}

          <div className="grid border-t border-rule pt-5 sm:flex sm:justify-end">
            <Button type="submit" disabled={saving || uploading} className="w-full sm:w-auto">
              Continue
            </Button>
          </div>
        </form>
      )}

      {step === 1 && (
        <form onSubmit={handleStep2Next} noValidate className={cn("space-y-5", STEP_ENTER)}>
          <div>
            <h1 {...STEP_TITLE_PROPS} className={STEP_TITLE}>
              Links
            </h1>
            <p className={STEP_LEDE}>All optional.</p>
          </div>

          <Field
            id="student-linkedin"
            label="LinkedIn"
            error={errors.linkedin_url}
          >
            {(control) => (
              <Input
                {...control}
                name="linkedin_url"
                type="url"
                inputMode="url"
                spellCheck={false}
                placeholder="linkedin.com/in/your-name"
                value={linkedinUrl}
                onChange={(e) => {
                  setLinkedinUrl(e.target.value);
                  clearFieldError("linkedin_url");
                }}
                onBlur={() => {
                  const normalized = normalizeLinkedInUrl(linkedinUrl);
                  if (normalized !== linkedinUrl && (normalized === "" || isLinkedInUrl(normalized))) {
                    setLinkedinUrl(normalized);
                  }
                  const problem = linkedInUrlProblem(normalized);
                  if (problem) setErrors((prev) => ({ ...prev, linkedin_url: problem }));
                }}
              />
            )}
          </Field>

          <Field
            id="student-github"
            label="GitHub"
            error={errors.github_url}
          >
            {(control) => (
              <Input
                {...control}
                name="github_url"
                type="url"
                inputMode="url"
                spellCheck={false}
                placeholder="github.com/your-handle"
                value={githubUrl}
                onChange={(e) => {
                  setGithubUrl(e.target.value);
                  clearFieldError("github_url");
                }}
                onBlur={() => {
                  const normalized = normalizeGitHubUrl(githubUrl);
                  if (normalized !== githubUrl && (normalized === "" || isGitHubUrl(normalized))) {
                    setGithubUrl(normalized);
                  }
                  const problem = githubUrlProblem(normalized);
                  if (problem) setErrors((prev) => ({ ...prev, github_url: problem }));
                }}
              />
            )}
          </Field>

          <Field
            id="student-portfolio"
            label="Website"
            error={errors.portfolio_url}
          >
            {(control) => (
              <Input
                {...control}
                name="portfolio_url"
                type="url"
                inputMode="url"
                spellCheck={false}
                placeholder="example.com"
                value={portfolioUrl}
                onChange={(e) => {
                  setPortfolioUrl(e.target.value);
                  clearFieldError("portfolio_url");
                }}
                onBlur={() => {
                  const normalized = normalizeHttpsUrl(portfolioUrl);
                  if (normalized !== portfolioUrl && (normalized === "" || isHttpsUrl(normalized))) {
                    setPortfolioUrl(normalized);
                  }
                  const problem = httpsUrlProblem(normalized);
                  if (problem) setErrors((prev) => ({ ...prev, portfolio_url: problem }));
                }}
              />
            )}
          </Field>

          <div>
            <FileUpload
              id="student-resume"
              name="resume"
              kind="pdf"
              label="Resume"
              accept={RESUME_ACCEPT}
              acceptedTypes={[RESUME_MIME]}
              maxBytes={RESUME_MAX_BYTES}
              hint="PDF, up to 5 MB. Private."
              file={resumeFile}
              loading={uploading}
              loadingLabel="Uploading PDF…"
              error={resumeError}
              success={resumeSuccess}
              onSelect={handleResumeSelect}
              onReject={(reason) => {
                lastResumeFileRef.current = null;
                setResumeRetry(null);
                setResumeError(reason);
              }}
              onRemove={resumeFile ? handleResumeRemove : undefined}
            />
            {resumeError && resumeRetry && !uploading && (
              <div className="mt-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() => {
                    if (resumeRetry === "upload" && lastResumeFileRef.current) {
                      handleResumeSelect(lastResumeFileRef.current);
                    } else if (resumeRetry === "remove") {
                      handleResumeRemove();
                    }
                  }}
                >
                  Retry
                </Button>
              </div>
            )}
          </div>

          {formError && (
            <p role="alert" className="text-sm leading-5 text-danger">
              {formError}
            </p>
          )}

          {/* Back always sits left of Continue (DESIGN.md). Phones: Back and
              Continue share the first row, Skip takes the full row below. */}
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5 border-t border-rule pt-5 sm:flex sm:justify-between">
            <Button
              variant="quiet"
              className={cn(BACK_BUTTON, SAVING_QUIET)}
              onClick={() => goToStep(0)}
              disabled={saving || uploading}
            >
              Back
            </Button>
            <div className="contents sm:flex sm:items-center sm:gap-2.5">
              <Button
                variant="secondary"
                className={cn("order-last col-span-2 sm:order-none", SAVING_SECONDARY)}
                onClick={() => {
                  setLinkedinUrl(initialProfile?.linkedin_url ?? "");
                  setGithubUrl(initialProfile?.github_url ?? "");
                  setPortfolioUrl(initialProfile?.portfolio_url ?? "");
                  setErrors({});
                  goToStep(2);
                }}
                disabled={saving || uploading}
              >
                Skip for now
              </Button>
              <Button type="submit" disabled={saving || uploading}>
                Continue
              </Button>
            </div>
          </div>
        </form>
      )}

      {step === 2 && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submitFinal(true);
          }}
          noValidate
          className={cn("space-y-6", STEP_ENTER)}
        >
          <div>
            <h1 {...STEP_TITLE_PROPS} className={STEP_TITLE}>
              Goals
            </h1>
            <p className={STEP_LEDE}>All optional. You choose who sees you.</p>
          </div>

          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                id="student-onboarding-when"
                name="availability_when"
                label="Available from"
                placeholder="Select availability"
                placeholderDisabled={false}
                options={whenOptions}
                value={availabilityWhen}
                error={errors.availability_when}
                disabled={saving}
                onChange={(e) => {
                  setAvailabilityWhen(e.target.value);
                  clearFieldError("availability_when");
                }}
              />

              <Select
                id="student-onboarding-commitment"
                name="availability_commitment"
                label="Commitment"
                placeholder="Select commitment"
                placeholderDisabled={false}
                options={AVAILABILITY_COMMITMENTS}
                value={availabilityCommitment}
                error={errors.availability_commitment}
                disabled={saving}
                onChange={(e) => {
                  setAvailabilityCommitment(e.target.value);
                  clearFieldError("availability_commitment");
                }}
              />
            </div>

            <Select
              id="student-onboarding-work-location"
              name="work_location"
              label="Work location"
              placeholder="Select work location"
              placeholderDisabled={false}
              options={WORK_LOCATIONS}
              value={workLocation}
              error={errors.work_location}
              disabled={saving}
              onChange={(e) => {
                setWorkLocation(e.target.value);
                clearFieldError("work_location");
              }}
            />
          </div>

          <ChipGroup
            legend="Looking for opportunities as"
            options={STUDENT_OPPORTUNITIES}
            value={opportunities}
            onChange={(next) => {
              setOpportunities(next);
              clearFieldError("opportunities");
            }}
            error={errors.opportunities}
            disabled={saving}
          />

          <ChipGroup
            legend="Preferred industries"
            options={SECTORS}
            value={industries}
            onChange={(next) => {
              setIndustries(next);
              clearFieldError("preferred_industries");
            }}
            error={errors.preferred_industries}
            disabled={saving}
          />

          <ChipGroup
            legend="Areas of expertise or interest"
            options={STUDENT_EXPERTISE}
            value={expertise}
            onChange={(next) => {
              setExpertise(next);
              clearFieldError("expertise");
            }}
            error={errors.expertise}
            disabled={saving}
          />

          <div className="space-y-3 border-t border-rule pt-5">
            <ChoiceList
              name="visibility"
              legend="Profile visibility"
              columns={2}
              options={VISIBILITY_CHOICES}
              value={visibility}
              onChange={(next) => {
                setVisibility(next);
                clearFieldError("visibility");
              }}
              error={errors.visibility}
              disabled={saving}
            />
            <p className={cn(SMALL, "text-ink-3")}>Resume and work authorization stay private unless you share them.</p>
          </div>

          {formError && (
            <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <p className="text-sm leading-5 text-danger">{formError}</p>
              {!saving && (
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() => submitFinal(lastSubmitStep3Ref.current)}
                >
                  Retry
                </Button>
              )}
            </div>
          )}

          {/* Back always sits left of Continue (DESIGN.md). Phones: Back and
              Continue share the first row, Skip takes the full row below. */}
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5 border-t border-rule pt-5 sm:flex sm:justify-between">
            <Button variant="quiet" className={cn(BACK_BUTTON, SAVING_QUIET)} onClick={() => goToStep(1)} disabled={saving}>
              Back
            </Button>
            <div className="contents sm:flex sm:items-center sm:gap-2.5">
              <Button
                variant="secondary"
                className={cn("order-last col-span-2 sm:order-none", SAVING_SECONDARY)}
                onClick={() => submitFinal(false)}
                disabled={saving}
              >
                Skip &amp; finish
              </Button>
              <Button type="submit" loading={saving} loadingLabel="Saving…">
                Complete setup
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
