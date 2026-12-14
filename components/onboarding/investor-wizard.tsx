"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { saveInvestorOnboarding, type ProfileActionState } from "@/app/actions/profiles";
import { Button } from "@/components/paper/button";
import { ChipGroup } from "@/components/paper/chips";
import { Field, Input, Textarea } from "@/components/paper/field";
import { Select } from "@/components/paper/select";
import { StepTrack, type StepItem } from "@/components/paper/step-track";
import { useToast } from "@/components/paper/toast";
import { Switch } from "@/components/paper/toggle";
import { CARD_TITLE, META } from "@/components/paper/tokens";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import {
  DISPLAY_NAME_MAX,
  FIRM_DESCRIPTION_MAX,
  FIRM_NAME_MAX,
  INVESTOR_AFFILIATIONS,
  INVESTOR_CHECK_SIZES,
  INVESTOR_GEOGRAPHIES,
  INVESTOR_STAGES,
  INVESTOR_TYPES,
  LINKEDIN_HINT,
  TITLE_MAX,
  URL_HINT,
  cleanMultiLine,
  cleanSingleLine,
  codePointLength,
  hasControlCharacters,
  httpsUrlProblem,
  isHttpsUrl,
  isInvestorAffiliation,
  isInvestorCheckSize,
  isInvestorType,
  isLinkedInUrl,
  linkedInUrlProblem,
  normalizeHttpsUrl,
  normalizeLinkedInUrl,
  type InvestorProfile,
} from "@/lib/profiles";
import { SECTORS } from "@/lib/startups";
import { cn } from "@/lib/utils";

const STEPS: readonly StepItem[] = [
  { id: "basics", label: "Basics" },
  { id: "focus", label: "Focus & links" },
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

export function InvestorOnboarding({
  initialDisplayName,
  initialProfile,
  initialStep = 0,
}: {
  initialDisplayName: string;
  initialProfile: InvestorProfile | null;
  initialStep?: number;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const containerRef = useRef<HTMLDivElement>(null);
  const lastIncludeStep2Ref = useRef(true);
  const [step, setStep] = useState(Math.max(0, Math.min(1, initialStep)));
  const [saving, startSave] = useTransition();

  // Step 1 (investor type required; name, firm, title, affiliation, currently investing optional/defaulted)
  const initialCurrentlyInvesting = initialProfile?.currently_investing ?? true;
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [investorType, setInvestorType] = useState(initialProfile?.investor_type ?? "");
  const [firmName, setFirmName] = useState(initialProfile?.firm_name ?? "");
  const [title, setTitle] = useState(initialProfile?.title ?? "");
  const [affiliation, setAffiliation] = useState(initialProfile?.stanford_affiliation ?? "");
  const [currentlyInvesting, setCurrentlyInvesting] = useState(initialCurrentlyInvesting);

  // Step 2 (optional focus & links)
  const [stageFocus, setStageFocus] = useState<string[]>(initialProfile?.stage_focus ?? []);
  const [checkSize, setCheckSize] = useState(initialProfile?.check_size ?? "");
  const [geography, setGeography] = useState<string[]>(initialProfile?.geography ?? []);
  const [industryFocus, setIndustryFocus] = useState<string[]>(initialProfile?.industry_focus ?? []);
  const [firmDescription, setFirmDescription] = useState(initialProfile?.firm_description ?? "");
  const [linkedinUrl, setLinkedinUrl] = useState(initialProfile?.linkedin_url ?? "");
  const [firmWebsite, setFirmWebsite] = useState(initialProfile?.firm_website ?? "");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  const hasUnsavedInput =
    !completed &&
    (displayName !== initialDisplayName ||
      investorType !== (initialProfile?.investor_type ?? "") ||
      firmName !== (initialProfile?.firm_name ?? "") ||
      title !== (initialProfile?.title ?? "") ||
      affiliation !== (initialProfile?.stanford_affiliation ?? "") ||
      currentlyInvesting !== initialCurrentlyInvesting ||
      stageFocus.length > 0 ||
      checkSize !== (initialProfile?.check_size ?? "") ||
      geography.length > 0 ||
      industryFocus.length > 0 ||
      firmDescription !== (initialProfile?.firm_description ?? "") ||
      linkedinUrl !== (initialProfile?.linkedin_url ?? "") ||
      firmWebsite !== (initialProfile?.firm_website ?? ""));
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

    if (!isInvestorType(investorType)) next.investor_type = "Choose your investor type.";

    const firm = cleanSingleLine(firmName);
    if (firm && codePointLength(firm) > FIRM_NAME_MAX) next.firm_name = `Keep the firm name to ${FIRM_NAME_MAX} characters or fewer.`;
    else if (firm && hasControlCharacters(firm)) next.firm_name = "Remove hidden control characters from the firm name.";

    const cleanTitle = cleanSingleLine(title);
    if (cleanTitle && codePointLength(cleanTitle) > TITLE_MAX) next.title = `Keep your position to ${TITLE_MAX} characters or fewer.`;
    else if (cleanTitle && hasControlCharacters(cleanTitle)) next.title = "Remove hidden control characters from your position.";

    if (affiliation && !isInvestorAffiliation(affiliation)) next.stanford_affiliation = "Choose a Stanford affiliation from the list.";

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
    if (checkSize && !isInvestorCheckSize(checkSize)) {
      next.check_size = "Choose a check size from the list.";
    }
    const desc = cleanMultiLine(firmDescription);
    if (desc && codePointLength(desc) > FIRM_DESCRIPTION_MAX) {
      next.firm_description = `Keep the description to ${FIRM_DESCRIPTION_MAX.toLocaleString("en-US")} characters or fewer.`;
    } else if (desc && hasControlCharacters(desc, true)) {
      next.firm_description = "Remove hidden control characters from the description.";
    }
    const link = normalizeLinkedInUrl(cleanSingleLine(linkedinUrl));
    if (link !== linkedinUrl && (link === "" || isLinkedInUrl(link))) {
      setLinkedinUrl(link);
    }
    const linkProblem = linkedInUrlProblem(link);
    if (linkProblem) next.linkedin_url = linkProblem;

    const site = normalizeHttpsUrl(cleanSingleLine(firmWebsite));
    if (site !== firmWebsite && (site === "" || isHttpsUrl(site))) {
      setFirmWebsite(site);
    }
    const siteProblem = httpsUrlProblem(site);
    if (siteProblem) next.firm_website = siteProblem;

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
    fd.set("investor_type", investorType);
    fd.set("firm_name", cleanSingleLine(firmName));
    fd.set("title", cleanSingleLine(title));
    fd.set("stanford_affiliation", affiliation);
    fd.set("currently_investing", currentlyInvesting ? "true" : "false");
    if (includeStep2) {
      fd.set("stage_focus_present", "1");
      stageFocus.forEach((v) => fd.append("stage_focus", v));
      fd.set("check_size", checkSize);
      fd.set("geography_present", "1");
      geography.forEach((v) => fd.append("geography", v));
      fd.set("industry_focus_present", "1");
      industryFocus.forEach((v) => fd.append("industry_focus", v));
      fd.set("firm_description", cleanMultiLine(firmDescription));
      fd.set("linkedin_url", normalizeLinkedInUrl(cleanSingleLine(linkedinUrl)));
      fd.set("firm_website", normalizeHttpsUrl(cleanSingleLine(firmWebsite)));
    }
    fd.set("complete", "1");

    setErrors({});
    setFormError(null);
    startSave(async () => {
      try {
        const res = await saveInvestorOnboarding(INITIAL_STATE, fd);
        if (res.status === "error") {
          const fieldErrors = res.errors ?? {};
          setErrors(fieldErrors);
          setFormError(
            Object.keys(fieldErrors).length === 0 ? (res.message ?? "Couldn't save your profile. Please try again.") : null,
          );
          if (
            fieldErrors.display_name ||
            fieldErrors.investor_type ||
            fieldErrors.firm_name ||
            fieldErrors.title ||
            fieldErrors.stanford_affiliation
          ) {
            setStep(0);
          }
          focusFirstInvalid();
          return;
        }
        setCompleted(true);
        toast({ tone: "ok", message: "Investor profile ready." });
        router.replace("/dashboard");
      } catch (error) {
        if (isNextRedirect(error)) {
          setCompleted(true);
          toast({ tone: "ok", message: "Investor profile ready." });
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
        ariaLabel="Investor onboarding progress"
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
            <h1 className={CARD_TITLE}>Set up your investor profile</h1>
            <p className="mt-1.5 text-[15px] leading-[22px] text-ink-2">
              Your investor profile stays private and is shown to a founder only alongside an intro request.
            </p>
          </div>

          <Field id="investor-display-name" label="Full name" tag="Optional" error={errors.display_name}>
            {(control) => (
              <Input
                {...control}
                name="display_name"
                autoComplete="name"
                maxLength={DISPLAY_NAME_MAX}
                placeholder="Jordan Patel"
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
            tag="Required"
            id="investor-type"
            name="investor_type"
            label="Investor type"
            placeholder="Select investor type"
            options={INVESTOR_TYPES}
            value={investorType}
            error={errors.investor_type}
            onChange={(e) => {
              setInvestorType(e.target.value);
              clearFieldError("investor_type");
            }}
            required
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="investor-firm" label="Firm or organization" tag="Optional" error={errors.firm_name}>
              {(control) => (
                <Input
                  {...control}
                  name="firm_name"
                  maxLength={FIRM_NAME_MAX}
                  placeholder="Sequoia, Independent…"
                  value={firmName}
                  onChange={(e) => {
                    setFirmName(e.target.value);
                    clearFieldError("firm_name");
                  }}
                />
              )}
            </Field>

            <Field id="investor-title" label="Position or title" tag="Optional" error={errors.title}>
              {(control) => (
                <Input
                  {...control}
                  name="title"
                  maxLength={TITLE_MAX}
                  placeholder="Partner, Principal, Angel…"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    clearFieldError("title");
                  }}
                />
              )}
            </Field>
          </div>

          <Select
            id="investor-affiliation"
            name="stanford_affiliation"
            label="Stanford affiliation"
            tag="Optional"
            placeholder="Select if applicable"
            placeholderDisabled={false}
            options={INVESTOR_AFFILIATIONS}
            value={affiliation}
            error={errors.stanford_affiliation}
            onChange={(e) => {
              setAffiliation(e.target.value);
              clearFieldError("stanford_affiliation");
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-paper border border-rule bg-paper-sheet px-4 py-3.5">
            <div className="min-w-0">
              <label
                htmlFor="investor-onboarding-investing"
                className="text-[15px] font-semibold leading-[22px] text-ink"
              >
                Currently investing
              </label>
              <p className={cn(META, "mt-0.5")}>Let founders know whether you are actively deploying capital.</p>
            </div>
            <Switch
              id="investor-onboarding-investing"
              checked={currentlyInvesting}
              onCheckedChange={(checked) => {
                setCurrentlyInvesting(checked);
                setFormError(null);
              }}
              label="Currently investing"
              onText="Yes"
              offText="No"
              disabled={saving}
            />
          </div>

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
            <h1 className={CARD_TITLE}>Focus areas and links</h1>
            <p className="mt-1.5 text-[15px] leading-[22px] text-ink-2">
              Optional. You can skip and edit these later in Profile.
            </p>
          </div>

          <ChipGroup
            legend="Stage focus"
            options={INVESTOR_STAGES}
            value={stageFocus}
            onChange={(next) => {
              setStageFocus(next);
              clearFieldError("stage_focus");
            }}
            error={errors.stage_focus}
            disabled={saving}
          />

          <Select
            id="investor-onboarding-check-size"
            name="check_size"
            label="Typical check size"
            tag="Optional"
            placeholder="Select typical check size"
            placeholderDisabled={false}
            options={INVESTOR_CHECK_SIZES}
            value={checkSize}
            error={errors.check_size}
            disabled={saving}
            onChange={(e) => {
              setCheckSize(e.target.value);
              clearFieldError("check_size");
            }}
          />

          <ChipGroup
            legend="Geography"
            options={INVESTOR_GEOGRAPHIES}
            value={geography}
            onChange={(next) => {
              setGeography(next);
              clearFieldError("geography");
            }}
            error={errors.geography}
            disabled={saving}
          />

          <ChipGroup
            legend="Industry focus"
            options={SECTORS}
            value={industryFocus}
            onChange={(next) => {
              setIndustryFocus(next);
              clearFieldError("industry_focus");
            }}
            error={errors.industry_focus}
            disabled={saving}
          />

          <Field
            id="investor-firm-description"
            label="Firm or organization description"
            tag="Optional"
            count={codePointLength(firmDescription)}
            max={FIRM_DESCRIPTION_MAX}
            error={errors.firm_description}
          >
            {(control) => (
              <Textarea
                {...control}
                name="firm_description"
                maxLength={FIRM_DESCRIPTION_MAX}
                placeholder="What you like to back, thesis, or notable portfolio…"
                value={firmDescription}
                onChange={(e) => {
                  setFirmDescription(e.target.value);
                  clearFieldError("firm_description");
                }}
                className="min-h-[112px]"
              />
            )}
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              id="investor-linkedin"
              label="LinkedIn URL"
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
                  placeholder="linkedin.com/in/…"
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
              id="investor-website"
              label="Firm website"
              tag="Optional"
              hint={URL_HINT}
              error={errors.firm_website}
            >
              {(control) => (
                <Input
                  {...control}
                  name="firm_website"
                  type="url"
                  inputMode="url"
                  spellCheck={false}
                  placeholder="firm.com"
                  value={firmWebsite}
                  onChange={(e) => {
                    setFirmWebsite(e.target.value);
                    clearFieldError("firm_website");
                  }}
                  onBlur={() => {
                    const normalized = normalizeHttpsUrl(firmWebsite);
                    if (normalized !== firmWebsite && (normalized === "" || isHttpsUrl(normalized))) {
                      setFirmWebsite(normalized);
                    }
                    const problem = httpsUrlProblem(normalized);
                    if (problem) setErrors((prev) => ({ ...prev, firm_website: problem }));
                  }}
                />
              )}
            </Field>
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
