"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect, useRef, useState } from "react";
import { saveInvestorProfile, type ProfileActionState } from "@/app/actions/profiles";
import { ChipGroup } from "@/components/paper/chips";
import { Field, Input, Textarea } from "@/components/paper/field";
import { useFocusFirstError, useServerForm } from "@/components/paper/form";
import { SaveRow } from "@/components/paper/save-row";
import { Select } from "@/components/paper/select";
import { useToast } from "@/components/paper/toast";
import { Switch } from "@/components/paper/toggle";
import { H2, LABEL, LINK, SMALL } from "@/components/paper/tokens";
import { PROFILE_FORM, PROFILE_SAVE_ROW, PROFILE_SAVE_ROW_DIRTY, SWITCH_ROW } from "./shared";
import { useHashFocus } from "@/components/paper/use-hash-focus";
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
  TITLE_MAX,
  cleanMultiLine,
  cleanSingleLine,
  hasControlCharacters,
  httpsUrlProblem,
  isHttpsUrl,
  isInvestorAffiliation,
  isInvestorCheckSize,
  isInvestorType,
  isLinkedInUrl,
  investorTypeLabel,
  linkedInUrlProblem,
  normalizeHttpsUrl,
  normalizeLinkedInUrl,
  type InvestorProfile,
} from "@/lib/profiles";
import { safeHttpUrl } from "@/lib/intros";
import { charLength, displayHost, SECTORS } from "@/lib/startups";
import { cn } from "@/lib/utils";

const INITIAL: ProfileActionState = { status: "idle" };
const failed = (message: string): ProfileActionState => ({ status: "error", message });

type InvestorSnapshot = {
  displayName: string;
  investorType: string;
  firmName: string;
  title: string;
  affiliation: string;
  currentlyInvesting: boolean;
  stageFocus: string[];
  checkSize: string;
  geography: string[];
  industryFocus: string[];
  firmDescription: string;
  linkedinUrl: string;
  firmWebsite: string;
};

function snapshot(v: InvestorSnapshot): string {
  return JSON.stringify([
    cleanSingleLine(v.displayName),
    v.investorType,
    cleanSingleLine(v.firmName),
    cleanSingleLine(v.title),
    v.affiliation,
    v.currentlyInvesting,
    [...v.stageFocus].sort(),
    v.checkSize,
    [...v.geography].sort(),
    [...v.industryFocus].sort(),
    cleanMultiLine(v.firmDescription),
    normalizeLinkedInUrl(cleanSingleLine(v.linkedinUrl)),
    normalizeHttpsUrl(cleanSingleLine(v.firmWebsite)),
  ]);
}

/** What the admins approved, as founders see it. */
function ReviewedDetails({ rows }: { rows: readonly (readonly [string, string | null])[] }) {
  return (
    <section aria-labelledby="investor-reviewed-heading" className="border-t border-rule pt-8">
      <h2 id="investor-reviewed-heading" className={H2}>
        Approved details
      </h2>
      <p className={cn(SMALL, "mt-2 text-pretty text-ink-2")}>Founders see these. Ask an admin to change them.</p>
      <dl className="mt-4">
        {rows.map(([label, value]) =>
          value ? (
            <div key={label} className="grid grid-cols-[88px_minmax(0,1fr)] gap-x-3 border-b border-rule py-2.5 last:border-b-0">
              <dt className={LABEL}>{label}</dt>
              <dd className={cn(SMALL, "text-ink [overflow-wrap:anywhere]")}>
                {safeHttpUrl(value) ? (
                  <a href={value} target="_blank" rel="noopener noreferrer nofollow ugc" className={LINK}>
                    {displayHost(value)}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  value
                )}
              </dd>
            </div>
          ) : null,
        )}
      </dl>
    </section>
  );
}

export function InvestorProfileForm({
  initialDisplayName,
  profile,
  reviewed,
}: {
  initialDisplayName: string | null;
  profile: InvestorProfile | null;
  /** The details an admin approved are shown, not edited (investor_profiles_keep_reviewed). */
  reviewed: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [state, formAction, pending] = useServerForm(saveInvestorProfile, INITIAL, failed);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state);
  useHashFocus();

  const [baseline, setBaseline] = useState<InvestorSnapshot>(() => ({
    displayName: initialDisplayName ?? "",
    investorType: profile?.investor_type ?? "",
    firmName: profile?.firm_name ?? "",
    title: profile?.title ?? "",
    affiliation: profile?.stanford_affiliation ?? "",
    currentlyInvesting: profile?.currently_investing ?? true,
    stageFocus: profile?.stage_focus ?? [],
    checkSize: profile?.check_size ?? "",
    geography: profile?.geography ?? [],
    industryFocus: profile?.industry_focus ?? [],
    firmDescription: profile?.firm_description ?? "",
    linkedinUrl: profile?.linkedin_url ?? "",
    firmWebsite: profile?.firm_website ?? "",
  }));

  const [displayName, setDisplayName] = useState(baseline.displayName);
  const [investorType, setInvestorType] = useState(baseline.investorType);
  const [firmName, setFirmName] = useState(baseline.firmName);
  const [title, setTitle] = useState(baseline.title);
  const [affiliation, setAffiliation] = useState(baseline.affiliation);
  const [currentlyInvesting, setCurrentlyInvesting] = useState(baseline.currentlyInvesting);
  const [stageFocus, setStageFocus] = useState<string[]>(baseline.stageFocus);
  const [checkSize, setCheckSize] = useState(baseline.checkSize);
  const [geography, setGeography] = useState<string[]>(baseline.geography);
  const [industryFocus, setIndustryFocus] = useState<string[]>(baseline.industryFocus);
  const [firmDescription, setFirmDescription] = useState(baseline.firmDescription);
  const [linkedinUrl, setLinkedinUrl] = useState(baseline.linkedinUrl);
  const [firmWebsite, setFirmWebsite] = useState(baseline.firmWebsite);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const current: InvestorSnapshot = {
    displayName,
    investorType,
    firmName,
    title,
    affiliation,
    currentlyInvesting,
    stageFocus,
    checkSize,
    geography,
    industryFocus,
    firmDescription,
    linkedinUrl,
    firmWebsite,
  };
  const currentRef = useRef(current);
  currentRef.current = current;
  const dirty = snapshot(current) !== snapshot(baseline);
  useUnsavedChangesWarning(dirty);

  const clearFeedback = (field?: string) => {
    setSavedMessage(null);
    setFormError(null);
    if (field) {
      setFieldErrors((prev) => {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  function validateField(
    field:
      | "display_name"
      | "investor_type"
      | "firm_name"
      | "title"
      | "stanford_affiliation"
      | "check_size"
      | "firm_description"
      | "linkedin_url"
      | "firm_website",
    raw?: string,
  ): string | null {
    if (field === "display_name") {
      const cleaned = cleanSingleLine(raw ?? displayName);
      if (charLength(cleaned) > DISPLAY_NAME_MAX) return `Keep your name to ${DISPLAY_NAME_MAX} characters or fewer.`;
      if (hasControlCharacters(cleaned)) return "Remove hidden control characters from your name.";
      return null;
    }
    if (field === "investor_type") {
      return isInvestorType(raw ?? investorType) ? null : "Choose your investor type.";
    }
    if (field === "firm_name") {
      const cleaned = cleanSingleLine(raw ?? firmName);
      if (cleaned && charLength(cleaned) > FIRM_NAME_MAX) return `Keep the firm name to ${FIRM_NAME_MAX} characters or fewer.`;
      if (cleaned && hasControlCharacters(cleaned)) return "Remove hidden control characters from the firm name.";
      return null;
    }
    if (field === "title") {
      const cleaned = cleanSingleLine(raw ?? title);
      if (cleaned && charLength(cleaned) > TITLE_MAX) return `Keep your position to ${TITLE_MAX} characters or fewer.`;
      if (cleaned && hasControlCharacters(cleaned)) return "Remove hidden control characters from your position.";
      return null;
    }
    if (field === "stanford_affiliation") {
      const val = raw ?? affiliation;
      if (val && !isInvestorAffiliation(val)) return "Choose a Stanford affiliation from the list.";
      return null;
    }
    if (field === "check_size") {
      const val = raw ?? checkSize;
      if (val && !isInvestorCheckSize(val)) return "Choose a check size from the list.";
      return null;
    }
    if (field === "firm_description") {
      const cleaned = cleanMultiLine(raw ?? firmDescription);
      if (cleaned && charLength(cleaned) > FIRM_DESCRIPTION_MAX) {
        return `Keep the description to ${FIRM_DESCRIPTION_MAX.toLocaleString("en-US")} characters or fewer.`;
      }
      if (cleaned && hasControlCharacters(cleaned, true)) return "Remove hidden control characters from the description.";
      return null;
    }
    if (field === "linkedin_url") {
      return linkedInUrlProblem(raw ?? linkedinUrl);
    }
    return httpsUrlProblem(raw ?? firmWebsite);
  }

  function validateAll(): Record<string, string> {
    const next: Record<string, string> = {};
    for (const key of [
      "display_name",
      "investor_type",
      "firm_name",
      "title",
      "stanford_affiliation",
      "check_size",
      "firm_description",
      "linkedin_url",
      "firm_website",
    ] as const) {
      const err = validateField(key);
      if (err) next[key] = err;
    }
    return next;
  }

  const submittedRef = useRef<string | null>(null);
  const lastStateRef = useRef(state);
  useEffect(() => {
    if (lastStateRef.current === state) return;
    lastStateRef.current = state;

    if (state.status === "ok") {
      const snap = currentRef.current;
      const saved: InvestorSnapshot = {
        displayName: state.values?.display_name ?? cleanSingleLine(snap.displayName),
        investorType: state.values?.investor_type ?? snap.investorType,
        firmName: state.values?.firm_name ?? cleanSingleLine(snap.firmName),
        title: state.values?.title ?? cleanSingleLine(snap.title),
        affiliation: state.values?.stanford_affiliation ?? snap.affiliation,
        currentlyInvesting: state.values?.currently_investing ?? snap.currentlyInvesting,
        stageFocus: state.values?.stage_focus ?? snap.stageFocus,
        checkSize: state.values?.check_size ?? snap.checkSize,
        geography: state.values?.geography ?? snap.geography,
        industryFocus: state.values?.industry_focus ?? snap.industryFocus,
        firmDescription: state.values?.firm_description ?? cleanMultiLine(snap.firmDescription),
        linkedinUrl: state.values?.linkedin_url ?? normalizeLinkedInUrl(cleanSingleLine(snap.linkedinUrl)),
        firmWebsite: state.values?.firm_website ?? normalizeHttpsUrl(cleanSingleLine(snap.firmWebsite)),
      };
      setBaseline(saved);
      // Anything typed while it saved stays, as unsaved changes.
      if (submittedRef.current === snapshot(snap)) {
        setDisplayName(saved.displayName);
        setInvestorType(saved.investorType);
        setFirmName(saved.firmName);
        setTitle(saved.title);
        setAffiliation(saved.affiliation);
        setCurrentlyInvesting(saved.currentlyInvesting);
        setStageFocus(saved.stageFocus);
        setCheckSize(saved.checkSize);
        setGeography(saved.geography);
        setIndustryFocus(saved.industryFocus);
        setFirmDescription(saved.firmDescription);
        setLinkedinUrl(saved.linkedinUrl);
        setFirmWebsite(saved.firmWebsite);
      }
      setFieldErrors({});
      setFormError(null);
      // SaveRow answers in place, so success doesn't also toast.
      setSavedMessage(state.message ?? "Saved");
      router.refresh();
    } else if (state.status === "error") {
      setSavedMessage(null);
      const nextFieldErrors = state.errors ?? {};
      if (Object.keys(nextFieldErrors).length > 0) {
        setFieldErrors(nextFieldErrors);
        setFormError(null);
        toast({ message: state.message ?? "Couldn't save your profile. Please try again.", tone: "danger" });
      } else {
        setFieldErrors({});
        setFormError(state.message ?? "Couldn't save your profile. Please try again.");
      }
    }
  }, [state, router, toast]);

  function submitForm() {
    if (pending) return;
    const normalizedLinkedIn = normalizeLinkedInUrl(cleanSingleLine(linkedinUrl));
    if (normalizedLinkedIn !== linkedinUrl && isLinkedInUrl(normalizedLinkedIn)) {
      setLinkedinUrl(normalizedLinkedIn);
    }
    const normalizedWebsite = normalizeHttpsUrl(cleanSingleLine(firmWebsite));
    if (normalizedWebsite !== firmWebsite && isHttpsUrl(normalizedWebsite)) {
      setFirmWebsite(normalizedWebsite);
    }

    const nextErrors = validateAll();
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setFormError(null);
      setSavedMessage(null);
      requestAnimationFrame(() => {
        formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']:enabled")?.focus();
      });
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setSavedMessage(null);
    const fd = new FormData();
    fd.set("display_name", cleanSingleLine(displayName));
    fd.set("investor_type", investorType);
    fd.set("firm_name", cleanSingleLine(firmName));
    fd.set("title", cleanSingleLine(title));
    fd.set("stanford_affiliation", affiliation);
    fd.set("currently_investing", currentlyInvesting ? "true" : "false");
    fd.set("stage_focus_present", "1");
    stageFocus.forEach((v) => fd.append("stage_focus", v));
    fd.set("check_size", checkSize);
    fd.set("geography_present", "1");
    geography.forEach((v) => fd.append("geography", v));
    fd.set("industry_focus_present", "1");
    industryFocus.forEach((v) => fd.append("industry_focus", v));
    fd.set("firm_description", cleanMultiLine(firmDescription));
    fd.set("linkedin_url", normalizedLinkedIn);
    fd.set("firm_website", normalizedWebsite);
    submittedRef.current = snapshot(current);
    startTransition(() => formAction(fd));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitForm();
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      aria-busy={pending || undefined}
      className={PROFILE_FORM}
    >
      <input type="hidden" name="currently_investing" value={currentlyInvesting ? "true" : "false"} />
      <input type="hidden" name="stage_focus_present" value="1" />
      <input type="hidden" name="geography_present" value="1" />
      <input type="hidden" name="industry_focus_present" value="1" />
      {reviewed && (
        // Sent unchanged with the rest when the form posts before JavaScript loads.
        <>
          <input type="hidden" name="investor_type" value={investorType} />
          <input type="hidden" name="firm_name" value={firmName} />
          <input type="hidden" name="title" value={title} />
          <input type="hidden" name="linkedin_url" value={linkedinUrl} />
          <input type="hidden" name="firm_website" value={firmWebsite} />
        </>
      )}

      <section aria-labelledby="investor-basics-heading" className="space-y-5">
        <div>
          <h2 id="investor-basics-heading" className={H2}>
            Basics
          </h2>
          <p className={cn(SMALL, "mt-2 text-pretty text-ink-2")}>Founders see your profile only with your intro requests.</p>
        </div>

        <Field
          id="investor-display-name"
          label="Display name"
          count={charLength(displayName)}
          max={DISPLAY_NAME_MAX}
          error={fieldErrors.display_name}
        >
          {(control) => (
            <Input
              {...control}
              name="display_name"
              autoComplete="name"
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                clearFeedback("display_name");
              }}
              onBlur={() => {
                const err = validateField("display_name");
                if (err) setFieldErrors((prev) => ({ ...prev, display_name: err }));
              }}
              placeholder="Your name"
            />
          )}
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          {!reviewed && (
            <div id="investor-type" className="scroll-mt-8">
              <Select
                id="investor-type-select"
                name="investor_type"
                label="Investor type"
                tag="Required"
                options={INVESTOR_TYPES}
                placeholder="Select investor type"
                value={investorType}
                onChange={(e) => {
                  setInvestorType(e.target.value);
                  clearFeedback("investor_type");
                }}
                onBlur={() => {
                  const err = validateField("investor_type");
                  if (err) setFieldErrors((prev) => ({ ...prev, investor_type: err }));
                }}
                error={fieldErrors.investor_type}
                required
              />
            </div>
          )}

          <Select
            id="investor-affiliation"
            name="stanford_affiliation"
            label="Stanford affiliation"
            options={INVESTOR_AFFILIATIONS}
            placeholder="Not set"
            placeholderDisabled={false}
            value={affiliation}
            onChange={(e) => {
              setAffiliation(e.target.value);
              clearFeedback("stanford_affiliation");
            }}
            error={fieldErrors.stanford_affiliation}
          />
        </div>

        {!reviewed && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div id="investor-firm-name" className="scroll-mt-8">
              <Field
                id="investor-firm-name-input"
                label="Firm or organization"
                count={charLength(firmName)}
                max={FIRM_NAME_MAX}
                error={fieldErrors.firm_name}
              >
                {(control) => (
                  <Input
                    {...control}
                    name="firm_name"
                    autoComplete="organization"
                    value={firmName}
                    onChange={(e) => {
                      setFirmName(e.target.value);
                      clearFeedback("firm_name");
                    }}
                    onBlur={() => {
                      const err = validateField("firm_name");
                      if (err) setFieldErrors((prev) => ({ ...prev, firm_name: err }));
                    }}
                    placeholder="Sequoia, Independent…"
                  />
                )}
              </Field>
            </div>

            <Field
              id="investor-title"
              label="Position or title"
              count={charLength(title)}
              max={TITLE_MAX}
              error={fieldErrors.title}
            >
              {(control) => (
                <Input
                  {...control}
                  name="title"
                  autoComplete="organization-title"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    clearFeedback("title");
                  }}
                  onBlur={() => {
                    const err = validateField("title");
                    if (err) setFieldErrors((prev) => ({ ...prev, title: err }));
                  }}
                  placeholder="Partner, Principal, Angel…"
                />
              )}
            </Field>
          </div>
        )}

        <div className={SWITCH_ROW}>
          <label htmlFor="investor-currently-investing" className={cn(SMALL, "min-w-0 flex-1 font-semibold text-ink")}>
            Currently investing
          </label>
          <Switch
            id="investor-currently-investing"
            checked={currentlyInvesting}
            onCheckedChange={(checked) => {
              setCurrentlyInvesting(checked);
              clearFeedback();
            }}
            label="Currently investing"
            onText="Yes"
            offText="No"
            className="shrink-0"
          />
        </div>
      </section>

      <section aria-labelledby="investor-focus-heading" className="space-y-6 border-t border-rule pt-8">
        <h2 id="investor-focus-heading" className={H2}>
          Focus
        </h2>

        <div id="investor-stages" className="scroll-mt-8">
          <ChipGroup
            name="stage_focus"
            legend="Stage focus"
            options={INVESTOR_STAGES}
            value={stageFocus}
            onChange={(next) => {
              setStageFocus(next);
              clearFeedback("stage_focus");
            }}
            error={fieldErrors.stage_focus}
          />
        </div>

        <div id="investor-check-size" className="scroll-mt-8">
          <Select
            id="investor-check-size-select"
            name="check_size"
            label="Typical check size"
            options={INVESTOR_CHECK_SIZES}
            placeholder="Not set"
            placeholderDisabled={false}
            value={checkSize}
            onChange={(e) => {
              setCheckSize(e.target.value);
              clearFeedback("check_size");
            }}
            error={fieldErrors.check_size}
          />
        </div>

        <div id="investor-geography" className="scroll-mt-8">
          <ChipGroup
            name="geography"
            legend="Geography"
            options={INVESTOR_GEOGRAPHIES}
            value={geography}
            onChange={(next) => {
              setGeography(next);
              clearFeedback("geography");
            }}
            error={fieldErrors.geography}
          />
        </div>

        <div id="investor-industries" className="scroll-mt-8">
          <ChipGroup
            name="industry_focus"
            legend="Industry focus"
            options={SECTORS}
            value={industryFocus}
            onChange={(next) => {
              setIndustryFocus(next);
              clearFeedback("industry_focus");
            }}
            error={fieldErrors.industry_focus}
          />
        </div>

        <div id="investor-firm-description" className="scroll-mt-8">
          <Field
            id="investor-firm-description-input"
            label="About your firm"
            count={charLength(firmDescription)}
            max={FIRM_DESCRIPTION_MAX}
            error={fieldErrors.firm_description}
          >
            {(control) => (
              <Textarea
                {...control}
                name="firm_description"
                value={firmDescription}
                onChange={(e) => {
                  setFirmDescription(e.target.value);
                  clearFeedback("firm_description");
                }}
                onBlur={() => {
                  const err = validateField("firm_description");
                  if (err) setFieldErrors((prev) => ({ ...prev, firm_description: err }));
                }}
                placeholder="What you like to back, thesis, or notable portfolio…"
                className="min-h-32"
              />
            )}
          </Field>
        </div>
      </section>

      {reviewed ? (
        <ReviewedDetails
          rows={[
            ["Type", investorTypeLabel(investorType)],
            ["Firm", firmName],
            ["Title", title],
            ["LinkedIn", linkedinUrl],
            ["Website", firmWebsite],
          ]}
        />
      ) : (
        <section aria-labelledby="investor-links-heading" className="space-y-5 border-t border-rule pt-8">
          <h2 id="investor-links-heading" className={H2}>
            Links
          </h2>

          <div id="investor-linkedin" className="scroll-mt-8">
            <Field
              id="investor-linkedin-input"
              label="LinkedIn"
              error={fieldErrors.linkedin_url}
            >
              {(control) => (
                <Input
                  {...control}
                  name="linkedin_url"
                  type="url"
                  autoComplete="off"
                  inputMode="url"
                  spellCheck={false}
                  value={linkedinUrl}
                  onChange={(e) => {
                    setLinkedinUrl(e.target.value);
                    clearFeedback("linkedin_url");
                  }}
                  onBlur={() => {
                    const normalized = normalizeLinkedInUrl(linkedinUrl);
                    if (normalized !== linkedinUrl && (normalized === "" || isLinkedInUrl(normalized))) {
                      setLinkedinUrl(normalized);
                    }
                    const err = validateField("linkedin_url", normalized);
                    if (err) setFieldErrors((prev) => ({ ...prev, linkedin_url: err }));
                  }}
                  placeholder="linkedin.com/in/your-handle"
                />
              )}
            </Field>
          </div>

          <Field
            id="investor-firm-website"
            label="Firm website"
            error={fieldErrors.firm_website}
          >
            {(control) => (
              <Input
                {...control}
                name="firm_website"
                type="url"
                autoComplete="url"
                inputMode="url"
                spellCheck={false}
                value={firmWebsite}
                onChange={(e) => {
                  setFirmWebsite(e.target.value);
                  clearFeedback("firm_website");
                }}
                onBlur={() => {
                  const normalized = normalizeHttpsUrl(firmWebsite);
                  if (normalized !== firmWebsite && (normalized === "" || isHttpsUrl(normalized))) {
                    setFirmWebsite(normalized);
                  }
                  const err = validateField("firm_website", normalized);
                  if (err) setFieldErrors((prev) => ({ ...prev, firm_website: err }));
                }}
                placeholder="firm.com"
              />
            )}
          </Field>
        </section>
      )}

      <SaveRow
        label="Save profile"
        pending={pending}
        dirty={dirty}
        error={formError}
        onRetry={submitForm}
        savedMessage={savedMessage}
        className={cn(PROFILE_SAVE_ROW, dirty && PROFILE_SAVE_ROW_DIRTY)}
      />
    </form>
  );
}
