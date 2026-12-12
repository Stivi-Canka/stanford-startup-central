"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { saveFounderProfile, type ProfileActionState } from "@/app/actions/profiles";
import { submitWithoutReset, useFocusFirstError } from "@/components/dashboard/founder/fields";
import { Button } from "@/components/paper/button";
import { Field, Input } from "@/components/paper/field";
import { Select } from "@/components/paper/select";
import { useToast } from "@/components/paper/toast";
import { H2, META } from "@/components/paper/tokens";
import {
  DISPLAY_NAME_MAX,
  FOUNDER_AFFILIATIONS,
  FOUNDER_ROLES,
  type FounderProfile,
} from "@/lib/profiles";
import { charLength } from "@/lib/startups";
import { cn } from "@/lib/utils";

const INITIAL: ProfileActionState = { status: "idle" };

export function FounderProfileForm({
  initialDisplayName,
  profile,
}: {
  initialDisplayName: string | null;
  profile: FounderProfile;
}) {
  const { toast } = useToast();
  const [state, formAction, pending] = useActionState(saveFounderProfile, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state);

  const [displayName, setDisplayName] = useState(initialDisplayName ?? "");
  const [affiliation, setAffiliation] = useState(profile.stanford_affiliation);
  const [currentRole, setCurrentRole] = useState(profile.current_role);
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedin_url ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(profile.website_url ?? "");

  const lastState = useRef(state);
  useEffect(() => {
    if (lastState.current === state) return;
    lastState.current = state;
    if (state.status === "ok" && state.message) {
      toast({ message: state.message, tone: "ok" });
    } else if (state.status === "error" && state.message && !state.errors) {
      toast({ message: state.message, tone: "danger" });
    }
  }, [state, toast]);

  const errors = state.status === "error" ? (state.errors ?? {}) : {};
  const formError = state.status === "error" && Object.keys(errors).length === 0 ? state.message : null;

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={submitWithoutReset(formAction)}
      noValidate
      aria-busy={pending || undefined}
      className="w-full max-w-[640px] space-y-6"
    >
      <div>
        <h2 className={H2}>Founder profile</h2>
        <p className={cn(META, "mt-1.5")}>
          Your personal founder details. Manage your startup dossier from the Dashboard.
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
          name="current_role"
          label="Current role"
          tag="Required"
          options={FOUNDER_ROLES}
          placeholder="Choose role"
          value={currentRole}
          onChange={(e) => setCurrentRole(e.target.value)}
          error={errors.current_role}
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

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-rule pt-6">
        <Button type="submit" loading={pending} loadingLabel="Saving…">
          Save profile
        </Button>
        <p
          aria-live="polite"
          className={cn(
            "text-sm leading-5",
            formError ? "text-danger" : state.status === "ok" ? "text-ok" : "sr-only",
          )}
        >
          {formError ?? (state.status === "ok" ? state.message : "")}
        </p>
      </div>
    </form>
  );
}
