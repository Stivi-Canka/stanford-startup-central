"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { TablesUpdate } from "@/lib/supabase/database.types";
import {
  MAX_MILESTONES,
  MILESTONE_DETAILS_MAX,
  MILESTONE_TITLE_MAX,
  isMilestoneKind,
  monthToDate,
} from "@/lib/milestones";
import { charLength, isUuid } from "@/lib/startups";
import { MILESTONE_MONTH_MIN, currentMonth } from "@/lib/milestones";

// Server Actions for a startup's journey (components/startups/milestones/).
// The checks mirror the check constraints on public.milestones, so founders get
// a clear message instead of a database error. They use the cookie client, so
// RLS decides who may change what: only the founder who added the startup.

export type MilestoneFormField = "kind" | "month" | "title" | "details";

/** The form's fields as text, as typed. `month` is an <input type="month"> value ("2025-03"). */
export type MilestoneFormValues = Record<MilestoneFormField, string>;

export type MilestoneFormState = {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: Partial<Record<MilestoneFormField, string>>;
  /** Echoed back on errors so the form keeps what the founder typed. */
  values?: MilestoneFormValues;
  /** The milestone added or saved, on success. */
  id?: string;
};

export type RemoveMilestoneState = {
  status: "idle" | "error" | "success";
  message?: string;
};

type MilestoneFields = Required<Pick<TablesUpdate<"milestones">, "kind" | "title" | "details" | "happened_on">>;

const text = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();

function readValues(formData: FormData): MilestoneFormValues {
  return {
    kind: text(formData, "kind"),
    month: text(formData, "month"),
    title: text(formData, "title"),
    details: text(formData, "details"),
  };
}

type Validated = { ok: true; fields: MilestoneFields } | { ok: false; state: MilestoneFormState };

function validate(values: MilestoneFormValues): Validated {
  const errors: NonNullable<MilestoneFormState["errors"]> = {};

  if (!isMilestoneKind(values.kind)) errors.kind = "Choose what kind of milestone this is.";

  const date = monthToDate(values.month);
  const maxMonth = currentMonth();
  if (!values.month) {
    errors.month = "Enter the month it happened.";
  } else if (!date) {
    errors.month = "Enter a month as YYYY-MM, like 2025-03.";
  } else if (values.month < MILESTONE_MONTH_MIN || values.month > maxMonth) {
    errors.month = `Enter a month from ${MILESTONE_MONTH_MIN} to ${maxMonth}.`;
  }

  if (!values.title) {
    errors.title = "Enter a title.";
  } else if (charLength(values.title) > MILESTONE_TITLE_MAX) {
    errors.title = `Keep the title to ${MILESTONE_TITLE_MAX} characters or fewer.`;
  }

  if (charLength(values.details) > MILESTONE_DETAILS_MAX) {
    errors.details = `Keep the details to ${MILESTONE_DETAILS_MAX} characters or fewer.`;
  }

  if (Object.keys(errors).length > 0 || !date) {
    return { ok: false, state: { status: "error", message: "Check the highlighted fields.", errors, values } };
  }

  // Only these columns are ever written: never id, created_at, created_by or startup_id on update.
  return {
    ok: true,
    fields: { kind: values.kind, title: values.title, details: values.details || null, happened_on: date },
  };
}

// The journey shows on the startup's page and its edit page; the latest
// milestone shows on cards on the homepage and /startups.
function revalidateJourney(startupId: string) {
  revalidatePath(`/startups/${startupId}`);
  revalidatePath(`/startups/${startupId}/edit`);
  revalidatePath("/startups");
  revalidatePath("/");
}

const NOT_OWNER = "Only the founder who added this startup can change its journey.";

/** Bind the startup's id: `addMilestone.bind(null, startupId)`. */
export async function addMilestone(
  startupId: string,
  _prev: MilestoneFormState,
  formData: FormData,
): Promise<MilestoneFormState> {
  const values = readValues(formData);
  if (!isUuid(startupId)) return { status: "error", message: "This startup couldn't be found.", values };
  const result = validate(values);
  if (!result.ok) return result.state;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return { status: "error", message: "Sign in to add a milestone.", values };

  const { count, error: countError } = await supabase
    .from("milestones")
    .select("id", { count: "exact", head: true })
    .eq("startup_id", startupId);
  if (countError) {
    console.error("addMilestone count failed:", countError.code, countError.message);
    return { status: "error", message: "Couldn't add the milestone. Please try again.", values };
  }
  if ((count ?? 0) >= MAX_MILESTONES) {
    return {
      status: "error",
      message: `A journey can have up to ${MAX_MILESTONES} milestones. Remove one to add another.`,
      values,
    };
  }

  // created_by defaults to auth.uid() in the database; RLS checks it and that
  // this founder added the startup.
  const { data, error } = await supabase
    .from("milestones")
    .insert({ startup_id: startupId, ...result.fields })
    .select("id")
    .single();
  if (error || !data) {
    console.error("addMilestone insert failed:", error?.code, error?.message);
    // 42501: the row-level security check failed (not the owner).
    const message = error?.code === "42501" ? NOT_OWNER : "Couldn't add the milestone. Please try again.";
    return { status: "error", message, values };
  }

  revalidateJourney(startupId);
  return { status: "success", message: `Added “${result.fields.title}” to the journey.`, id: data.id };
}

/** Bind both ids: `updateMilestone.bind(null, startupId, milestoneId)`. */
export async function updateMilestone(
  startupId: string,
  milestoneId: string,
  _prev: MilestoneFormState,
  formData: FormData,
): Promise<MilestoneFormState> {
  const values = readValues(formData);
  if (!isUuid(startupId) || !isUuid(milestoneId)) {
    return { status: "error", message: "This milestone couldn't be found.", values };
  }
  const result = validate(values);
  if (!result.ok) return result.state;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return { status: "error", message: "Sign in to save your changes.", values };

  // RLS lets only the startup's founder update its milestones. Anyone else's
  // update matches no rows rather than failing, so check that one came back.
  const { data, error } = await supabase
    .from("milestones")
    .update(result.fields)
    .eq("id", milestoneId)
    .eq("startup_id", startupId)
    .select("id");
  if (error) {
    console.error("updateMilestone failed:", error.code, error.message);
    return { status: "error", message: "Couldn't save your changes. Please try again.", values };
  }
  if (!data || data.length === 0) {
    return { status: "error", message: `Couldn't save. ${NOT_OWNER} It may also have been removed.`, values };
  }

  revalidateJourney(startupId);
  return { status: "success", message: `Saved “${result.fields.title}”.`, id: milestoneId };
}

/** Bind both ids: `removeMilestone.bind(null, startupId, milestoneId)`. */
export async function removeMilestone(
  startupId: string,
  milestoneId: string,
  // Part of useActionState's signature; removing needs neither.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _prev: RemoveMilestoneState,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _formData: FormData,
): Promise<RemoveMilestoneState> {
  if (!isUuid(startupId) || !isUuid(milestoneId)) {
    return { status: "error", message: "This milestone couldn't be found." };
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return { status: "error", message: "Sign in to remove a milestone." };

  // As with updates, RLS turns someone else's delete into "no rows", so check.
  const { data, error } = await supabase
    .from("milestones")
    .delete()
    .eq("id", milestoneId)
    .eq("startup_id", startupId)
    .select("id");
  if (error) {
    console.error("removeMilestone failed:", error.code, error.message);
    return { status: "error", message: "Couldn't remove the milestone. Please try again." };
  }
  if (!data || data.length === 0) {
    return { status: "error", message: `Couldn't remove it. ${NOT_OWNER} It may already be gone.` };
  }

  revalidateJourney(startupId);
  return { status: "success", message: "Milestone removed." };
}
