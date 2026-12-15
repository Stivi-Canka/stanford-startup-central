// The startup profile form's data: its fields as typed, how they're read from
// FormData, and the validation the Server Actions run before writing. The
// checks mirror the check constraints on public.startups
// (supabase/migrations/), so founders get a clear message instead of a
// database error. Pure functions: imported by the Server Actions
// (app/dashboard/startup/actions.ts) and, for types, validators and labels,
// by the forms.

import { cleanMultiLine, hasControlCharacters } from "@/lib/profiles";
import {
  DESCRIPTION_MAX_CHARS,
  DESCRIPTION_MAX_WORDS,
  FOUNDED_YEAR_MIN,
  FOUNDER_NAME_MAX,
  FOUNDER_PROGRAM_MAX,
  LOCATION_MAX,
  MAX_FOUNDERS,
  MAX_SECTORS,
  NAME_MAX,
  ONE_LINER_MAX,
  TEAM_SIZE_MAX,
  charLength,
  countWords,
  httpsUrlProblem,
  isFounderAffiliation,
  isFounderRole,
  isLinkedInUrl,
  isLookingFor,
  isSector,
  isStage,
  linkedInUrlProblem,
  normalizeHttpsUrl,
  normalizeLinkedInUrl,
  parseFounders,
  type FolderStartup,
  type Founder,
  type Startup,
} from "@/lib/startups";
import type { TablesInsert } from "@/lib/supabase/database.types";

/** Fields that can carry an error message. Founder rows have their own (rowErrors). */
export type StartupField =
  | "name"
  | "one_liner"
  | "description"
  | "website"
  | "demo_url"
  | "stage"
  | "sectors"
  | "looking_for"
  | "location"
  | "founded_year"
  | "team_size"
  | "founders"
  | "raising";

/** A founder row as typed (structured M2 role/affiliation/linkedin plus legacy program). */
export type FounderRow = {
  name: string;
  role: string;
  affiliation: string;
  linkedin: string;
  program: string;
};

/** The form's fields as text, as typed (or loaded, when editing). */
export type StartupValues = {
  name: string;
  one_liner: string;
  description: string;
  website: string;
  demo_url: string;
  /** A key from STAGES, or "" for not given. */
  stage: string;
  /** Keys from SECTORS. */
  sectors: string[];
  /** Keys from LOOKING_FOR_OPTIONS (disabled "Soon" options excluded). */
  looking_for: string[];
  location: string;
  founded_year: string;
  team_size: string;
  founders: FounderRow[];
  /** "yes", "no", or "" for not saying. */
  raising: string;
};

export type StartupErrors = Partial<Record<StartupField, string>>;
/** Errors for founder rows, by the row's position in the form. */
export type FounderRowErrors = Record<number, Partial<FounderRow>>;

export type StartupFormState = {
  /** "saved" only comes back from editing; creating redirects to /dashboard?created=1. */
  status: "idle" | "error" | "saved";
  message?: string;
  errors?: StartupErrors;
  rowErrors?: FounderRowErrors;
  /** Echoed back (with normalized URLs on save) so the form stays in sync. */
  values?: StartupValues;
};

/** The result of the smaller founder actions (logo, visibility, delete). */
export type ActionState = { status: "idle" | "error" | "success"; message?: string };

export const EMPTY_STARTUP_VALUES: StartupValues = {
  name: "",
  one_liner: "",
  description: "",
  website: "",
  demo_url: "",
  stage: "",
  sectors: [],
  looking_for: [],
  location: "",
  founded_year: "",
  team_size: "",
  founders: [],
  raising: "",
};

/** The website's longest length (startups_website_length). */
export const WEBSITE_MAX = 2048;

/** The latest founding year accepted: the current year. */
export const maxFoundedYear = (now: Date) => now.getUTCFullYear();

/** A stored startup as form values, for the edit form. */
export function valuesFromStartup(
  startup: Pick<
    Startup,
    | "name"
    | "one_liner"
    | "description"
    | "website"
    | "demo_url"
    | "stage"
    | "sectors"
    | "looking_for"
    | "location"
    | "founded_year"
    | "team_size"
    | "founders"
    | "raising"
  >,
): StartupValues {
  return {
    name: startup.name,
    one_liner: startup.one_liner,
    description: startup.description ?? "",
    website: startup.website ?? "",
    demo_url: startup.demo_url ?? "",
    stage: startup.stage ?? "",
    sectors: startup.sectors ?? [],
    looking_for: (startup.looking_for ?? []).filter(isLookingFor),
    location: startup.location ?? "",
    founded_year: startup.founded_year == null ? "" : String(startup.founded_year),
    team_size: startup.team_size == null ? "" : String(startup.team_size),
    founders: parseFounders(startup.founders).map((f) => ({
      name: f.name,
      role: f.role ?? "",
      affiliation: f.affiliation ?? "",
      linkedin: f.linkedin ?? "",
      program: f.program ?? "",
    })),
    raising: startup.raising === true ? "yes" : startup.raising === false ? "no" : "",
  };
}

/**
 * One line of text: runs of whitespace become one space, other control
 * characters are dropped (the database refuses them in names, one-liners and
 * locations), and the ends are trimmed.
 */
export const oneLine = (value: string) =>
  value.replace(/\s+/g, " ").replace(/[\u0000-\u001f\u007f-\u009f]/g, "").trim();

const text = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? oneLine(value) : "";
};
const multiLine = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? cleanMultiLine(value) : "";
};
const texts = (formData: FormData, name: string) =>
  formData.getAll(name).map((v) => (typeof v === "string" ? oneLine(v) : ""));

/** The submitted form as values. Never trusts the browser: everything is re-checked by validateStartup(). */
export function readStartupValues(formData: FormData): StartupValues {
  const names = texts(formData, "founder_name");
  const roles = texts(formData, "founder_role");
  const affiliations = texts(formData, "founder_affiliation");
  const linkedins = texts(formData, "founder_linkedin");
  const programs = texts(formData, "founder_program");
  const rows = Math.min(
    Math.max(names.length, roles.length, affiliations.length, linkedins.length, programs.length),
    MAX_FOUNDERS + 8,
  );
  return {
    name: text(formData, "name"),
    one_liner: text(formData, "one_liner"),
    description: multiLine(formData, "description"),
    website: normalizeHttpsUrl(text(formData, "website")),
    demo_url: normalizeHttpsUrl(text(formData, "demo_url")),
    stage: text(formData, "stage"),
    sectors: [...new Set(texts(formData, "sectors").filter(Boolean))].slice(0, MAX_SECTORS + 8),
    looking_for: [...new Set(texts(formData, "looking_for").filter(Boolean))],
    location: text(formData, "location"),
    founded_year: text(formData, "founded_year"),
    team_size: text(formData, "team_size"),
    founders: Array.from({ length: rows }, (_, i) => ({
      name: names[i] ?? "",
      role: roles[i] ?? "",
      affiliation: affiliations[i] ?? "",
      linkedin: normalizeLinkedInUrl(linkedins[i] ?? ""),
      program: programs[i] ?? "",
    })),
    raising: text(formData, "raising"),
  };
}

/** The name and one-liner checks, shared with the create flow's first step. */
export function basicsErrors(name: string, oneLinerValue: string): StartupErrors {
  const errors: StartupErrors = {};
  const n = oneLine(name);
  const o = oneLine(oneLinerValue);
  if (!n) errors.name = "Enter your startup's name.";
  else if (charLength(n) > NAME_MAX) errors.name = `Keep the name to ${NAME_MAX} characters or fewer.`;
  if (!o) errors.one_liner = "Enter a one-liner: what your startup does, in a sentence.";
  else if (charLength(o) > ONE_LINER_MAX) errors.one_liner = `Keep the one-liner to ${ONE_LINER_MAX} characters or fewer.`;
  return errors;
}

const WHOLE_NUMBER = /^\d{1,9}$/;
const INTEGER = /^-?\d+$/;

/** Validate an optional founding year between FOUNDED_YEAR_MIN (1900) and maxYear (current year). */
export function validateFoundedYear(raw: string, maxYear: number): { value: number | null; error: string | null } {
  const trimmed = oneLine(raw);
  if (!trimmed) return { value: null, error: null };
  const year = WHOLE_NUMBER.test(trimmed) ? Number(trimmed) : Number.NaN;
  if (!(year >= FOUNDED_YEAR_MIN && year <= maxYear)) {
    return { value: null, error: `Enter a year between ${FOUNDED_YEAR_MIN} and ${maxYear}.` };
  }
  return { value: year, error: null };
}

/** Validate an optional team size (whole number from 1 to TEAM_SIZE_MAX). */
export function validateTeamSize(raw: string): { value: number | null; error: string | null } {
  const trimmed = oneLine(raw);
  if (!trimmed) return { value: null, error: null };
  if (!INTEGER.test(trimmed)) {
    return { value: null, error: "Team size must be a whole number of at least 1." };
  }
  const size = Number(trimmed);
  if (size < 1) {
    return { value: null, error: "Team size must be at least 1." };
  }
  if (!Number.isSafeInteger(size) || size > TEAM_SIZE_MAX) {
    return { value: null, error: `Enter a whole number from 1 to ${TEAM_SIZE_MAX.toLocaleString("en-US")}.` };
  }
  return { value: size, error: null };
}

/** The columns the profile form writes. Never id, slug, created_by, logo_path, listed or timestamps. */
export type StartupWrite = Pick<
  TablesInsert<"startups">,
  | "name"
  | "one_liner"
  | "description"
  | "website"
  | "demo_url"
  | "stage"
  | "sectors"
  | "looking_for"
  | "location"
  | "founded_year"
  | "team_size"
  | "founders"
  | "raising"
>;

export function validateStartup(
  values: StartupValues,
  maxYear: number,
):
  | { ok: true; fields: StartupWrite; values: StartupValues }
  | { ok: false; errors: StartupErrors; rowErrors: FounderRowErrors } {
  const cleanName = oneLine(values.name);
  const cleanOneLiner = oneLine(values.one_liner);
  const cleanDescription = cleanMultiLine(values.description);
  const website = normalizeHttpsUrl(oneLine(values.website));
  const demoUrl = normalizeHttpsUrl(oneLine(values.demo_url));
  const cleanLocation = oneLine(values.location);
  const cleanFoundedYear = oneLine(values.founded_year);
  const cleanTeamSize = oneLine(values.team_size);

  const errors: StartupErrors = basicsErrors(cleanName, cleanOneLiner);
  const rowErrors: FounderRowErrors = {};

  if (cleanDescription) {
    if (countWords(cleanDescription) > DESCRIPTION_MAX_WORDS) {
      errors.description = `Keep the description to ${DESCRIPTION_MAX_WORDS} words or fewer.`;
    } else if (charLength(cleanDescription) > DESCRIPTION_MAX_CHARS) {
      errors.description = `Keep the description to ${DESCRIPTION_MAX_CHARS.toLocaleString("en-US")} characters or fewer.`;
    } else if (hasControlCharacters(cleanDescription, true)) {
      errors.description = "Remove hidden control characters from the description.";
    }
  }

  const websiteError = httpsUrlProblem(website, "website address");
  if (websiteError) errors.website = websiteError;

  const demoError = httpsUrlProblem(demoUrl, "demo link");
  if (demoError) errors.demo_url = demoError;

  if (values.stage && !isStage(values.stage)) errors.stage = "Choose one of the stages listed.";

  if (values.sectors.some((s) => !isSector(s))) errors.sectors = "Choose sectors from the list.";
  else if (values.sectors.length > MAX_SECTORS) errors.sectors = `Choose up to ${MAX_SECTORS} sectors.`;

  if (values.looking_for.some((item) => !isLookingFor(item))) {
    errors.looking_for = "Choose available connection options from the list.";
  }

  if (charLength(cleanLocation) > LOCATION_MAX) {
    errors.location = `Keep the location to ${LOCATION_MAX} characters or fewer.`;
  }

  const foundedCheck = validateFoundedYear(cleanFoundedYear, maxYear);
  if (foundedCheck.error) errors.founded_year = foundedCheck.error;

  const teamCheck = validateTeamSize(cleanTeamSize);
  if (teamCheck.error) errors.team_size = teamCheck.error;

  // A row with no name is left out unless another founder field was filled in.
  const founders: Founder[] = [];
  const normalizedFounderRows: FounderRow[] = [];
  values.founders.forEach((rawRow, i) => {
    const row: FounderRow = {
      name: oneLine(rawRow.name),
      role: oneLine(rawRow.role),
      affiliation: oneLine(rawRow.affiliation),
      linkedin: normalizeLinkedInUrl(oneLine(rawRow.linkedin)),
      program: oneLine(rawRow.program),
    };
    const rowError: Partial<FounderRow> = {};
    const hasOther = Boolean(row.role || row.affiliation || row.linkedin || row.program);
    if (!row.name) {
      if (hasOther) rowError.name = "Add this founder's name, or remove the row.";
    } else if (charLength(row.name) > FOUNDER_NAME_MAX) {
      rowError.name = `Keep the name to ${FOUNDER_NAME_MAX} characters or fewer.`;
    }
    if (row.role && !isFounderRole(row.role)) rowError.role = "Choose a role from the list.";
    if (row.affiliation && !isFounderAffiliation(row.affiliation)) {
      rowError.affiliation = "Choose an affiliation from the list.";
    }
    const linkedinError = linkedInUrlProblem(row.linkedin);
    if (linkedinError) rowError.linkedin = linkedinError;
    if (charLength(row.program) > FOUNDER_PROGRAM_MAX) {
      rowError.program = `Keep this to ${FOUNDER_PROGRAM_MAX} characters or fewer.`;
    }
    if (Object.keys(rowError).length > 0) rowErrors[i] = rowError;
    if (row.name) {
      const entry: Founder = { name: row.name };
      if (isFounderRole(row.role)) entry.role = row.role;
      if (isFounderAffiliation(row.affiliation)) entry.affiliation = row.affiliation;
      if (row.linkedin && isLinkedInUrl(row.linkedin)) entry.linkedin = row.linkedin;
      if (row.program) entry.program = row.program;
      founders.push(entry);
      normalizedFounderRows.push({
        name: entry.name,
        role: entry.role ?? "",
        affiliation: entry.affiliation ?? "",
        linkedin: entry.linkedin ?? "",
        program: entry.program ?? "",
      });
    }
  });
  if (founders.length > MAX_FOUNDERS) errors.founders = `List up to ${MAX_FOUNDERS} founders.`;

  let raising: boolean | null = null;
  if (values.raising === "yes") raising = true;
  else if (values.raising === "no") raising = false;
  else if (values.raising) errors.raising = "Choose Yes, No or Not saying.";

  if (Object.keys(errors).length > 0 || Object.keys(rowErrors).length > 0) return { ok: false, errors, rowErrors };

  const normalizedValues: StartupValues = {
    name: cleanName,
    one_liner: cleanOneLiner,
    description: cleanDescription,
    website,
    demo_url: demoUrl,
    stage: values.stage,
    sectors: values.sectors,
    looking_for: values.looking_for,
    location: cleanLocation,
    founded_year: foundedCheck.value == null ? "" : String(foundedCheck.value),
    team_size: teamCheck.value == null ? "" : String(teamCheck.value),
    founders: normalizedFounderRows,
    raising: values.raising,
  };

  return {
    ok: true,
    values: normalizedValues,
    fields: {
      name: cleanName,
      one_liner: cleanOneLiner,
      description: cleanDescription || null,
      website: website || null,
      demo_url: demoUrl || null,
      stage: values.stage || null,
      sectors: values.sectors,
      looking_for: values.looking_for,
      location: cleanLocation || null,
      founded_year: foundedCheck.value,
      team_size: teamCheck.value,
      founders,
      raising,
    },
  };
}

/**
 * What the catalogue folder would show for these values, for the live preview.
 * Invalid choices are left out, as the server would reject them.
 */
export function folderDraft(
  values: Pick<StartupValues, "name" | "one_liner" | "stage" | "sectors" | "raising">,
  base: Pick<FolderStartup, "id" | "slug" | "logo_path" | "hiring">,
): FolderStartup {
  return {
    id: base.id,
    slug: base.slug,
    logo_path: base.logo_path,
    hiring: base.hiring ?? false,
    name: oneLine(values.name) || "Your startup's name",
    one_liner: oneLine(values.one_liner) || "Your one-liner shows here.",
    stage: isStage(values.stage) ? values.stage : null,
    sectors: values.sectors.filter(isSector).slice(0, MAX_SECTORS),
    raising: values.raising === "yes" ? true : values.raising === "no" ? false : null,
  };
}

/** How many of the optional details are filled in. */
export function detailsFilled(
  startup: Pick<Startup, "website" | "stage" | "sectors" | "location" | "founded_year" | "team_size" | "founders" | "raising">,
): { filled: number; total: number } {
  const checks = [
    Boolean(startup.website),
    Boolean(startup.stage),
    (startup.sectors ?? []).length > 0,
    Boolean(startup.location),
    startup.founded_year != null,
    startup.team_size != null,
    parseFounders(startup.founders).length > 0,
    startup.raising != null,
  ];
  return { filled: checks.filter(Boolean).length, total: checks.length };
}
