"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { saveStudentOnboarding, type ProfileActionState } from "@/app/actions/profiles";
import { Button } from "@/components/paper/button";
import { ChipGroup } from "@/components/paper/chips";
import { Field, Input } from "@/components/paper/field";
import { FileUpload, type UploadedFileInfo } from "@/components/paper/file-upload";
import { Select } from "@/components/paper/select";
import { StepTrack, type StepItem } from "@/components/paper/step-track";
import { useToast } from "@/components/paper/toast";
import { CARD_TITLE } from "@/components/paper/tokens";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import {
  DISPLAY_NAME_MAX,
  LINKEDIN_HINT,
  MAJOR_MAX,
  STUDENT_AFFILIATIONS,
  STUDENT_CONNECTION_DISPLAY_OPTIONS,
  STUDENT_EXPERTISE,
  STUDENT_OPPORTUNITIES,
  cleanSingleLine,
  codePointLength,
  hasControlCharacters,
  isLinkedInUrl,
  isStudentAffiliation,
  isStudentConnection,
  linkedInUrlProblem,
  normalizeLinkedInUrl,
  type StudentProfile,
} from "@/lib/profiles";
import { RESUME_ACCEPT, RESUME_MAX_BYTES, RESUME_MIME } from "@/lib/resumes";
import { removeResumeFile, uploadResumeFile } from "@/lib/resume-upload";
import { SECTORS } from "@/lib/startups";

const STEPS: readonly StepItem[] = [
  { id: "basics", label: "Basics" },
  { id: "links", label: "Links & resume" },
  { id: "goals", label: "Goals & interests" },
];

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
  const containerRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(Math.max(0, Math.min(2, initialStep)));
  const [saving, startSave] = useTransition();
  const [uploading, startUpload] = useTransition();
  const profileSavedRef = useRef(Boolean(initialProfile));
  const lastResumeFileRef = useRef<File | null>(null);
  const lastSubmitStep3Ref = useRef(true);

  // Step 1 fields (affiliation required; name and major optional)
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [affiliation, setAffiliation] = useState(initialProfile?.stanford_affiliation ?? "");
  const [major, setMajor] = useState(initialProfile?.major ?? "");

  // Step 2 fields (optional)
  const [linkedinUrl, setLinkedinUrl] = useState(initialProfile?.linkedin_url ?? "");
  const [resumeFile, setResumeFile] = useState<UploadedFileInfo | null>(
    initialProfile?.resume_path
      ? { name: initialProfile.resume_name || "resume.pdf", meta: "Uploaded" }
      : null,
  );
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [resumeRetry, setResumeRetry] = useState<"upload" | "remove" | null>(null);
  const [resumeSuccess, setResumeSuccess] = useState<string | null>(null);

  // Step 3 fields (optional; "Soon" options excluded from submitted values)
  const [opportunities, setOpportunities] = useState<string[]>(initialProfile?.opportunities ?? []);
  const [industries, setIndustries] = useState<string[]>(initialProfile?.preferred_industries ?? []);
  const [expertise, setExpertise] = useState<string[]>(initialProfile?.expertise ?? []);
  const [connections, setConnections] = useState<string[]>(
    (initialProfile?.connections ?? []).filter(isStudentConnection),
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  const hasUnsavedInput =
    !completed &&
    (displayName !== initialDisplayName ||
      affiliation !== (initialProfile?.stanford_affiliation ?? "") ||
      major !== (initialProfile?.major ?? "") ||
      linkedinUrl !== (initialProfile?.linkedin_url ?? "") ||
      opportunities.length > 0 ||
      industries.length > 0 ||
      expertise.length > 0 ||
      connections.length > 0);
  useUnsavedChangesWarning(hasUnsavedInput && !saving);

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

    const cleanMajor = cleanSingleLine(major);
    if (cleanMajor && codePointLength(cleanMajor) > MAJOR_MAX) {
      next.major = `Keep your major to ${MAJOR_MAX} characters or fewer.`;
    } else if (cleanMajor && hasControlCharacters(cleanMajor)) {
      next.major = "Remove hidden control characters from your major.";
    }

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
    const normalized = normalizeLinkedInUrl(cleanSingleLine(linkedinUrl));
    if (normalized !== linkedinUrl && (normalized === "" || isLinkedInUrl(normalized))) {
      setLinkedinUrl(normalized);
    }
    const problem = linkedInUrlProblem(normalized);
    if (problem) {
      next.linkedin_url = problem;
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
    fd.set("major", cleanSingleLine(major));
    if (includeStep2) {
      fd.set("linkedin_url", normalizeLinkedInUrl(cleanSingleLine(linkedinUrl)));
    }
    if (includeStep3) {
      fd.set("opportunities_present", "1");
      opportunities.forEach((v) => fd.append("opportunities", v));
      fd.set("preferred_industries_present", "1");
      industries.forEach((v) => fd.append("preferred_industries", v));
      fd.set("expertise_present", "1");
      expertise.forEach((v) => fd.append("expertise", v));
      fd.set("connections_present", "1");
      connections.filter(isStudentConnection).forEach((v) => fd.append("connections", v));
    }
    if (complete) fd.set("complete", "1");
    return fd;
  }

  function goToStep(nextStep: number) {
    setStep(nextStep);
    setFormError(null);
    // Always keep ?step= so a saved Step 1 (needed before a resume upload)
    // doesn't make /onboarding send the student to the dashboard mid-flow.
    router.replace(`/onboarding?step=${nextStep + 1}`, { scroll: false });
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
      // while URL is already at /onboarding?step=2 so revalidation keeps the user on Step 2.
      if (!profileSavedRef.current) {
        const res = await saveStudentOnboarding(
          INITIAL_PROFILE_STATE,
          buildFormData({ includeStep2: false, includeStep3: false, complete: false }),
        ).catch((): ProfileActionState => ({ status: "error", message: "Couldn't save your basics. Please try again." }));
        if (res.status === "error") {
          setErrors(res.errors ?? {});
          setFormError(res.message ?? "Save your basics first.");
          if (res.errors?.display_name || res.errors?.stanford_affiliation || res.errors?.major) {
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
          setFormError(Object.keys(fieldErrors).length === 0 ? (res.message ?? "Couldn't save your profile. Please try again.") : null);
          if (fieldErrors.display_name || fieldErrors.stanford_affiliation || fieldErrors.major) {
            goToStep(0);
          } else if (fieldErrors.linkedin_url) {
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
        <form onSubmit={handleStep1Next} noValidate className="space-y-5">
          <div>
            <h1 className={CARD_TITLE}>Set up your student profile</h1>
            <p className="mt-1.5 text-[15px] leading-[22px] text-ink-2">
              Start with the essentials. Your student profile is private to you, and you can edit it anytime.
            </p>
          </div>

          <Field id="student-display-name" label="Full name" tag="Optional" error={errors.display_name}>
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
            placeholder="Select your affiliation"
            options={STUDENT_AFFILIATIONS}
            value={affiliation}
            error={errors.stanford_affiliation}
            onChange={(e) => {
              setAffiliation(e.target.value);
              clearFieldError("stanford_affiliation");
            }}
          />

          <Field id="student-major" label="Major or field of study" tag="Optional" error={errors.major}>
            {(control) => (
              <Input
                {...control}
                name="major"
                maxLength={MAJOR_MAX}
                placeholder="Computer Science, Bioengineering, Economics…"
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

          {formError && (
            <p role="alert" className="text-sm leading-5 text-danger">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-rule pt-5">
            <Button type="submit" disabled={saving || uploading}>
              Continue
            </Button>
          </div>
        </form>
      )}

      {step === 1 && (
        <form onSubmit={handleStep2Next} noValidate className="space-y-5">
          <div>
            <h1 className={CARD_TITLE}>Add your LinkedIn and resume</h1>
            <p className="mt-1.5 text-[15px] leading-[22px] text-ink-2">
              Both are optional. You can skip this step and add or update them later in Profile.
            </p>
          </div>

          <Field
            id="student-linkedin"
            label="LinkedIn profile URL"
            tag="Optional"
            hint={LINKEDIN_HINT}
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

          <div>
            <FileUpload
              id="student-resume"
              name="resume"
              kind="pdf"
              label="Resume"
              tag="Optional"
              accept={RESUME_ACCEPT}
              acceptedTypes={[RESUME_MIME]}
              maxBytes={RESUME_MAX_BYTES}
              hint="PDF only, up to 5 MB. Private — stored for your own access via short-lived links."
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
            <Button variant="quiet" className="justify-self-start" onClick={() => goToStep(0)} disabled={saving || uploading}>
              Back
            </Button>
            <div className="contents sm:flex sm:items-center sm:gap-2.5">
              <Button
                variant="secondary"
                className="order-last col-span-2 sm:order-none"
                onClick={() => {
                  setLinkedinUrl("");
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
          className="space-y-6"
        >
          <div>
            <h1 className={CARD_TITLE}>What are you looking for?</h1>
            <p className="mt-1.5 text-[15px] leading-[22px] text-ink-2">
              Choose as many as you like — all optional and editable anytime in Profile.
            </p>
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

          <ChipGroup
            legend="Looking for connections with"
            options={STUDENT_CONNECTION_DISPLAY_OPTIONS}
            value={connections}
            onChange={(next) => {
              setConnections(next.filter(isStudentConnection));
              clearFieldError("connections");
            }}
            error={errors.connections}
            disabled={saving}
          />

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
            <Button variant="quiet" className="justify-self-start" onClick={() => goToStep(1)} disabled={saving}>
              Back
            </Button>
            <div className="contents sm:flex sm:items-center sm:gap-2.5">
              <Button
                variant="secondary"
                className="order-last col-span-2 sm:order-none"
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
