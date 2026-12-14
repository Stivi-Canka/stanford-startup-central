"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { saveStudentProfile, type ProfileActionState } from "@/app/actions/profiles";
import { ChipGroup } from "@/components/paper/chips";
import { Field, Input } from "@/components/paper/field";
import { useFocusFirstError } from "@/components/paper/form";
import { SaveRow } from "@/components/paper/save-row";
import { Select } from "@/components/paper/select";
import { useToast } from "@/components/paper/toast";
import { H2 } from "@/components/paper/tokens";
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
  hasControlCharacters,
  isLinkedInUrl,
  isStudentAffiliation,
  isStudentConnection,
  linkedInUrlProblem,
  normalizeLinkedInUrl,
  type StudentProfile,
} from "@/lib/profiles";
import { charLength, SECTORS } from "@/lib/startups";
import { ResumeControl } from "./resume-control";

const INITIAL: ProfileActionState = { status: "idle" };

type StudentSnapshot = {
  displayName: string;
  affiliation: string;
  major: string;
  linkedinUrl: string;
  opportunities: string[];
  industries: string[];
  expertise: string[];
  connections: string[];
};

function snapshot(v: StudentSnapshot): string {
  return JSON.stringify([
    cleanSingleLine(v.displayName),
    v.affiliation,
    cleanSingleLine(v.major),
    normalizeLinkedInUrl(cleanSingleLine(v.linkedinUrl)),
    [...v.opportunities].sort(),
    [...v.industries].sort(),
    [...v.expertise].sort(),
    [...v.connections].sort(),
  ]);
}

export function StudentProfileForm({
  initialDisplayName,
  profile,
}: {
  initialDisplayName: string | null;
  profile: StudentProfile;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [state, formAction, pending] = useActionState(saveStudentProfile, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state);

  const [baseline, setBaseline] = useState<StudentSnapshot>(() => ({
    displayName: initialDisplayName ?? "",
    affiliation: profile.stanford_affiliation,
    major: profile.major ?? "",
    linkedinUrl: profile.linkedin_url ?? "",
    opportunities: profile.opportunities ?? [],
    industries: profile.preferred_industries ?? [],
    expertise: profile.expertise ?? [],
    connections: (profile.connections ?? []).filter(isStudentConnection),
  }));

  const [displayName, setDisplayName] = useState(baseline.displayName);
  const [affiliation, setAffiliation] = useState(baseline.affiliation);
  const [major, setMajor] = useState(baseline.major);
  const [linkedinUrl, setLinkedinUrl] = useState(baseline.linkedinUrl);
  const [opportunities, setOpportunities] = useState<string[]>(baseline.opportunities);
  const [industries, setIndustries] = useState<string[]>(baseline.industries);
  const [expertise, setExpertise] = useState<string[]>(baseline.expertise);
  const [connections, setConnections] = useState<string[]>(baseline.connections);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const current: StudentSnapshot = {
    displayName,
    affiliation,
    major,
    linkedinUrl,
    opportunities,
    industries,
    expertise,
    connections,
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

  function validateField(field: "display_name" | "stanford_affiliation" | "major" | "linkedin_url", raw?: string): string | null {
    if (field === "display_name") {
      const cleaned = cleanSingleLine(raw ?? displayName);
      if (charLength(cleaned) > DISPLAY_NAME_MAX) return `Keep your name to ${DISPLAY_NAME_MAX} characters or fewer.`;
      if (hasControlCharacters(cleaned)) return "Remove hidden control characters from your name.";
      return null;
    }
    if (field === "stanford_affiliation") {
      return isStudentAffiliation(raw ?? affiliation) ? null : "Choose your Stanford affiliation.";
    }
    if (field === "major") {
      const cleaned = cleanSingleLine(raw ?? major);
      if (cleaned && charLength(cleaned) > MAJOR_MAX) return `Keep your major to ${MAJOR_MAX} characters or fewer.`;
      if (cleaned && hasControlCharacters(cleaned)) return "Remove hidden control characters from your major.";
      return null;
    }
    return linkedInUrlProblem(raw ?? linkedinUrl);
  }

  function validateAll(): Record<string, string> {
    const next: Record<string, string> = {};
    for (const key of ["display_name", "stanford_affiliation", "major", "linkedin_url"] as const) {
      const err = validateField(key);
      if (err) next[key] = err;
    }
    return next;
  }

  const lastStateRef = useRef(state);
  useEffect(() => {
    if (lastStateRef.current === state) return;
    lastStateRef.current = state;

    if (state.status === "ok") {
      const snap = currentRef.current;
      const saved: StudentSnapshot = {
        displayName: state.values?.display_name ?? cleanSingleLine(snap.displayName),
        affiliation: state.values?.stanford_affiliation ?? snap.affiliation,
        major: state.values?.major ?? cleanSingleLine(snap.major),
        linkedinUrl: state.values?.linkedin_url ?? normalizeLinkedInUrl(cleanSingleLine(snap.linkedinUrl)),
        opportunities: state.values?.opportunities ?? snap.opportunities,
        industries: state.values?.preferred_industries ?? snap.industries,
        expertise: state.values?.expertise ?? snap.expertise,
        connections: state.values?.connections ?? snap.connections,
      };
      setBaseline(saved);
      setDisplayName(saved.displayName);
      setAffiliation(saved.affiliation);
      setMajor(saved.major);
      setLinkedinUrl(saved.linkedinUrl);
      setOpportunities(saved.opportunities);
      setIndustries(saved.industries);
      setExpertise(saved.expertise);
      setConnections(saved.connections);
      setFieldErrors({});
      setFormError(null);
      setSavedMessage(state.message ?? "Profile saved.");
      toast({ message: "Profile saved.", tone: "ok" });
      router.refresh();
    } else if (state.status === "error") {
      setSavedMessage(null);
      const nextFieldErrors = state.errors ?? {};
      if (Object.keys(nextFieldErrors).length > 0) {
        setFieldErrors(nextFieldErrors);
        setFormError(null);
      } else {
        setFieldErrors({});
        setFormError(state.message ?? "Couldn't save your profile. Please try again.");
      }
      toast({ message: state.message ?? "Couldn't save your profile. Please try again.", tone: "danger" });
    }
  }, [state, router, toast]);

  function submitForm() {
    if (pending) return;
    const normalizedLinkedIn = normalizeLinkedInUrl(cleanSingleLine(linkedinUrl));
    if (normalizedLinkedIn !== linkedinUrl && isLinkedInUrl(normalizedLinkedIn)) {
      setLinkedinUrl(normalizedLinkedIn);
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
    fd.set("stanford_affiliation", affiliation);
    fd.set("major", cleanSingleLine(major));
    fd.set("linkedin_url", normalizedLinkedIn);
    fd.set("opportunities_present", "1");
    opportunities.forEach((v) => fd.append("opportunities", v));
    fd.set("preferred_industries_present", "1");
    industries.forEach((v) => fd.append("preferred_industries", v));
    fd.set("expertise_present", "1");
    expertise.forEach((v) => fd.append("expertise", v));
    fd.set("connections_present", "1");
    connections.filter(isStudentConnection).forEach((v) => fd.append("connections", v));
    startTransition(() => formAction(fd));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitForm();
  }

  return (
    <div className="w-full space-y-10">
      <form
        ref={formRef}
        action={formAction}
        onSubmit={handleSubmit}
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

          <div id="affiliation" className="scroll-mt-8">
            <Select
              id="stanford_affiliation"
              name="stanford_affiliation"
              label="Stanford affiliation"
              tag="Required"
              options={STUDENT_AFFILIATIONS}
              placeholder="Choose your affiliation"
              value={affiliation}
              onChange={(e) => {
                setAffiliation(e.target.value);
                clearFeedback("stanford_affiliation");
              }}
              onBlur={() => {
                const err = validateField("stanford_affiliation");
                if (err) setFieldErrors((prev) => ({ ...prev, stanford_affiliation: err }));
              }}
              error={fieldErrors.stanford_affiliation}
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
              error={fieldErrors.major}
            >
              {(control) => (
                <Input
                  {...control}
                  name="major"
                  value={major}
                  onChange={(e) => {
                    setMajor(e.target.value);
                    clearFeedback("major");
                  }}
                  onBlur={() => {
                    const err = validateField("major");
                    if (err) setFieldErrors((prev) => ({ ...prev, major: err }));
                  }}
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
              hint={LINKEDIN_HINT}
              error={fieldErrors.linkedin_url}
            >
              {(control) => (
                <Input
                  {...control}
                  name="linkedin_url"
                  type="url"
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
              onChange={(next) => {
                setOpportunities(next);
                clearFeedback("opportunities");
              }}
              error={fieldErrors.opportunities}
            />
          </div>

          <div id="industries" className="scroll-mt-8">
            <ChipGroup
              name="preferred_industries"
              legend="Preferred industries"
              options={SECTORS}
              value={industries}
              onChange={(next) => {
                setIndustries(next);
                clearFeedback("preferred_industries");
              }}
              error={fieldErrors.preferred_industries}
            />
          </div>

          <div id="expertise" className="scroll-mt-8">
            <ChipGroup
              name="expertise"
              legend="Areas of expertise and interest"
              options={STUDENT_EXPERTISE}
              value={expertise}
              onChange={(next) => {
                setExpertise(next);
                clearFeedback("expertise");
              }}
              error={fieldErrors.expertise}
            />
          </div>

          <div id="connections" className="scroll-mt-8">
            <ChipGroup
              name="connections"
              legend="Looking for connections with"
              options={STUDENT_CONNECTION_DISPLAY_OPTIONS}
              value={connections}
              onChange={(next) => {
                setConnections(next.filter(isStudentConnection));
                clearFeedback("connections");
              }}
              error={fieldErrors.connections}
            />
          </div>
        </section>

        <SaveRow
          label="Save profile"
          pending={pending}
          dirty={dirty}
          error={formError}
          onRetry={submitForm}
          savedMessage={savedMessage}
          className="border-t border-rule pt-6"
        />
      </form>

      <ResumeControl initialName={profile.resume_name} initialUploadedAt={profile.resume_uploaded_at} />
    </div>
  );
}
