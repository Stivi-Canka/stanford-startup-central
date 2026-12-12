"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveFounderOnboarding, type ProfileActionState } from "@/app/actions/profiles";
import { Button } from "@/components/paper/button";
import { Field, Input } from "@/components/paper/field";
import { Select } from "@/components/paper/select";
import { StepTrack, type StepItem } from "@/components/paper/step-track";
import { useToast } from "@/components/paper/toast";
import { H1 } from "@/components/paper/tokens";
import {
  DISPLAY_NAME_MAX,
  FOUNDER_AFFILIATIONS,
  FOUNDER_ROLES,
  cleanSingleLine,
  codePointLength,
  hasControlCharacters,
  isFounderAffiliation,
  isFounderRole,
  isHttpsUrl,
  isLinkedInUrl,
  type FounderProfile,
} from "@/lib/profiles";
import { cn } from "@/lib/utils";

const STEPS: readonly StepItem[] = [
  { id: "basics", label: "Basics" },
  { id: "links", label: "Links" },
];

const INITIAL_STATE: ProfileActionState = { status: "idle" };

function isNextRedirect(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string" &&
    (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
  );
}

export function FounderOnboarding({
  initialDisplayName,
  initialProfile,
  initialStep = 0,
}: {
  initialDisplayName: string;
  initialProfile: FounderProfile | null;
  initialStep?: number;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = useState(Math.max(0, Math.min(1, initialStep)));
  const [saving, startSave] = useTransition();

  // Step 1 (required essentials)
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [affiliation, setAffiliation] = useState(initialProfile?.stanford_affiliation ?? "");
  const [currentRole, setCurrentRole] = useState(initialProfile?.founder_role ?? "");

  // Step 2 (optional links)
  const [linkedinUrl, setLinkedinUrl] = useState(initialProfile?.linkedin_url ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(initialProfile?.website_url ?? "");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  function validateStep1(): boolean {
    const next: Record<string, string> = {};
    const name = cleanSingleLine(displayName);
    if (codePointLength(name) > DISPLAY_NAME_MAX) next.display_name = `Keep your name to ${DISPLAY_NAME_MAX} characters or fewer.`;
    else if (hasControlCharacters(name)) next.display_name = "Remove hidden control characters from your name.";

    if (!isFounderAffiliation(affiliation)) next.stanford_affiliation = "Choose your Stanford affiliation.";
    if (!isFounderRole(currentRole)) next.founder_role = "Choose your current role.";

    setErrors(next);
    setFormError(null);
    return Object.keys(next).length === 0;
  }

  function validateStep2(): boolean {
    const next: Record<string, string> = {};
    const link = cleanSingleLine(linkedinUrl);
    if (link && !isLinkedInUrl(link)) {
      next.linkedin_url = "Enter a full LinkedIn URL starting with https://linkedin.com/in/…";
    }
    const site = cleanSingleLine(websiteUrl);
    if (site && !isHttpsUrl(site)) {
      next.website_url = "Enter a full URL starting with https://, like https://example.com.";
    }
    setErrors(next);
    setFormError(null);
    return Object.keys(next).length === 0;
  }

  function submitFinal(includeLinks: boolean) {
    if (saving) return;
    if (!validateStep1()) {
      setStep(0);
      return;
    }
    if (includeLinks && !validateStep2()) return;

    const fd = new FormData();
    fd.set("display_name", cleanSingleLine(displayName));
    fd.set("stanford_affiliation", affiliation);
    fd.set("founder_role", currentRole);
    if (includeLinks) {
      fd.set("linkedin_url", cleanSingleLine(linkedinUrl));
      fd.set("website_url", cleanSingleLine(websiteUrl));
    }
    fd.set("complete", "1");

    setErrors({});
    setFormError(null);
    startSave(async () => {
      try {
        const res = await saveFounderOnboarding(INITIAL_STATE, fd);
        if (res.status === "error") {
          const fieldErrors = res.errors ?? {};
          setErrors(fieldErrors);
          setFormError(res.message ?? "Couldn't save your profile. Please try again.");
          if (fieldErrors.display_name || fieldErrors.stanford_affiliation || fieldErrors.founder_role) {
            setStep(0);
          }
          return;
        }
        toast({ tone: "ok", message: "Founder profile ready." });
        router.replace("/dashboard");
      } catch (error) {
        if (isNextRedirect(error)) {
          toast({ tone: "ok", message: "Founder profile ready." });
          throw error;
        }
        setFormError("Couldn't save your profile. Please try again.");
      }
    });
  }

  return (
    <div className="space-y-6">
      <StepTrack
        steps={STEPS}
        current={step}
        ariaLabel="Founder onboarding progress"
        onStepSelect={(index) => {
          if (!saving && index < step) setStep(index);
        }}
      />

      {step === 0 && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (validateStep1()) setStep(1);
          }}
          noValidate
          className="space-y-5"
        >
          <div>
            <h1 className={cn(H1, "text-[26px] leading-[30px] sm:text-[30px] sm:leading-[34px]")}>
              Set up your founder profile
            </h1>
            <p className="mt-1.5 text-[15px] leading-[22px] text-ink-2">
              Tell us a little about yourself. You&apos;ll create and manage your startup dossier on your dashboard next.
            </p>
          </div>

          <Field id="founder-display-name" label="Full name" tag="Optional" error={errors.display_name}>
            {(control) => (
              <Input
                {...control}
                name="display_name"
                autoComplete="name"
                maxLength={DISPLAY_NAME_MAX}
                placeholder="Alex Chen"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (errors.display_name) setErrors((prev) => ({ ...prev, display_name: "" }));
                }}
              />
            )}
          </Field>

          <Select
            id="founder-affiliation"
            name="stanford_affiliation"
            label="Stanford affiliation"
            placeholder="Select your affiliation"
            options={FOUNDER_AFFILIATIONS}
            value={affiliation}
            error={errors.stanford_affiliation}
            onChange={(e) => {
              setAffiliation(e.target.value);
              if (errors.stanford_affiliation) setErrors((prev) => ({ ...prev, stanford_affiliation: "" }));
            }}
          />

          <Select
            id="founder-role"
            name="founder_role"
            label="Current role"
            placeholder="Select your role"
            options={FOUNDER_ROLES}
            value={currentRole}
            error={errors.founder_role}
            onChange={(e) => {
              setCurrentRole(e.target.value);
              if (errors.founder_role) setErrors((prev) => ({ ...prev, founder_role: "" }));
            }}
          />

          {formError && (
            <p role="alert" className="text-sm leading-5 text-danger">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-rule pt-5">
            <Button type="submit" disabled={saving}>
              Continue
            </Button>
          </div>
        </form>
      )}

      {step === 1 && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submitFinal(true);
          }}
          noValidate
          className="space-y-5"
        >
          <div>
            <h1 className={cn(H1, "text-[26px] leading-[30px] sm:text-[30px] sm:leading-[34px]")}>
              Add your links
            </h1>
            <p className="mt-1.5 text-[15px] leading-[22px] text-ink-2">
              Optional. You can add or change these later in Profile.
            </p>
          </div>

          <Field
            id="founder-linkedin"
            label="LinkedIn profile URL"
            tag="Optional"
            hint="Use a full https://linkedin.com/in/… link."
            error={errors.linkedin_url}
          >
            {(control) => (
              <Input
                {...control}
                name="linkedin_url"
                type="url"
                inputMode="url"
                spellCheck={false}
                placeholder="https://linkedin.com/in/your-name"
                value={linkedinUrl}
                onChange={(e) => {
                  setLinkedinUrl(e.target.value);
                  if (errors.linkedin_url) setErrors((prev) => ({ ...prev, linkedin_url: "" }));
                }}
              />
            )}
          </Field>

          <Field
            id="founder-website"
            label="Personal website URL"
            tag="Optional"
            hint="Must start with https://."
            error={errors.website_url}
          >
            {(control) => (
              <Input
                {...control}
                name="website_url"
                type="url"
                inputMode="url"
                spellCheck={false}
                placeholder="https://yoursite.com"
                value={websiteUrl}
                onChange={(e) => {
                  setWebsiteUrl(e.target.value);
                  if (errors.website_url) setErrors((prev) => ({ ...prev, website_url: "" }));
                }}
              />
            )}
          </Field>

          {formError && (
            <p role="alert" className="text-sm leading-5 text-danger">
              {formError}
            </p>
          )}

          {/* Phones: the two actions side by side, Back underneath. */}
          <div className="flex flex-col-reverse gap-3 border-t border-rule pt-5 sm:flex-row sm:items-center sm:justify-between">
            <Button variant="quiet" className="self-start" onClick={() => setStep(0)} disabled={saving}>
              Back
            </Button>
            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
              <Button variant="secondary" onClick={() => submitFinal(false)} disabled={saving}>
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
