"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { saveStudentProfile, type ProfileActionState } from "@/app/actions/profiles";
import { ChipGroup } from "@/components/paper/chips";
import { ChoiceList } from "@/components/paper/choice-list";
import { Field, Input } from "@/components/paper/field";
import { useFocusFirstError, useHydrated } from "@/components/paper/form";
import { PaperTag } from "@/components/paper/marks";
import { SaveRow } from "@/components/paper/save-row";
import { Select } from "@/components/paper/select";
import { TagInput } from "@/components/paper/tag-input";
import { useToast } from "@/components/paper/toast";
import { Switch } from "@/components/paper/toggle";
import { H2, META } from "@/components/paper/tokens";
import { useHashFocus } from "@/components/paper/use-hash-focus";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import {
  AVAILABILITY_COMMITMENTS,
  COFOUNDER_SKILLS,
  COFOUNDER_STATUSES,
  DISPLAY_NAME_MAX,
  GITHUB_HINT,
  HEADLINE_MAX,
  LINKEDIN_HINT,
  MAJOR_MAX,
  SKILL_MAX_LEN,
  SKILLS_MAX,
  STUDENT_AFFILIATIONS,
  STUDENT_CONNECTION_DISPLAY_OPTIONS,
  STUDENT_EXPERTISE,
  STUDENT_OPPORTUNITIES,
  STUDENT_VISIBILITIES,
  URL_HINT,
  WORK_AUTHORIZATIONS,
  WORK_LOCATIONS,
  availabilityWhenOptions,
  cleanSingleLine,
  githubUrlProblem,
  hasControlCharacters,
  httpsUrlProblem,
  isAvailabilityCommitment,
  isAvailabilityWhen,
  isCofounderStatus,
  isGitHubUrl,
  isHttpsUrl,
  isLinkedInUrl,
  isStudentAffiliation,
  isStudentConnection,
  isStudentVisibility,
  isWorkAuthorization,
  isWorkLocation,
  linkedInUrlProblem,
  normalizeGitHubUrl,
  normalizeHttpsUrl,
  normalizeLinkedInUrl,
  normalizeSkills,
  skillsProblem,
  validateGraduationYear,
  type StudentProfile,
  type StudentVisibility,
} from "@/lib/profiles";
import { charLength, SECTORS } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { ResumeControl } from "./resume-control";

const INITIAL: ProfileActionState = { status: "idle" };

const STATIC_AVAILABILITY_WHEN = [
  { value: "now", label: "Now" },
  { value: "next_summer", label: "Next Summer" },
  { value: "after_graduation", label: "After Graduation" },
  { value: "flexible", label: "Flexible" },
] as const;

const COFOUNDER_STATUS_CHOICES = COFOUNDER_STATUSES.map((item) => ({
  value: item.value,
  title: item.label,
}));

const VISIBILITY_CHOICES = STUDENT_VISIBILITIES.map((item) => ({
  value: item.value,
  title: item.label,
  description: item.description,
}));

type StudentSnapshot = {
  displayName: string;
  headline: string;
  affiliation: string;
  major: string;
  graduationYear: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  availabilityWhen: string;
  availabilityCommitment: string;
  workLocation: string;
  workAuthorization: string;
  skills: string[];
  opportunities: string[];
  industries: string[];
  expertise: string[];
  connections: string[];
  openToCofounding: boolean;
  cofounderStatus: string;
  cofounderBring: string[];
  cofounderLookingFor: string[];
  visibility: StudentVisibility;
};

function snapshot(v: StudentSnapshot): string {
  return JSON.stringify([
    cleanSingleLine(v.displayName),
    cleanSingleLine(v.headline),
    v.affiliation,
    cleanSingleLine(v.major),
    cleanSingleLine(v.graduationYear),
    normalizeLinkedInUrl(cleanSingleLine(v.linkedinUrl)),
    normalizeGitHubUrl(cleanSingleLine(v.githubUrl)),
    normalizeHttpsUrl(cleanSingleLine(v.portfolioUrl)),
    v.availabilityWhen,
    v.availabilityCommitment,
    v.workLocation,
    v.workAuthorization,
    normalizeSkills(v.skills),
    [...v.opportunities].sort(),
    [...v.industries].sort(),
    [...v.expertise].sort(),
    [...v.connections].sort(),
    v.openToCofounding,
    v.openToCofounding ? v.cofounderStatus : "",
    v.openToCofounding ? [...v.cofounderBring].sort() : [],
    v.openToCofounding ? [...v.cofounderLookingFor].sort() : [],
    v.visibility,
  ]);
}

type StudentValidatableField =
  | "display_name"
  | "headline"
  | "stanford_affiliation"
  | "major"
  | "graduation_year"
  | "linkedin_url"
  | "github_url"
  | "portfolio_url"
  | "availability_when"
  | "availability_commitment"
  | "work_location"
  | "work_authorization"
  | "cofounder_status"
  | "visibility";

export function StudentProfileForm({
  initialDisplayName,
  profile,
}: {
  initialDisplayName: string | null;
  profile: StudentProfile;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const hydrated = useHydrated();
  const [state, formAction, pending] = useActionState(saveStudentProfile, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state);
  useHashFocus();

  const whenOptions = hydrated ? availabilityWhenOptions(new Date()) : STATIC_AVAILABILITY_WHEN;

  const [baseline, setBaseline] = useState<StudentSnapshot>(() => ({
    displayName: initialDisplayName ?? "",
    headline: profile.headline ?? "",
    affiliation: profile.stanford_affiliation,
    major: profile.major ?? "",
    graduationYear: profile.graduation_year != null ? String(profile.graduation_year) : "",
    linkedinUrl: profile.linkedin_url ?? "",
    githubUrl: profile.github_url ?? "",
    portfolioUrl: profile.portfolio_url ?? "",
    availabilityWhen: profile.availability_when ?? "",
    availabilityCommitment: profile.availability_commitment ?? "",
    workLocation: profile.work_location ?? "",
    workAuthorization: profile.work_authorization ?? "",
    skills: profile.skills ?? [],
    opportunities: profile.opportunities ?? [],
    industries: profile.preferred_industries ?? [],
    expertise: profile.expertise ?? [],
    connections: (profile.connections ?? []).filter(isStudentConnection),
    openToCofounding: profile.open_to_cofounding ?? false,
    cofounderStatus: profile.cofounder_status ?? "",
    cofounderBring: profile.cofounder_bring ?? [],
    cofounderLookingFor: profile.cofounder_looking_for ?? [],
    visibility: isStudentVisibility(profile.visibility) ? profile.visibility : "private",
  }));

  const [displayName, setDisplayName] = useState(baseline.displayName);
  const [headline, setHeadline] = useState(baseline.headline);
  const [affiliation, setAffiliation] = useState(baseline.affiliation);
  const [major, setMajor] = useState(baseline.major);
  const [graduationYear, setGraduationYear] = useState(baseline.graduationYear);
  const [linkedinUrl, setLinkedinUrl] = useState(baseline.linkedinUrl);
  const [githubUrl, setGithubUrl] = useState(baseline.githubUrl);
  const [portfolioUrl, setPortfolioUrl] = useState(baseline.portfolioUrl);
  const [availabilityWhen, setAvailabilityWhen] = useState(baseline.availabilityWhen);
  const [availabilityCommitment, setAvailabilityCommitment] = useState(baseline.availabilityCommitment);
  const [workLocation, setWorkLocation] = useState(baseline.workLocation);
  const [workAuthorization, setWorkAuthorization] = useState(baseline.workAuthorization);
  const [skills, setSkills] = useState<string[]>(baseline.skills);
  const [opportunities, setOpportunities] = useState<string[]>(baseline.opportunities);
  const [industries, setIndustries] = useState<string[]>(baseline.industries);
  const [expertise, setExpertise] = useState<string[]>(baseline.expertise);
  const [connections, setConnections] = useState<string[]>(baseline.connections);
  const [openToCofounding, setOpenToCofounding] = useState(baseline.openToCofounding);
  const [cofounderStatus, setCofounderStatus] = useState(baseline.cofounderStatus);
  const [cofounderBring, setCofounderBring] = useState<string[]>(baseline.cofounderBring);
  const [cofounderLookingFor, setCofounderLookingFor] = useState<string[]>(baseline.cofounderLookingFor);
  const [visibility, setVisibility] = useState<StudentVisibility>(baseline.visibility);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const current: StudentSnapshot = {
    displayName,
    headline,
    affiliation,
    major,
    graduationYear,
    linkedinUrl,
    githubUrl,
    portfolioUrl,
    availabilityWhen,
    availabilityCommitment,
    workLocation,
    workAuthorization,
    skills,
    opportunities,
    industries,
    expertise,
    connections,
    openToCofounding,
    cofounderStatus,
    cofounderBring,
    cofounderLookingFor,
    visibility,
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

  function validateField(field: StudentValidatableField, raw?: string): string | null {
    if (field === "display_name") {
      const cleaned = cleanSingleLine(raw ?? displayName);
      if (charLength(cleaned) > DISPLAY_NAME_MAX) return `Keep your name to ${DISPLAY_NAME_MAX} characters or fewer.`;
      if (hasControlCharacters(cleaned)) return "Remove hidden control characters from your name.";
      return null;
    }
    if (field === "headline") {
      const cleaned = cleanSingleLine(raw ?? headline);
      if (cleaned && charLength(cleaned) > HEADLINE_MAX) return `Keep your headline to ${HEADLINE_MAX} characters or fewer.`;
      if (cleaned && hasControlCharacters(cleaned)) return "Remove hidden control characters from your headline.";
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
    if (field === "graduation_year") {
      return validateGraduationYear(raw ?? graduationYear).error;
    }
    if (field === "linkedin_url") {
      return linkedInUrlProblem(raw ?? linkedinUrl);
    }
    if (field === "github_url") {
      return githubUrlProblem(raw ?? githubUrl);
    }
    if (field === "portfolio_url") {
      return httpsUrlProblem(raw ?? portfolioUrl);
    }
    if (field === "availability_when") {
      const val = raw ?? availabilityWhen;
      return val && !isAvailabilityWhen(val) ? "Choose an availability timing from the list." : null;
    }
    if (field === "availability_commitment") {
      const val = raw ?? availabilityCommitment;
      return val && !isAvailabilityCommitment(val) ? "Choose a commitment level from the list." : null;
    }
    if (field === "work_location") {
      const val = raw ?? workLocation;
      return val && !isWorkLocation(val) ? "Choose a work location preference from the list." : null;
    }
    if (field === "work_authorization") {
      const val = raw ?? workAuthorization;
      return val && !isWorkAuthorization(val) ? "Choose a work authorization option from the list." : null;
    }
    if (field === "cofounder_status") {
      const val = raw ?? cofounderStatus;
      return openToCofounding && val && !isCofounderStatus(val) ? "Choose your cofounder status from the list." : null;
    }
    const vis = raw ?? visibility;
    return isStudentVisibility(vis) ? null : "Choose Private or Visible to Stanford-Verified Founders.";
  }

  function validateAll(): Record<string, string> {
    const next: Record<string, string> = {};
    for (const key of [
      "display_name",
      "headline",
      "stanford_affiliation",
      "major",
      "graduation_year",
      "linkedin_url",
      "github_url",
      "portfolio_url",
      "availability_when",
      "availability_commitment",
      "work_location",
      "work_authorization",
      "cofounder_status",
      "visibility",
    ] as const) {
      const err = validateField(key);
      if (err) next[key] = err;
    }
    const skillsErr = skillsProblem(normalizeSkills(skills));
    if (skillsErr) next.skills = skillsErr;
    return next;
  }

  const lastStateRef = useRef(state);
  useEffect(() => {
    if (lastStateRef.current === state) return;
    lastStateRef.current = state;

    if (state.status === "ok") {
      const snap = currentRef.current;
      const savedVisibility = isStudentVisibility(state.values?.visibility)
        ? state.values.visibility
        : snap.visibility;
      const savedOpenToCofounding = state.values?.open_to_cofounding ?? snap.openToCofounding;
      const saved: StudentSnapshot = {
        displayName: state.values?.display_name ?? cleanSingleLine(snap.displayName),
        headline: state.values?.headline ?? cleanSingleLine(snap.headline),
        affiliation: state.values?.stanford_affiliation ?? snap.affiliation,
        major: state.values?.major ?? cleanSingleLine(snap.major),
        graduationYear: state.values?.graduation_year ?? cleanSingleLine(snap.graduationYear),
        linkedinUrl: state.values?.linkedin_url ?? normalizeLinkedInUrl(cleanSingleLine(snap.linkedinUrl)),
        githubUrl: state.values?.github_url ?? normalizeGitHubUrl(cleanSingleLine(snap.githubUrl)),
        portfolioUrl: state.values?.portfolio_url ?? normalizeHttpsUrl(cleanSingleLine(snap.portfolioUrl)),
        availabilityWhen: state.values?.availability_when ?? snap.availabilityWhen,
        availabilityCommitment: state.values?.availability_commitment ?? snap.availabilityCommitment,
        workLocation: state.values?.work_location ?? snap.workLocation,
        workAuthorization: state.values?.work_authorization ?? snap.workAuthorization,
        skills: state.values?.skills ?? normalizeSkills(snap.skills),
        opportunities: state.values?.opportunities ?? snap.opportunities,
        industries: state.values?.preferred_industries ?? snap.industries,
        expertise: state.values?.expertise ?? snap.expertise,
        connections: state.values?.connections ?? snap.connections,
        openToCofounding: savedOpenToCofounding,
        cofounderStatus: state.values?.cofounder_status ?? (savedOpenToCofounding ? snap.cofounderStatus : ""),
        cofounderBring: state.values?.cofounder_bring ?? (savedOpenToCofounding ? snap.cofounderBring : []),
        cofounderLookingFor:
          state.values?.cofounder_looking_for ?? (savedOpenToCofounding ? snap.cofounderLookingFor : []),
        visibility: savedVisibility,
      };
      setBaseline(saved);
      setDisplayName(saved.displayName);
      setHeadline(saved.headline);
      setAffiliation(saved.affiliation);
      setMajor(saved.major);
      setGraduationYear(saved.graduationYear);
      setLinkedinUrl(saved.linkedinUrl);
      setGithubUrl(saved.githubUrl);
      setPortfolioUrl(saved.portfolioUrl);
      setAvailabilityWhen(saved.availabilityWhen);
      setAvailabilityCommitment(saved.availabilityCommitment);
      setWorkLocation(saved.workLocation);
      setWorkAuthorization(saved.workAuthorization);
      setSkills(saved.skills);
      setOpportunities(saved.opportunities);
      setIndustries(saved.industries);
      setExpertise(saved.expertise);
      setConnections(saved.connections);
      setOpenToCofounding(saved.openToCofounding);
      setCofounderStatus(saved.cofounderStatus);
      setCofounderBring(saved.cofounderBring);
      setCofounderLookingFor(saved.cofounderLookingFor);
      setVisibility(saved.visibility);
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
    const normalizedGitHub = normalizeGitHubUrl(cleanSingleLine(githubUrl));
    if (normalizedGitHub !== githubUrl && isGitHubUrl(normalizedGitHub)) {
      setGithubUrl(normalizedGitHub);
    }
    const normalizedPortfolio = normalizeHttpsUrl(cleanSingleLine(portfolioUrl));
    if (normalizedPortfolio !== portfolioUrl && isHttpsUrl(normalizedPortfolio)) {
      setPortfolioUrl(normalizedPortfolio);
    }
    const normalizedSkills = normalizeSkills(skills);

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
    fd.set("headline", cleanSingleLine(headline));
    fd.set("stanford_affiliation", affiliation);
    fd.set("major", cleanSingleLine(major));
    fd.set("graduation_year", cleanSingleLine(graduationYear));
    fd.set("linkedin_url", normalizedLinkedIn);
    fd.set("github_url", normalizedGitHub);
    fd.set("portfolio_url", normalizedPortfolio);
    fd.set("availability_when", availabilityWhen);
    fd.set("availability_commitment", availabilityCommitment);
    fd.set("work_location", workLocation);
    fd.set("work_authorization", workAuthorization);
    fd.set("skills_present", "1");
    normalizedSkills.forEach((v) => fd.append("skills", v));
    fd.set("opportunities_present", "1");
    opportunities.forEach((v) => fd.append("opportunities", v));
    fd.set("preferred_industries_present", "1");
    industries.forEach((v) => fd.append("preferred_industries", v));
    fd.set("expertise_present", "1");
    expertise.forEach((v) => fd.append("expertise", v));
    fd.set("connections_present", "1");
    connections.filter(isStudentConnection).forEach((v) => fd.append("connections", v));
    fd.set("cofounder_present", "1");
    fd.set("open_to_cofounding", openToCofounding ? "true" : "false");
    fd.set("cofounder_status", openToCofounding ? cofounderStatus : "");
    if (openToCofounding) {
      cofounderBring.forEach((v) => fd.append("cofounder_bring", v));
      cofounderLookingFor.forEach((v) => fd.append("cofounder_looking_for", v));
    }
    fd.set("visibility", visibility);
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
        <input type="hidden" name="skills_present" value="1" />
        <input type="hidden" name="opportunities_present" value="1" />
        <input type="hidden" name="preferred_industries_present" value="1" />
        <input type="hidden" name="expertise_present" value="1" />
        <input type="hidden" name="connections_present" value="1" />
        <input type="hidden" name="cofounder_present" value="1" />
        <input type="hidden" name="open_to_cofounding" value={openToCofounding ? "true" : "false"} />

        <section aria-labelledby="student-basics-heading" className="space-y-5">
          <div>
            <h2 id="student-basics-heading" className={H2}>
              Personal details
            </h2>
            <p className="mt-2 text-sm text-ink-2">
              {visibility === "verified_founders"
                ? "Visible to Stanford-verified founders. Your resume and work authorization always stay private."
                : "Private by default. Only you can see this profile unless you turn on founder visibility below."}
            </p>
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

          <div id="headline" className="scroll-mt-8">
            <Field
              id="student-headline"
              label="Headline"
              tag="Optional"
              count={charLength(headline)}
              max={HEADLINE_MAX}
              error={fieldErrors.headline}
            >
              {(control) => (
                <Input
                  {...control}
                  name="headline"
                  value={headline}
                  onChange={(e) => {
                    setHeadline(e.target.value);
                    clearFeedback("headline");
                  }}
                  onBlur={() => {
                    const err = validateField("headline");
                    if (err) setFieldErrors((prev) => ({ ...prev, headline: err }));
                  }}
                  placeholder="e.g. CS Master's student building ML systems"
                />
              )}
            </Field>
          </div>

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

          <div id="major" className="grid scroll-mt-8 gap-5 sm:grid-cols-2">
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

            <Field
              id="student-graduation-year"
              label="Graduation year"
              tag="Optional"
              hint="Actual or expected year."
              error={fieldErrors.graduation_year}
            >
              {(control) => (
                <Input
                  {...control}
                  name="graduation_year"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={4}
                  value={graduationYear}
                  onChange={(e) => {
                    setGraduationYear(e.target.value);
                    clearFeedback("graduation_year");
                  }}
                  onBlur={() => {
                    const err = validateField("graduation_year");
                    if (err) setFieldErrors((prev) => ({ ...prev, graduation_year: err }));
                  }}
                  placeholder="e.g. 2027"
                />
              )}
            </Field>
          </div>
        </section>

        <section
          id="linkedin"
          aria-labelledby="student-links-heading"
          className="scroll-mt-8 space-y-5 border-t border-rule pt-8"
        >
          <h2 id="student-links-heading" className={H2}>
            Links
          </h2>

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

          <Field
            id="student-github"
            label="GitHub profile"
            tag="Optional"
            hint={GITHUB_HINT}
            error={fieldErrors.github_url}
          >
            {(control) => (
              <Input
                {...control}
                name="github_url"
                type="url"
                inputMode="url"
                spellCheck={false}
                value={githubUrl}
                onChange={(e) => {
                  setGithubUrl(e.target.value);
                  clearFeedback("github_url");
                }}
                onBlur={() => {
                  const normalized = normalizeGitHubUrl(githubUrl);
                  if (normalized !== githubUrl && (normalized === "" || isGitHubUrl(normalized))) {
                    setGithubUrl(normalized);
                  }
                  const err = validateField("github_url", normalized);
                  if (err) setFieldErrors((prev) => ({ ...prev, github_url: err }));
                }}
                placeholder="github.com/your-handle"
              />
            )}
          </Field>

          <Field
            id="student-portfolio"
            label="Portfolio or personal site"
            tag="Optional"
            hint={URL_HINT}
            error={fieldErrors.portfolio_url}
          >
            {(control) => (
              <Input
                {...control}
                name="portfolio_url"
                type="url"
                inputMode="url"
                spellCheck={false}
                value={portfolioUrl}
                onChange={(e) => {
                  setPortfolioUrl(e.target.value);
                  clearFeedback("portfolio_url");
                }}
                onBlur={() => {
                  const normalized = normalizeHttpsUrl(portfolioUrl);
                  if (normalized !== portfolioUrl && (normalized === "" || isHttpsUrl(normalized))) {
                    setPortfolioUrl(normalized);
                  }
                  const err = validateField("portfolio_url", normalized);
                  if (err) setFieldErrors((prev) => ({ ...prev, portfolio_url: err }));
                }}
                placeholder="example.com"
              />
            )}
          </Field>
        </section>

        <section
          id="availability"
          aria-labelledby="student-availability-heading"
          className="scroll-mt-8 space-y-5 border-t border-rule pt-8"
        >
          <h2 id="student-availability-heading" className={H2}>
            Availability &amp; work preferences
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <Select
              id="student-availability-when"
              name="availability_when"
              label="When available"
              tag="Optional"
              options={whenOptions}
              placeholder="Select availability"
              placeholderDisabled={false}
              value={availabilityWhen}
              onChange={(e) => {
                setAvailabilityWhen(e.target.value);
                clearFeedback("availability_when");
              }}
              error={fieldErrors.availability_when}
            />

            <Select
              id="student-availability-commitment"
              name="availability_commitment"
              label="Commitment"
              tag="Optional"
              options={AVAILABILITY_COMMITMENTS}
              placeholder="Select commitment"
              placeholderDisabled={false}
              value={availabilityCommitment}
              onChange={(e) => {
                setAvailabilityCommitment(e.target.value);
                clearFeedback("availability_commitment");
              }}
              error={fieldErrors.availability_commitment}
            />

            <Select
              id="student-work-location"
              name="work_location"
              label="Work location"
              tag="Optional"
              options={WORK_LOCATIONS}
              placeholder="Select work location"
              placeholderDisabled={false}
              value={workLocation}
              onChange={(e) => {
                setWorkLocation(e.target.value);
                clearFeedback("work_location");
              }}
              error={fieldErrors.work_location}
            />

            <Select
              id="student-work-authorization"
              name="work_authorization"
              label="Work authorization"
              tag={<PaperTag tone="muted">Private</PaperTag>}
              hint="Optional and private. Shared only when you choose to include it in a role application."
              options={WORK_AUTHORIZATIONS}
              placeholder="Select work authorization"
              placeholderDisabled={false}
              value={workAuthorization}
              onChange={(e) => {
                setWorkAuthorization(e.target.value);
                clearFeedback("work_authorization");
              }}
              error={fieldErrors.work_authorization}
            />
          </div>
        </section>

        <section aria-labelledby="student-interests-heading" className="space-y-6 border-t border-rule pt-8">
          <h2 id="student-interests-heading" className={H2}>
            Skills, interests &amp; goals
          </h2>

          <div id="skills" className="scroll-mt-8">
            <TagInput
              id="student-skills"
              name="skills"
              label="Skills"
              tag="Optional"
              placeholder="e.g. Python, PyTorch, Figma, Go-to-Market"
              hint="Up to 10 short skills. Press Enter or comma to add."
              value={skills}
              onChange={(next) => {
                setSkills(next);
                clearFeedback("skills");
              }}
              maxTags={SKILLS_MAX}
              maxTagLength={SKILL_MAX_LEN}
              error={fieldErrors.skills}
            />
          </div>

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

        <section
          id="cofounder"
          aria-labelledby="student-cofounder-heading"
          className="scroll-mt-8 space-y-5 border-t border-rule pt-8"
        >
          <div>
            <h2 id="student-cofounder-heading" className={H2}>
              Cofounder interest
            </h2>
            <p className="mt-2 text-sm text-ink-2">
              Turn this on, with visibility set to Visible to Stanford-verified founders and a Stanford-verified
              account, to be suggested to other Stanford-verified people looking for a cofounder. Your email is shared
              only when you both say yes.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-paper border border-rule bg-paper-board px-4 py-3.5">
            <div className="min-w-0">
              <label htmlFor="student-open-to-cofounding" className="text-[15px] font-semibold leading-[22px] text-ink">
                Open to cofounding
              </label>
              <p className={cn(META, "mt-0.5")}>Add your cofounder status and skills, and see your suggestions in Matches.</p>
            </div>
            <Switch
              id="student-open-to-cofounding"
              checked={openToCofounding}
              onCheckedChange={(checked) => {
                setOpenToCofounding(checked);
                clearFeedback("cofounder_status");
                clearFeedback("cofounder_bring");
                clearFeedback("cofounder_looking_for");
              }}
              label="Open to cofounding"
              onText="Yes"
              offText="No"
            />
          </div>

          {openToCofounding && (
            <div className="space-y-5">
              <ChoiceList
                name="cofounder_status"
                legend="Cofounder status"
                columns={3}
                options={COFOUNDER_STATUS_CHOICES}
                value={cofounderStatus || null}
                onChange={(next) => {
                  setCofounderStatus(next);
                  clearFeedback("cofounder_status");
                }}
                error={fieldErrors.cofounder_status}
              />

              <ChipGroup
                name="cofounder_bring"
                legend="What I bring"
                options={COFOUNDER_SKILLS}
                value={cofounderBring}
                onChange={(next) => {
                  setCofounderBring(next);
                  clearFeedback("cofounder_bring");
                }}
                error={fieldErrors.cofounder_bring}
              />

              <ChipGroup
                name="cofounder_looking_for"
                legend="What I'm looking for"
                options={COFOUNDER_SKILLS}
                value={cofounderLookingFor}
                onChange={(next) => {
                  setCofounderLookingFor(next);
                  clearFeedback("cofounder_looking_for");
                }}
                error={fieldErrors.cofounder_looking_for}
              />
            </div>
          )}
        </section>

        <section
          id="visibility"
          aria-labelledby="student-visibility-heading"
          className="scroll-mt-8 space-y-4 border-t border-rule pt-8"
        >
          <h2 id="student-visibility-heading" className={H2}>
            Profile visibility
          </h2>

          <ChoiceList
            name="visibility"
            legend="Who can see your student profile"
            hideLegend
            columns={2}
            options={VISIBILITY_CHOICES}
            value={visibility}
            onChange={(next) => {
              setVisibility(next);
              clearFeedback("visibility");
            }}
            error={fieldErrors.visibility}
          />

          <p className={META}>
            Your resume and work authorization are never visible to anyone unless you attach them to an application.
          </p>
        </section>

        <SaveRow
          label="Save profile"
          pending={pending}
          dirty={dirty}
          error={formError}
          onRetry={submitForm}
          savedMessage={savedMessage}
          className={cn(
            "border-t border-rule pt-6",
            dirty &&
              "sticky bottom-0 z-10 -mx-5 bg-paper px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-6",
          )}
        />
      </form>

      <ResumeControl initialName={profile.resume_name} initialUploadedAt={profile.resume_uploaded_at} />
    </div>
  );
}
