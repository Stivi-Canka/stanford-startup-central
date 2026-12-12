"use client";

import { useActionState, useRef, useState } from "react";
import { saveFounderProfile, type ProfileActionState } from "@/app/actions/profiles";
import { submitWithoutReset, useFocusFirstError } from "@/components/paper/form";
import { SaveRow } from "@/components/paper/save-row";
import { Field, Input } from "@/components/paper/field";
import { Select } from "@/components/paper/select";
import { H2 } from "@/components/paper/tokens";
import {
  DISPLAY_NAME_MAX,
  FOUNDER_AFFILIATIONS,
  FOUNDER_ROLES,
  type FounderProfile,
} from "@/lib/profiles";
import { charLength } from "@/lib/startups";

const INITIAL: ProfileActionState = { status: "idle" };

export function FounderProfileForm({
  initialDisplayName,
  profile,
}: {
  initialDisplayName: string | null;
  profile: FounderProfile;
}) {
  const [state, formAction, pending] = useActionState(saveFounderProfile, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state);

  const [displayName, setDisplayName] = useState(initialDisplayName ?? "");
  const [affiliation, setAffiliation] = useState(profile.stanford_affiliation);
  const [currentRole, setCurrentRole] = useState(profile.founder_role);
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedin_url ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(profile.website_url ?? "");

  const errors = state.status === "error" ? (state.errors ?? {}) : {};
  const formError = state.status === "error" && Object.keys(errors).length === 0 ? state.message : null;

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={submitWithoutReset(formAction)}
      noValidate
      aria-busy={pending || undefined}
      className="w-full space-y-5"
    >
      <div>
        <h2 className={H2}>Personal details</h2>
        <p className="mt-2 text-sm text-ink-2">
          Only you can see this profile. Edit public founder details on your dashboard.
        </p>
      </div>

      <Field
        id="founder-display-name"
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
          id="founder-affiliation"
          name="stanford_affiliation"
          label="Stanford affiliation"
          tag="Required"
          options={FOUNDER_AFFILIATIONS}
          placeholder="Choose affiliation"
          value={affiliation}
          onChange={(e) => setAffiliation(e.target.value)}
          error={errors.stanford_affiliation}
          required
        />

        <Select
          id="founder-role"
          name="founder_role"
          label="Current role"
          tag="Required"
          options={FOUNDER_ROLES}
          placeholder="Choose role"
          value={currentRole}
          onChange={(e) => setCurrentRole(e.target.value)}
          error={errors.founder_role}
          required
        />
      </div>

      <Field
        id="founder-linkedin"
        label="LinkedIn profile"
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
        id="founder-website"
        label="Personal website"
        tag="Optional"
        hint="Must start with https://"
        error={errors.website_url}
      >
        {(control) => (
          <Input
            {...control}
            name="website_url"
            type="url"
            inputMode="url"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            placeholder="https://example.com"
          />
        )}
      </Field>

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
