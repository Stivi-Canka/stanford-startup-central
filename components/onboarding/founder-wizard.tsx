"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { saveFounderOnboarding, type ProfileActionState } from "@/app/actions/profiles";
import { Button } from "@/components/paper/button";
import { ChipGroup } from "@/components/paper/chips";
import { Field, Input } from "@/components/paper/field";
import { Select } from "@/components/paper/select";
import { StepTrack, type StepItem } from "@/components/paper/step-track";
import { useToast } from "@/components/paper/toast";
import { Switch } from "@/components/paper/toggle";
import { CARD_TITLE, META } from "@/components/paper/tokens";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import {
  COFOUNDER_SKILLS,
  DISPLAY_NAME_MAX,
  FOUNDER_AFFILIATIONS,
  FOUNDER_ROLES,
  LINKEDIN_HINT,
  URL_HINT,
  cleanSingleLine,
  codePointLength,
  hasControlCharacters,
  httpsUrlProblem,
  isFounderAffiliation,
  isFounderRole,
  isHttpsUrl,
  isLinkedInUrl,
  linkedInUrlProblem,
  normalizeHttpsUrl,
  normalizeLinkedInUrl,
  type FounderProfile,
} from "@/lib/profiles";
import { cn } from "@/lib/utils";

const STEPS: readonly StepItem[] = [
  { id: "basics", label: "Basics" },
  { id: "links", label: "Links & cofounder" },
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
  const containerRef = useRef<HTMLDivElement>(null);
  const lastIncludeStep2Ref = useRef(true);
  const [step, setStep] = useState(Math.max(0, Math.min(1, initialStep)));
  const [saving, startSave] = useTransition();

  // Step 1 (required essentials)
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [affiliation, setAffiliation] = useState(initialProfile?.stanford_affiliation ?? "");
  const [currentRole, setCurrentRole] = useState(initialProfile?.founder_role ?? "");

  // Step 2 (optional links & cofounder search)
  const [linkedinUrl, setLinkedinUrl] = useState(initialProfile?.linkedin_url ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(initialProfile?.website_url ?? "");
  const [lookingForCofounder, setLookingForCofounder] = useState(initialProfile?.looking_for_cofounder ?? false);
  const [cofounderNeeds, setCofounderNeeds] = useState<string[]>(initialProfile?.cofounder_needs ?? []);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  const hasUnsavedInput =
    !completed &&
    (displayName !== initialDisplayName ||
      affiliation !== (initialProfile?.stanford_affiliation ?? "") ||
      currentRole !== (initialProfile?.founder_role ?? "") ||
      linkedinUrl !== (initialProfile?.linkedin_url ?? "") ||
      websiteUrl !== (initialProfile?.website_url ?? "") ||
      lookingForCofounder !== (initialProfile?.looking_for_cofounder ?? false) ||
      cofounderNeeds.length > 0);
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

    if (!isFounderAffiliation(affiliation)) next.stanford_affiliation = "Choose your Stanford affiliation.";
    if (!isFounderRole(currentRole)) next.founder_role = "Choose your current role.";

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
    const link = normalizeLinkedInUrl(cleanSingleLine(linkedinUrl));
    if (link !== linkedinUrl && (link === "" || isLinkedInUrl(link))) {
      setLinkedinUrl(link);
    }
    const linkProblem = linkedInUrlProblem(link);
    if (linkProblem) next.linkedin_url = linkProblem;

    const site = normalizeHttpsUrl(cleanSingleLine(websiteUrl));
    if (site !== websiteUrl && (site === "" || isHttpsUrl(site))) {
      setWebsiteUrl(site);
    }
    const siteProblem = httpsUrlProblem(site);
    if (siteProblem) next.website_url = siteProblem;

    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length > 0) {
      focusFirstInvalid();
      return false;
    }
    return true;
  }

  function submitFinal(includeStep2: boolean) {
    if (saving) return;
    lastIncludeStep2Ref.current = includeStep2;
    if (!validateStep1()) {
      setStep(0);
      return;
    }
    if (includeStep2 && !validateStep2()) return;

    const fd = new FormData();
    fd.set("display_name", cleanSingleLine(displayName));
    fd.set("stanford_affiliation", affiliation);
    fd.set("founder_role", currentRole);
    if (includeStep2) {
      fd.set("linkedin_url", normalizeLinkedInUrl(cleanSingleLine(linkedinUrl)));
      fd.set("website_url", normalizeHttpsUrl(cleanSingleLine(websiteUrl)));
      fd.set("cofounder_present", "1");
      fd.set("looking_for_cofounder", lookingForCofounder ? "true" : "false");
      if (lookingForCofounder) {
        cofounderNeeds.forEach((v) => fd.append("cofounder_needs", v));
      }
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
          setFormError(
            Object.keys(fieldErrors).length === 0 ? (res.message ?? "Couldn't save your profile. Please try again.") : null,
          );
          if (fieldErrors.display_name || fieldErrors.stanford_affiliation || fieldErrors.founder_role) {
            setStep(0);
          }
          focusFirstInvalid();
          return;
        }
        setCompleted(true);
        toast({ tone: "ok", message: "Founder profile ready." });
        router.replace("/dashboard");
      } catch (error) {
        if (isNextRedirect(error)) {
          setCompleted(true);
          toast({ tone: "ok", message: "Founder profile ready." });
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
        ariaLabel="Founder onboarding progress"
        onStepSelect={(index) => {
          if (!saving && index < step) {
            setFormError(null);
            setStep(index);
          }
        }}
      />

      {step === 0 && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (saving) return;
            if (validateStep1()) setStep(1);
          }}
          noValidate
          className="space-y-5"
        >
          <div>
            <h1 className={CARD_TITLE}>Set up your founder profile</h1>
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
            id="founder-affiliation"
            name="stanford_affiliation"
            label="Stanford affiliation"
            tag="Required"
            placeholder="Select your affiliation"
            options={FOUNDER_AFFILIATIONS}
            value={affiliation}
            error={errors.stanford_affiliation}
            onChange={(e) => {
              setAffiliation(e.target.value);
              clearFieldError("stanford_affiliation");
            }}
            required
          />

          <Select
            id="founder-role"
            name="founder_role"
            label="Current role"
            tag="Required"
            placeholder="Select your role"
            options={FOUNDER_ROLES}
            value={currentRole}
            error={errors.founder_role}
            onChange={(e) => {
              setCurrentRole(e.target.value);
              clearFieldError("founder_role");
            }}
            required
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
            <h1 className={CARD_TITLE}>Links and cofounder search</h1>
            <p className="mt-1.5 text-[15px] leading-[22px] text-ink-2">
              Optional. You can add or change these later in Profile.
            </p>
          </div>

          <Field
            id="founder-linkedin"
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

          <Field
            id="founder-website"
            label="Personal website URL"
            tag="Optional"
            hint={URL_HINT}
            error={errors.website_url}
          >
            {(control) => (
              <Input
                {...control}
                name="website_url"
                type="url"
                inputMode="url"
                spellCheck={false}
                placeholder="yoursite.com"
                value={websiteUrl}
                onChange={(e) => {
                  setWebsiteUrl(e.target.value);
                  clearFieldError("website_url");
                }}
                onBlur={() => {
                  const normalized = normalizeHttpsUrl(websiteUrl);
                  if (normalized !== websiteUrl && (normalized === "" || isHttpsUrl(normalized))) {
                    setWebsiteUrl(normalized);
                  }
                  const problem = httpsUrlProblem(normalized);
                  if (problem) setErrors((prev) => ({ ...prev, website_url: problem }));
                }}
              />
            )}
          </Field>

          <div className="space-y-4 border-t border-rule pt-5">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-paper border border-rule bg-paper-sheet px-4 py-3.5">
              <div className="min-w-0">
                <label
                  htmlFor="founder-onboarding-cofounder"
                  className="text-[15px] font-semibold leading-[22px] text-ink"
                >
                  Looking for a cofounder
                </label>
                <p className={cn(META, "mt-0.5")}>Turn on to specify the skills you need.</p>
              </div>
              <Switch
                id="founder-onboarding-cofounder"
                checked={lookingForCofounder}
                onCheckedChange={(checked) => {
                  setLookingForCofounder(checked);
                  clearFieldError("cofounder_needs");
                }}
                label="Looking for a cofounder"
                onText="Yes"
                offText="No"
                disabled={saving}
              />
            </div>

            {lookingForCofounder && (
              <ChipGroup
                legend="What you need"
                options={COFOUNDER_SKILLS}
                value={cofounderNeeds}
                onChange={(next) => {
                  setCofounderNeeds(next);
                  clearFieldError("cofounder_needs");
                }}
                error={errors.cofounder_needs}
                disabled={saving}
              />
            )}
          </div>

          {formError && (
            <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <p className="text-sm leading-5 text-danger">{formError}</p>
              {!saving && (
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() => submitFinal(lastIncludeStep2Ref.current)}
                >
                  Retry
                </Button>
              )}
            </div>
          )}

          {/* Back always sits left of Continue (DESIGN.md). Phones: Back and
              Continue share the first row, Skip takes the full row below. */}
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5 border-t border-rule pt-5 sm:flex sm:justify-between">
            <Button
              variant="quiet"
              className="justify-self-start"
              onClick={() => {
                setFormError(null);
                setStep(0);
              }}
              disabled={saving}
            >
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
