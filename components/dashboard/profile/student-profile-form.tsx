"use client";

import { useActionState, useRef, useState } from "react";
import { saveStudentProfile, type ProfileActionState } from "@/app/actions/profiles";
import { submitWithoutReset, useFocusFirstError } from "@/components/paper/form";
import { SaveRow } from "@/components/paper/save-row";
import { ChipGroup } from "@/components/paper/chips";
import { Field, Input } from "@/components/paper/field";
import { Select } from "@/components/paper/select";
import { H2 } from "@/components/paper/tokens";
import {
  DISPLAY_NAME_MAX,
  MAJOR_MAX,
  STUDENT_AFFILIATIONS,
  STUDENT_CONNECTION_DISPLAY_OPTIONS,
  STUDENT_EXPERTISE,
  STUDENT_OPPORTUNITIES,
  type StudentProfile,
} from "@/lib/profiles";
import { charLength, SECTORS } from "@/lib/startups";
import { ResumeControl } from "./resume-control";

const INITIAL: ProfileActionState = { status: "idle" };

export function StudentProfileForm({
  initialDisplayName,
  profile,
}: {
  initialDisplayName: string | null;
  profile: StudentProfile;
}) {
  const [state, formAction, pending] = useActionState(saveStudentProfile, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state);

  const [displayName, setDisplayName] = useState(initialDisplayName ?? "");
  const [affiliation, setAffiliation] = useState(profile.stanford_affiliation);
  const [major, setMajor] = useState(profile.major ?? "");
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedin_url ?? "");
  const [opportunities, setOpportunities] = useState<string[]>(profile.opportunities ?? []);
  const [industries, setIndustries] = useState<string[]>(profile.preferred_industries ?? []);
  const [expertise, setExpertise] = useState<string[]>(profile.expertise ?? []);
  const [connections, setConnections] = useState<string[]>(profile.connections ?? []);

  const errors = state.status === "error" ? (state.errors ?? {}) : {};
  const formError = state.status === "error" && Object.keys(errors).length === 0 ? state.message : null;

  return (
    <div className="w-full space-y-10">
      <form
        ref={formRef}
        action={formAction}
        onSubmit={submitWithoutReset(formAction)}
        noValidate
        aria-busy={pending || undefined}
        className="space-y-8"
      >
        <section aria-labelledby="student-basics-heading" className="space-y-5">
          <div>
            <h2 id="student-basics-heading" className={H2}>
              Personal details
            </h2>
            <p className="mt-2 text-sm text-ink-2">Only you can see this profile.</p>
          </div>

          <Field
            id="display_name"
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

          <div id="affiliation" className="scroll-mt-8">
            <Select
              id="stanford_affiliation"
              name="stanford_affiliation"
              label="Stanford affiliation"
              tag="Required"
              options={STUDENT_AFFILIATIONS}
              placeholder="Choose your affiliation"
              value={affiliation}
              onChange={(e) => setAffiliation(e.target.value)}
              error={errors.stanford_affiliation}
              required
            />
          </div>

          <div id="major" className="scroll-mt-8">
            <Field
              id="student-major"
              label="Major or field of study"
              tag="Optional"
              count={charLength(major)}
              max={MAJOR_MAX}
              error={errors.major}
            >
              {(control) => (
                <Input
                  {...control}
                  name="major"
                  value={major}
                  onChange={(e) => setMajor(e.target.value)}
                  placeholder="e.g. Computer Science, Mechanical Engineering"
                />
              )}
            </Field>
          </div>

          <div id="linkedin" className="scroll-mt-8">
            <Field
              id="student-linkedin"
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
          </div>
        </section>

        <section aria-labelledby="student-interests-heading" className="space-y-6 border-t border-rule pt-8">
          <h2 id="student-interests-heading" className={H2}>
            Interests &amp; goals
          </h2>

          <div id="opportunities" className="scroll-mt-8">
            <ChipGroup
              name="opportunities"
              legend="Looking for opportunities as"
              options={STUDENT_OPPORTUNITIES}
              value={opportunities}
              onChange={setOpportunities}
              error={errors.opportunities}
            />
          </div>

          <div id="industries" className="scroll-mt-8">
            <ChipGroup
              name="preferred_industries"
              legend="Preferred industries"
              options={SECTORS}
              value={industries}
              onChange={setIndustries}
              error={errors.preferred_industries}
            />
          </div>

          <div id="expertise" className="scroll-mt-8">
            <ChipGroup
              name="expertise"
              legend="Areas of expertise and interest"
              options={STUDENT_EXPERTISE}
              value={expertise}
              onChange={setExpertise}
              error={errors.expertise}
            />
          </div>

          <div id="connections" className="scroll-mt-8">
            <ChipGroup
              name="connections"
              legend="Looking for connections with"
              options={STUDENT_CONNECTION_DISPLAY_OPTIONS}
              value={connections}
              onChange={setConnections}
              error={errors.connections}
            />
          </div>
        </section>

        <SaveRow
          label="Save profile"
          pending={pending}
          error={formError}
          success={state.status === "ok" ? state.message : null}
          className="border-t border-rule pt-6"
        />
      </form>

      <ResumeControl initialName={profile.resume_name} initialUploadedAt={profile.resume_uploaded_at} />
    </div>
  );
}
