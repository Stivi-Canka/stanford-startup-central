"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { FOUNDED_YEAR_MIN, FOUNDER_NAME_MAX, FOUNDER_PROGRAM_MAX, LOCATION_MAX, MAX_FOUNDERS, MAX_SECTORS, NAME_MAX, ONE_LINER_MAX, TEAM_SIZE_MAX, charLength, isSector, isStage, isWebUrl, type Founder, isUuid } from "@/lib/startups";
import type { TablesInsert } from "@/lib/supabase/database.types";

// Server Actions for the startup form (components/startup-form.tsx), used both
// to add a startup and to edit one. The checks mirror the check constraints on
// public.startups, so visitors get a clear message instead of a database error.

/** Fields that can carry an error message. Founder rows have their own (rowErrors). */
export type StartupFormField =
  | "name"
  | "one_liner"
  | "website"
  | "stage"
  | "sectors"
  | "location"
  | "founded_year"
  | "team_size"
  | "founders"
  | "raising";

/** A founder row as typed in the form. */
export type FounderRowValues = { name: string; program: string };

/** The form's fields as text, as typed (or loaded, when editing). */
export type StartupFormValues = {
  name: string;
  one_liner: string;
  website: string;
  /** A key from STAGES, or "" for not specified. */
  stage: string;
  /** Keys from SECTORS. */
  sectors: string[];
  location: string;
  founded_year: string;
  team_size: string;
  founders: FounderRowValues[];
  /** "yes", "no", or "" for not saying. */
  raising: string;
};

export type StartupFormState = {
  status: "idle" | "error";
  message?: string;
  errors?: Partial<Record<StartupFormField, string>>;
  /** Errors for founder rows, by the row's position in the form. */
  rowErrors?: Record<number, Partial<FounderRowValues>>;
  /** Echoed back on errors so the form keeps what the visitor typed. */
  values?: StartupFormValues;
};

type StartupFields = Pick<
  TablesInsert<"startups">,
  | "name"
  | "one_liner"
  | "website"
  | "stage"
  | "sectors"
  | "location"
  | "founded_year"
  | "team_size"
  | "founders"
  | "raising"
>;

const WHOLE_NUMBER = /^\d+$/;

const text = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();
const texts = (formData: FormData, name: string) =>
  formData.getAll(name).map((v) => (typeof v === "string" ? v.trim() : ""));

function readValues(formData: FormData): StartupFormValues {
  const names = texts(formData, "founder_name");
  const programs = texts(formData, "founder_program");
  const rows = Math.max(names.length, programs.length);
  return {
    name: text(formData, "name"),
    one_liner: text(formData, "one_liner"),
    website: text(formData, "website"),
    stage: text(formData, "stage"),
    sectors: [...new Set(texts(formData, "sectors"))],
    location: text(formData, "location"),
    founded_year: text(formData, "founded_year"),
    team_size: text(formData, "team_size"),
    founders: Array.from({ length: rows }, (_, i) => ({
      name: names[i] ?? "",
      program: programs[i] ?? "",
    })),
    raising: text(formData, "raising"),
  };
}

type Validated =
  | { ok: true; fields: StartupFields }
  | { ok: false; state: StartupFormState };

function validate(values: StartupFormValues): Validated {
  const errors: NonNullable<StartupFormState["errors"]> = {};
  const rowErrors: NonNullable<StartupFormState["rowErrors"]> = {};

  if (!values.name) {
    errors.name = "Enter your startup's name.";
  } else if (charLength(values.name) > NAME_MAX) {
    errors.name = `Keep the name to ${NAME_MAX} characters or fewer.`;
  }

  if (!values.one_liner) {
    errors.one_liner = "Enter a one-liner.";
  } else if (charLength(values.one_liner) > ONE_LINER_MAX) {
    errors.one_liner = `Keep it to ${ONE_LINER_MAX} characters or fewer.`;
  }

  if (values.website && !isWebUrl(values.website)) {
    errors.website = "Enter a full URL, like https://example.com.";
  }

  if (values.stage && !isStage(values.stage)) {
    errors.stage = "Choose one of the stages.";
  }

  if (values.sectors.some((s) => !isSector(s))) {
    errors.sectors = "Choose sectors from the list.";
  } else if (values.sectors.length > MAX_SECTORS) {
    errors.sectors = `Choose up to ${MAX_SECTORS} sectors.`;
  }

  if (charLength(values.location) > LOCATION_MAX) {
    errors.location = `Keep the location to ${LOCATION_MAX} characters or fewer.`;
  }

  // Founded next year is allowed, for teams about to incorporate.
  const maxYear = new Date().getUTCFullYear() + 1;
  let foundedYear: number | null = null;
  if (values.founded_year) {
    foundedYear = WHOLE_NUMBER.test(values.founded_year) ? Number(values.founded_year) : NaN;
    if (!(foundedYear >= FOUNDED_YEAR_MIN && foundedYear <= maxYear)) {
      errors.founded_year = `Enter a year from ${FOUNDED_YEAR_MIN} to ${maxYear}.`;
    }
  }

  let teamSize: number | null = null;
  if (values.team_size) {
    teamSize = WHOLE_NUMBER.test(values.team_size) ? Number(values.team_size) : NaN;
    if (!(teamSize >= 1 && teamSize <= TEAM_SIZE_MAX)) {
      errors.team_size = `Enter a whole number from 1 to ${TEAM_SIZE_MAX.toLocaleString("en-US")}.`;
    }
  }

  // A row with no name is dropped, unless it has a program: then it's a mistake.
  const founders: Founder[] = [];
  values.founders.forEach((row, i) => {
    const rowError: Partial<FounderRowValues> = {};
    if (!row.name) {
      if (row.program) rowError.name = "Add this founder's name, or clear the row.";
    } else if (charLength(row.name) > FOUNDER_NAME_MAX) {
      rowError.name = `Keep the name to ${FOUNDER_NAME_MAX} characters or fewer.`;
    }
    if (charLength(row.program) > FOUNDER_PROGRAM_MAX) {
      rowError.program = `Keep this to ${FOUNDER_PROGRAM_MAX} characters or fewer.`;
    }
    if (rowError.name || rowError.program) rowErrors[i] = rowError;
    if (row.name) founders.push(row.program ? { name: row.name, program: row.program } : { name: row.name });
  });
  if (values.founders.length > MAX_FOUNDERS || founders.length > MAX_FOUNDERS) {
    errors.founders = `List up to ${MAX_FOUNDERS} founders.`;
  }

  let raising: boolean | null = null;
  if (values.raising === "yes") raising = true;
  else if (values.raising === "no") raising = false;
  else if (values.raising) errors.raising = "Choose Yes, No or Not saying.";

  if (Object.keys(errors).length > 0 || Object.keys(rowErrors).length > 0) {
    return {
      ok: false,
      state: {
        status: "error",
        message: "Check the highlighted fields.",
        errors,
        rowErrors,
        values,
      },
    };
  }

  // Only these columns are ever written: never id, created_at or created_by.
  return {
    ok: true,
    fields: {
      name: values.name,
      one_liner: values.one_liner,
      website: values.website || null,
      stage: values.stage || null,
      sectors: values.sectors,
      location: values.location || null,
      founded_year: foundedYear,
      team_size: teamSize,
      founders,
      raising,
    },
  };
}

// Startups appear on the homepage, the list and their own page.
function revalidateStartupPages() {
  revalidatePath("/", "layout");
}

export async function createStartup(
  _prev: StartupFormState,
  formData: FormData,
): Promise<StartupFormState> {
  const values = readValues(formData);
  const result = validate(values);
  if (!result.ok) return result.state;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) {
    return { status: "error", message: "Sign in to add your startup.", values };
  }

  // created_by defaults to auth.uid() in the database, and RLS checks it.
  const { data, error } = await supabase
    .from("startups")
    // slug is assigned by a database trigger, so it isn't sent.
    .insert(result.fields as TablesInsert<"startups">)
    .select("id")
    .single();
  if (error || !data) {
    console.error("createStartup insert failed:", error?.code, error?.message);
    return {
      status: "error",
      message: "Couldn't add your startup. Please try again.",
      values,
    };
  }

  revalidateStartupPages();
  redirect(`/startups/${data.id}`);
}

/** Bind the startup's id: `updateStartup.bind(null, id)`. */
export async function updateStartup(
  id: string,
  _prev: StartupFormState,
  formData: FormData,
): Promise<StartupFormState> {
  const values = readValues(formData);
  if (!isUuid(id)) {
    return { status: "error", message: "This startup couldn't be found.", values };
  }
  const result = validate(values);
  if (!result.ok) return result.state;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) {
    return { status: "error", message: "Sign in to save your changes.", values };
  }

  // RLS lets only the founder who added it update a startup. Anyone else's
  // update matches no rows rather than failing, so check that one came back.
  const { data, error } = await supabase
    .from("startups")
    .update(result.fields)
    .eq("id", id)
    .select("id");
  if (error) {
    console.error("updateStartup failed:", error.code, error.message);
    return {
      status: "error",
      message: "Couldn't save your changes. Please try again.",
      values,
    };
  }
  if (!data || data.length === 0) {
    return {
      status: "error",
      message:
        "Couldn't save: only the founder who added this startup can edit it, and it may have been removed.",
      values,
    };
  }

  revalidateStartupPages();
  redirect(`/startups/${id}`);
}
