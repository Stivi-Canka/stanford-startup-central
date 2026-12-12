// The startup profile form's data: its fields as typed, how they're read from
// FormData, and the validation the Server Actions run before writing. The
// checks mirror the check constraints on public.startups
// (supabase/migrations/), so founders get a clear message instead of a
// database error. Pure functions: imported by the Server Actions
// (app/dashboard/startup/actions.ts) and, for types and labels, by the forms.

import { cleanMultiLine, hasControlCharacters } from "@/lib/profiles";
import {
  DEMO_URL_MAX,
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
  isFounderAffiliation,
  isFounderRole,
  isHttpsUrl,
  isLinkedInUrl,
  isLookingFor,
  isSector,
  isStage,
  isWebUrl,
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
  /** Echoed back so the form (and the no-JavaScript page) keeps what was typed. */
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

/** The latest founding year accepted: next year, for teams about to incorporate. */
export const maxFoundedYear = (now: Date) => now.getUTCFullYear() + 1;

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
    website: text(formData, "website"),
    demo_url: text(formData, "demo_url"),
    stage: text(formData, "stage"),
    sectors: [...new Set(texts(formData, "sectors"))].slice(0, MAX_SECTORS + 8),
    looking_for: [...new Set(texts(formData, "looking_for"))].slice(0, 8),
    location: text(formData, "location"),
    founded_year: text(formData, "founded_year"),
    team_size: text(formData, "team_size"),
    founders: Array.from({ length: rows }, (_, i) => ({
      name: names[i] ?? "",
      role: roles[i] ?? "",
      affiliation: affiliations[i] ?? "",
      linkedin: linkedins[i] ?? "",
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

const WHOLE_NUMBER = /^\d{1,9}$/;

export function validateStartup(
  values: StartupValues,
  maxYear: number,
): { ok: true; fields: StartupWrite } | { ok: false; errors: StartupErrors; rowErrors: FounderRowErrors } {
  const errors: StartupErrors = basicsErrors(values.name, values.one_liner);
  const rowErrors: FounderRowErrors = {};

  if (values.description) {
    if (countWords(values.description) > DESCRIPTION_MAX_WORDS) {
      errors.description = `Keep the description to ${DESCRIPTION_MAX_WORDS} words or fewer.`;
    } else if (charLength(values.description) > DESCRIPTION_MAX_CHARS) {
      errors.description = `Keep the description to ${DESCRIPTION_MAX_CHARS.toLocaleString("en-US")} characters or fewer.`;
    } else if (hasControlCharacters(values.description, true)) {
      errors.description = "Remove hidden control characters from the description.";
    }
  }

  if (values.website) {
    if (charLength(values.website) > WEBSITE_MAX) {
      errors.website = `Keep the website address under ${WEBSITE_MAX.toLocaleString("en-US")} characters.`;
    } else if (!isWebUrl(values.website)) {
      errors.website = "Enter a full address starting with https://, like https://example.com.";
    }
  }

  if (values.demo_url) {
    if (charLength(values.demo_url) > DEMO_URL_MAX) {
      errors.demo_url = `Keep the demo link under ${DEMO_URL_MAX.toLocaleString("en-US")} characters.`;
    } else if (!isHttpsUrl(values.demo_url)) {
      errors.demo_url = "Enter a full demo link starting with https://.";
    }
  }

  if (values.stage && !isStage(values.stage)) errors.stage = "Choose one of the stages listed.";

  if (values.sectors.some((s) => !isSector(s))) errors.sectors = "Choose sectors from the list.";
  else if (values.sectors.length > MAX_SECTORS) errors.sectors = `Choose up to ${MAX_SECTORS} sectors.`;

  if (values.looking_for.some((item) => !isLookingFor(item))) {
    errors.looking_for = "Choose available connection options from the list.";
  }

  if (charLength(values.location) > LOCATION_MAX) {
    errors.location = `Keep the location to ${LOCATION_MAX} characters or fewer.`;
  }

  let foundedYear: number | null = null;
  if (values.founded_year) {
    foundedYear = WHOLE_NUMBER.test(values.founded_year) ? Number(values.founded_year) : NaN;
    if (!(foundedYear >= FOUNDED_YEAR_MIN && foundedYear <= maxYear)) {
      errors.founded_year = `Enter a year from ${FOUNDED_YEAR_MIN} to ${maxYear}, like ${maxYear - 1}.`;
    }
  }

  let teamSize: number | null = null;
  if (values.team_size) {
    teamSize = WHOLE_NUMBER.test(values.team_size) ? Number(values.team_size) : NaN;
    if (!(teamSize >= 1 && teamSize <= TEAM_SIZE_MAX)) {
      errors.team_size = `Enter a whole number from 1 to ${TEAM_SIZE_MAX.toLocaleString("en-US")}.`;
    }
  }

  // A row with no name is left out unless another founder field was filled in.
  const founders: Founder[] = [];
  values.founders.forEach((row, i) => {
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
    if (row.linkedin && !isLinkedInUrl(row.linkedin)) {
      rowError.linkedin = "Enter a full LinkedIn URL starting with https://linkedin.com/in/…";
    }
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
    }
  });
  if (founders.length > MAX_FOUNDERS) errors.founders = `List up to ${MAX_FOUNDERS} founders.`;

  let raising: boolean | null = null;
  if (values.raising === "yes") raising = true;
  else if (values.raising === "no") raising = false;
  else if (values.raising) errors.raising = "Choose Yes, No or Not saying.";

  if (Object.keys(errors).length > 0 || Object.keys(rowErrors).length > 0) return { ok: false, errors, rowErrors };

  return {
    ok: true,
    fields: {
      name: values.name,
      one_liner: values.one_liner,
      description: values.description || null,
      website: values.website || null,
      demo_url: values.demo_url || null,
      stage: values.stage || null,
      sectors: values.sectors,
      looking_for: values.looking_for,
      location: values.location || null,
      founded_year: foundedYear,
      team_size: teamSize,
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
  base: Pick<FolderStartup, "id" | "slug" | "logo_path">,
): FolderStartup {
  return {
    id: base.id,
    slug: base.slug,
    logo_path: base.logo_path,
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
