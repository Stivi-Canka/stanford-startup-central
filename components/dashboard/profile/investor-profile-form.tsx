"use client";

import { useActionState, useRef, useState } from "react";
import { saveInvestorProfile, type ProfileActionState } from "@/app/actions/profiles";
import { submitWithoutReset, useFocusFirstError } from "@/components/paper/form";
import { SaveRow } from "@/components/paper/save-row";
import { ChipGroup } from "@/components/paper/chips";
import { Field, Input, Textarea } from "@/components/paper/field";
import { Select } from "@/components/paper/select";
import { H2 } from "@/components/paper/tokens";
import {
  DISPLAY_NAME_MAX,
  FIRM_DESCRIPTION_MAX,
  FIRM_NAME_MAX,
  INVESTOR_AFFILIATIONS,
  INVESTOR_TYPES,
  TITLE_MAX,
  type InvestorProfile,
} from "@/lib/profiles";
import { charLength, SECTORS } from "@/lib/startups";

const INITIAL: ProfileActionState = { status: "idle" };

export function InvestorProfileForm({
  initialDisplayName,
  profile,
}: {
  initialDisplayName: string | null;
  profile: InvestorProfile;
}) {
  const [state, formAction, pending] = useActionState(saveInvestorProfile, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state);

  const [displayName, setDisplayName] = useState(initialDisplayName ?? "");
  const [investorType, setInvestorType] = useState(profile.investor_type);
  const [firmName, setFirmName] = useState(profile.firm_name ?? "");
  const [title, setTitle] = useState(profile.title ?? "");
  const [affiliation, setAffiliation] = useState(profile.stanford_affiliation ?? "");
  const [industryFocus, setIndustryFocus] = useState<string[]>(profile.industry_focus ?? []);
  const [firmDescription, setFirmDescription] = useState(profile.firm_description ?? "");
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedin_url ?? "");
  const [firmWebsite, setFirmWebsite] = useState(profile.firm_website ?? "");

  const errors = state.status === "error" ? (state.errors ?? {}) : {};
  const formError = state.status === "error" && Object.keys(errors).length === 0 ? state.message : null;

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={submitWithoutReset(formAction)}
      noValidate
      aria-busy={pending || undefined}
      className="w-full space-y-8"
    >
      <section aria-labelledby="investor-basics-heading" className="space-y-5">
        <div>
          <h2 id="investor-basics-heading" className={H2}>
            Personal details
          </h2>
          <p className="mt-2 text-sm text-ink-2">Only you can see this profile.</p>
        </div>

        <Field
          id="investor-display-name"
          label="Display name"
          count={charLength(displayName)}
          max={DISPLAY_NAME_MAX}
          error={errors.display_name}
        >
          {(control) => (
            <Input
              {...control}
              name="display_name"
              autoComplete="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
            />
          )}
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Select
            id="investor-type"
            name="investor_type"
            label="Investor type"
            tag="Required"
            options={INVESTOR_TYPES}
            placeholder="Choose investor type"
            value={investorType}
            onChange={(e) => setInvestorType(e.target.value)}
            error={errors.investor_type}
            required
          />

          <Select
            id="investor-affiliation"
            name="stanford_affiliation"
            label="Stanford affiliation"
            tag="Optional"
            options={INVESTOR_AFFILIATIONS}
            placeholder="Select if applicable"
            placeholderDisabled={false}
            value={affiliation}
            onChange={(e) => setAffiliation(e.target.value)}
            error={errors.stanford_affiliation}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="investor-firm-name"
            label="Firm or organization"
            tag="Optional"
            count={charLength(firmName)}
            max={FIRM_NAME_MAX}
            error={errors.firm_name}
          >
            {(control) => (
              <Input
                {...control}
                name="firm_name"
                value={firmName}
                onChange={(e) => setFirmName(e.target.value)}
                placeholder="e.g. Sequoia Capital"
              />
            )}
          </Field>

          <Field
            id="investor-title"
            label="Position or title"
            tag="Optional"
            count={charLength(title)}
            max={TITLE_MAX}
            error={errors.title}
          >
            {(control) => (
              <Input
                {...control}
                name="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Partner, Principal"
              />
            )}
          </Field>
        </div>
      </section>

      <section aria-labelledby="investor-focus-heading" className="space-y-6 border-t border-rule pt-8">
        <h2 id="investor-focus-heading" className={H2}>
          Focus &amp; links
        </h2>

        <ChipGroup
          name="industry_focus"
          legend="Industry focus"
          options={SECTORS}
          value={industryFocus}
          onChange={setIndustryFocus}
          error={errors.industry_focus}
        />

        <Field
          id="investor-firm-description"
          label="Firm or organization description"
          tag="Optional"
          count={charLength(firmDescription)}
          max={FIRM_DESCRIPTION_MAX}
          hint="Plain text. Line breaks are kept."
          error={errors.firm_description}
        >
          {(control) => (
            <Textarea
              {...control}
              name="firm_description"
              value={firmDescription}
              onChange={(e) => setFirmDescription(e.target.value)}
              placeholder="Stage focus, check size, or thesis"
              className="min-h-32"
            />
          )}
        </Field>

        <Field
          id="investor-linkedin"
          label="LinkedIn URL"
          tag="Optional"
          hint="Full URL starting with https://linkedin.com/in/…"
          error={errors.linkedin_url}
        >
          {(control) => (
            <Input
              {...control}
              name="linkedin_url"
              type="url"
              inputMode="url"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/your-handle"
            />
          )}
        </Field>

        <Field
          id="investor-firm-website"
          label="Firm website"
          tag="Optional"
          hint="Must start with https://"
          error={errors.firm_website}
        >
          {(control) => (
            <Input
              {...control}
              name="firm_website"
              type="url"
              inputMode="url"
              value={firmWebsite}
              onChange={(e) => setFirmWebsite(e.target.value)}
              placeholder="https://example.com"
            />
          )}
        </Field>
      </section>

      <SaveRow
        label="Save profile"
        pending={pending}
        error={formError}
        success={state.status === "ok" ? state.message : null}
        className="border-t border-rule pt-6"
      />
    </form>
  );
}
