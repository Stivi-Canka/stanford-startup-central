"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { saveFounderProfile, type ProfileActionState } from "@/app/actions/profiles";
import { ChipGroup } from "@/components/paper/chips";
import { Field, Input } from "@/components/paper/field";
import { useFocusFirstError } from "@/components/paper/form";
import { SaveRow } from "@/components/paper/save-row";
import { Select } from "@/components/paper/select";
import { useToast } from "@/components/paper/toast";
import { Switch } from "@/components/paper/toggle";
import { H2, LINK, META } from "@/components/paper/tokens";
import { useHashFocus } from "@/components/paper/use-hash-focus";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import {
  COFOUNDER_SKILLS,
  DISPLAY_NAME_MAX,
  FOUNDER_AFFILIATIONS,
  FOUNDER_ROLES,
  LINKEDIN_HINT,
  URL_HINT,
  cleanSingleLine,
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
import { charLength } from "@/lib/startups";
import { cn } from "@/lib/utils";

const INITIAL: ProfileActionState = { status: "idle" };

type FounderSnapshot = {
  displayName: string;
  affiliation: string;
  currentRole: string;
  linkedinUrl: string;
  websiteUrl: string;
  lookingForCofounder: boolean;
  cofounderNeeds: string[];
};

function snapshot(v: FounderSnapshot): string {
  return JSON.stringify([
    cleanSingleLine(v.displayName),
    v.affiliation,
    v.currentRole,
    normalizeLinkedInUrl(cleanSingleLine(v.linkedinUrl)),
    normalizeHttpsUrl(cleanSingleLine(v.websiteUrl)),
    v.lookingForCofounder,
    v.lookingForCofounder ? [...v.cofounderNeeds].sort() : [],
  ]);
}

export function FounderProfileForm({
  initialDisplayName,
  profile,
}: {
  initialDisplayName: string | null;
  profile: FounderProfile;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [state, formAction, pending] = useActionState(saveFounderProfile, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state);
  useHashFocus();

  const [baseline, setBaseline] = useState<FounderSnapshot>(() => ({
    displayName: initialDisplayName ?? "",
    affiliation: profile.stanford_affiliation,
    currentRole: profile.founder_role,
    linkedinUrl: profile.linkedin_url ?? "",
    websiteUrl: profile.website_url ?? "",
    lookingForCofounder: profile.looking_for_cofounder ?? false,
    cofounderNeeds: profile.cofounder_needs ?? [],
  }));

  const [displayName, setDisplayName] = useState(baseline.displayName);
  const [affiliation, setAffiliation] = useState(baseline.affiliation);
  const [currentRole, setCurrentRole] = useState(baseline.currentRole);
  const [linkedinUrl, setLinkedinUrl] = useState(baseline.linkedinUrl);
  const [websiteUrl, setWebsiteUrl] = useState(baseline.websiteUrl);
  const [lookingForCofounder, setLookingForCofounder] = useState(baseline.lookingForCofounder);
  const [cofounderNeeds, setCofounderNeeds] = useState<string[]>(baseline.cofounderNeeds);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const current: FounderSnapshot = {
    displayName,
    affiliation,
    currentRole,
    linkedinUrl,
    websiteUrl,
    lookingForCofounder,
    cofounderNeeds,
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
    field: "display_name" | "stanford_affiliation" | "founder_role" | "linkedin_url" | "website_url",
    raw?: string,
  ): string | null {
    if (field === "display_name") {
      const cleaned = cleanSingleLine(raw ?? displayName);
      if (charLength(cleaned) > DISPLAY_NAME_MAX) return `Keep your name to ${DISPLAY_NAME_MAX} characters or fewer.`;
      if (hasControlCharacters(cleaned)) return "Remove hidden control characters from your name.";
      return null;
    }
    if (field === "stanford_affiliation") {
      return isFounderAffiliation(raw ?? affiliation) ? null : "Choose your Stanford affiliation.";
    }
    if (field === "founder_role") {
      return isFounderRole(raw ?? currentRole) ? null : "Choose your current role.";
    }
    if (field === "linkedin_url") {
      return linkedInUrlProblem(raw ?? linkedinUrl);
    }
    return httpsUrlProblem(raw ?? websiteUrl);
  }

  function validateAll(): Record<string, string> {
    const next: Record<string, string> = {};
    for (const key of ["display_name", "stanford_affiliation", "founder_role", "linkedin_url", "website_url"] as const) {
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
      const savedLooking = state.values?.looking_for_cofounder ?? snap.lookingForCofounder;
      const saved: FounderSnapshot = {
        displayName: state.values?.display_name ?? cleanSingleLine(snap.displayName),
        affiliation: state.values?.stanford_affiliation ?? snap.affiliation,
        currentRole: state.values?.founder_role ?? snap.currentRole,
        linkedinUrl: state.values?.linkedin_url ?? normalizeLinkedInUrl(cleanSingleLine(snap.linkedinUrl)),
        websiteUrl: state.values?.website_url ?? normalizeHttpsUrl(cleanSingleLine(snap.websiteUrl)),
        lookingForCofounder: savedLooking,
        cofounderNeeds: state.values?.cofounder_needs ?? (savedLooking ? snap.cofounderNeeds : []),
      };
      setBaseline(saved);
      setDisplayName(saved.displayName);
      setAffiliation(saved.affiliation);
      setCurrentRole(saved.currentRole);
      setLinkedinUrl(saved.linkedinUrl);
      setWebsiteUrl(saved.websiteUrl);
      setLookingForCofounder(saved.lookingForCofounder);
      setCofounderNeeds(saved.cofounderNeeds);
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
    const normalizedWebsite = normalizeHttpsUrl(cleanSingleLine(websiteUrl));
    if (normalizedWebsite !== websiteUrl && isHttpsUrl(normalizedWebsite)) {
      setWebsiteUrl(normalizedWebsite);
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
    fd.set("founder_role", currentRole);
    fd.set("linkedin_url", normalizedLinkedIn);
    fd.set("website_url", normalizedWebsite);
    fd.set("cofounder_present", "1");
    fd.set("looking_for_cofounder", lookingForCofounder ? "true" : "false");
    if (lookingForCofounder) {
      cofounderNeeds.forEach((v) => fd.append("cofounder_needs", v));
    }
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
      className="w-full space-y-8"
    >
      <input type="hidden" name="cofounder_present" value="1" />
      <input type="hidden" name="looking_for_cofounder" value={lookingForCofounder ? "true" : "false"} />

      <section aria-labelledby="founder-basics-heading" className="space-y-5">
        <div>
          <h2 id="founder-basics-heading" className={H2}>
            Personal details
          </h2>
          <p className="mt-2 text-sm text-ink-2">
            Only you can see this profile. Edit public founder details on your dashboard.
          </p>
        </div>

        <Field
          id="founder-display-name"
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
          <div id="founder-affiliation" className="scroll-mt-8">
            <Select
              id="founder-affiliation-select"
              name="stanford_affiliation"
              label="Stanford affiliation"
              tag="Required"
              options={FOUNDER_AFFILIATIONS}
              placeholder="Choose affiliation"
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

          <div id="founder-role" className="scroll-mt-8">
            <Select
              id="founder-role-select"
              name="founder_role"
              label="Current role"
              tag="Required"
              options={FOUNDER_ROLES}
              placeholder="Choose role"
              value={currentRole}
              onChange={(e) => {
                setCurrentRole(e.target.value);
                clearFeedback("founder_role");
              }}
              onBlur={() => {
                const err = validateField("founder_role");
                if (err) setFieldErrors((prev) => ({ ...prev, founder_role: err }));
              }}
              error={fieldErrors.founder_role}
              required
            />
          </div>
        </div>

        <div id="founder-linkedin" className="scroll-mt-8">
          <Field
            id="founder-linkedin-input"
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

        <div id="founder-website" className="scroll-mt-8">
          <Field
            id="founder-website-input"
            label="Personal website"
            tag="Optional"
            hint={URL_HINT}
            error={fieldErrors.website_url}
          >
            {(control) => (
              <Input
                {...control}
                name="website_url"
                type="url"
                inputMode="url"
                spellCheck={false}
                value={websiteUrl}
                onChange={(e) => {
                  setWebsiteUrl(e.target.value);
                  clearFeedback("website_url");
                }}
                onBlur={() => {
                  const normalized = normalizeHttpsUrl(websiteUrl);
                  if (normalized !== websiteUrl && (normalized === "" || isHttpsUrl(normalized))) {
                    setWebsiteUrl(normalized);
                  }
                  const err = validateField("website_url", normalized);
                  if (err) setFieldErrors((prev) => ({ ...prev, website_url: err }));
                }}
                placeholder="example.com"
              />
            )}
          </Field>
        </div>
      </section>

      <section
        id="founder-cofounder"
        aria-labelledby="founder-cofounder-heading"
        className="scroll-mt-8 space-y-5 border-t border-rule pt-8"
      >
        <div>
          <h2 id="founder-cofounder-heading" className={H2}>
            Cofounder search
          </h2>
          <p className="mt-2 text-sm text-ink-2">
            Turn this on, with a Stanford-verified account, and we&apos;ll suggest you to Stanford-verified students open
            to cofounding. They see your name, affiliation, what you need and your startup&apos;s sectors. Your email is
            shared only when you both say yes.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-paper border border-rule bg-paper-board px-4 py-3.5">
          <div className="min-w-0">
            <label htmlFor="founder-looking-for-cofounder" className="text-[15px] font-semibold leading-[22px] text-ink">
              Looking for a cofounder
            </label>
            <p className={cn(META, "mt-0.5")}>
              <Link href="/dashboard/startup/roles#cofounders" className={LINK}>
                See your suggestions on the Roles tab
              </Link>
            </p>
          </div>
          <Switch
            id="founder-looking-for-cofounder"
            checked={lookingForCofounder}
            onCheckedChange={(checked) => {
              setLookingForCofounder(checked);
              clearFeedback("cofounder_needs");
            }}
            label="Looking for a cofounder"
            onText="Yes"
            offText="No"
          />
        </div>

        {lookingForCofounder && (
          <ChipGroup
            name="cofounder_needs"
            legend="What you need"
            options={COFOUNDER_SKILLS}
            value={cofounderNeeds}
            onChange={(next) => {
              setCofounderNeeds(next);
              clearFeedback("cofounder_needs");
            }}
            error={fieldErrors.cofounder_needs}
          />
        )}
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
  );
}
