"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  maxFoundedYear,
  oneLine,
  readStartupValues,
  validateStartup,
  type ActionState,
  type StartupFormState,
} from "@/components/dashboard/founder/startup-model";
import { getViewer } from "@/lib/auth";
import { LOGO_BUCKET } from "@/lib/logos";
import { cleanMultiLine, hasControlCharacters } from "@/lib/profiles";
import { invalidatePublicStartups } from "@/lib/public-data";
import {
  DEMO_URL_MAX,
  DESCRIPTION_MAX_CHARS,
  DESCRIPTION_MAX_WORDS,
  FOUNDER_NAME_MAX,
  FOUNDER_PROGRAM_MAX,
  MAX_FOUNDERS,
  charLength,
  countWords,
  isFounderAffiliation,
  isFounderRole,
  isHttpsUrl,
  isLinkedInUrl,
  isLookingFor,
  type Founder,
} from "@/lib/startups";
import type { TablesInsert } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

// Server Actions for the founder's startup profile: create, edit, visibility
// and delete (all from the founder's dashboard, /dashboard). Each one checks
// the session on the server, works only on the viewer's own startup
// (created_by = viewer.id), validates every field (including M2 description,
// demo_url, looking_for, and extended founder role/affiliation/linkedin), and
// writes with the session client so RLS is the final guard.

const SIGNED_OUT = "Your session has ended. Sign in again, then try once more.";
const ALREADY_HAVE_ONE = "This account already has a startup, and each account can list one. Open your dashboard to edit it.";
const FIELD_ERRORS = "Some fields need a fix. Check the messages next to them.";

// The catalogue, the dossiers and their share images read startups through
// the public cache (expired by tag, so the founder sees the change at once);
// the dashboard reads them with the session.
function revalidateStartup(slug: string | null | undefined) {
  invalidatePublicStartups(slug);
  revalidatePath("/dashboard", "layout");
}

type ExtendedStartupFields = Pick<TablesInsert<"startups">, "description" | "demo_url" | "looking_for" | "founders">;

/**
 * Server-side validation of M2 startup extensions (`description`, `demo_url`,
 * `looking_for`, and extended founder `role`/`affiliation`/`linkedin` fields).
 * Always enforces constraints on the server regardless of client form shape.
 */
function parseAndValidateM2Fields(
  formData: FormData,
  fallbackFounders: TablesInsert<"startups">["founders"],
):
  | { ok: true; extra: Partial<ExtendedStartupFields> }
  | { ok: false; fieldErrors: Record<string, string>; rowErrors: Record<number, Record<string, string>> } {
  const fieldErrors: Record<string, string> = {};
  const rowErrors: Record<number, Record<string, string>> = {};
  const extra: Partial<ExtendedStartupFields> = {};

  if (formData.has("description")) {
    const raw = formData.get("description");
    const desc = typeof raw === "string" ? cleanMultiLine(raw) : "";
    if (desc) {
      if (countWords(desc) > DESCRIPTION_MAX_WORDS) {
        fieldErrors.description = `Keep the description to ${DESCRIPTION_MAX_WORDS} words or fewer.`;
      } else if (charLength(desc) > DESCRIPTION_MAX_CHARS) {
        fieldErrors.description = `Keep the description to ${DESCRIPTION_MAX_CHARS.toLocaleString("en-US")} characters or fewer.`;
      } else if (hasControlCharacters(desc, true)) {
        fieldErrors.description = "Remove hidden control characters from the description.";
      }
    }
    extra.description = desc || null;
  }

  if (formData.has("demo_url")) {
    const raw = formData.get("demo_url");
    const demoUrl = typeof raw === "string" ? oneLine(raw) : "";
    if (demoUrl) {
      if (charLength(demoUrl) > DEMO_URL_MAX) {
        fieldErrors.demo_url = `Keep the demo URL under ${DEMO_URL_MAX.toLocaleString("en-US")} characters.`;
      } else if (!isHttpsUrl(demoUrl)) {
        fieldErrors.demo_url = "Enter a full demo link starting with https://.";
      }
    }
    extra.demo_url = demoUrl || null;
  }

  if (formData.has("looking_for") || formData.has("looking_for_present")) {
    const seen = new Set<string>();
    const lookingFor: string[] = [];
    for (const item of formData.getAll("looking_for")) {
      if (typeof item !== "string") continue;
      const val = item.trim();
      if (!val || seen.has(val)) continue;
      if (!isLookingFor(val)) {
        fieldErrors.looking_for = "Choose available connection options from the list.";
        break;
      }
      seen.add(val);
      lookingFor.push(val);
    }
    extra.looking_for = lookingFor;
  }

  // Extended founder fields (role, affiliation, linkedin) alongside name & legacy program.
  const hasExtendedFounderFields =
    formData.has("founder_role") || formData.has("founder_affiliation") || formData.has("founder_linkedin");
  if (hasExtendedFounderFields) {
    const readArr = (key: string) => formData.getAll(key).map((v) => (typeof v === "string" ? oneLine(v) : ""));
    const names = readArr("founder_name");
    const roles = readArr("founder_role");
    const affiliations = readArr("founder_affiliation");
    const linkedins = readArr("founder_linkedin");
    const programs = readArr("founder_program");
    const totalRows = Math.min(
      Math.max(names.length, roles.length, affiliations.length, linkedins.length, programs.length),
      MAX_FOUNDERS + 8,
    );

    const founders: Founder[] = [];
    for (let i = 0; i < totalRows; i++) {
      const name = names[i] ?? "";
      const role = roles[i] ?? "";
      const affiliation = affiliations[i] ?? "";
      const linkedin = linkedins[i] ?? "";
      const program = programs[i] ?? "";
      const err: Record<string, string> = {};

      if (!name) {
        if (role || affiliation || linkedin || program) {
          err.name = "Add this founder's name, or remove the row.";
        }
      } else if (charLength(name) > FOUNDER_NAME_MAX) {
        err.name = `Keep the name to ${FOUNDER_NAME_MAX} characters or fewer.`;
      }
      if (role && !isFounderRole(role)) err.role = "Choose a role from the list.";
      if (affiliation && !isFounderAffiliation(affiliation)) err.affiliation = "Choose an affiliation from the list.";
      if (linkedin && !isLinkedInUrl(linkedin)) {
        err.linkedin = "Enter a full LinkedIn URL starting with https://linkedin.com/in/…";
      }
      if (charLength(program) > FOUNDER_PROGRAM_MAX) {
        err.program = `Keep this to ${FOUNDER_PROGRAM_MAX} characters or fewer.`;
      }

      if (Object.keys(err).length > 0) rowErrors[i] = err;
      if (name) {
        const entry: Founder = { name };
        if (isFounderRole(role)) entry.role = role;
        if (isFounderAffiliation(affiliation)) entry.affiliation = affiliation;
        if (linkedin && isLinkedInUrl(linkedin)) entry.linkedin = linkedin;
        if (program) entry.program = program;
        founders.push(entry);
      }
    }
    if (founders.length > MAX_FOUNDERS) {
      fieldErrors.founders = `List up to ${MAX_FOUNDERS} founders.`;
    }
    extra.founders = founders;
  } else {
    extra.founders = fallbackFounders;
  }

  if (Object.keys(fieldErrors).length > 0 || Object.keys(rowErrors).length > 0) {
    return { ok: false, fieldErrors, rowErrors };
  }
  return { ok: true, extra };
}

export async function createStartup(_prev: StartupFormState, formData: FormData): Promise<StartupFormState> {
  const values = readStartupValues(formData);
  // The Listed switch: listed unless the founder turned it off.
  const visibility = formData.get("listed");
  if (visibility !== null && visibility !== "listed" && visibility !== "unlisted") {
    return { status: "error", message: "Choose Listed or Hidden.", values };
  }
  const listed = visibility !== "unlisted";
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT, values };

  const result = validateStartup(values, maxFoundedYear(new Date()));
  if (!result.ok) return { status: "error", message: FIELD_ERRORS, errors: result.errors, rowErrors: result.rowErrors, values };

  const m2 = parseAndValidateM2Fields(formData, result.fields.founders);
  if (!m2.ok) {
    return {
      status: "error",
      message: FIELD_ERRORS,
      errors: m2.fieldErrors as StartupFormState["errors"],
      rowErrors: m2.rowErrors as StartupFormState["rowErrors"],
      values,
    };
  }

  const supabase = await createClient();
  const { data: existing, error: existingError } = await supabase
    .from("startups")
    .select("id")
    .eq("created_by", viewer.id)
    .maybeSingle();
  if (existingError) {
    console.error("createStartup: checking for an existing startup failed:", existingError.code, existingError.message);
    return { status: "error", message: "Couldn't create your startup. Check your connection and try again.", values };
  }
  if (existing) return { status: "error", message: ALREADY_HAVE_ONE, values };

  // created_by defaults to auth.uid() and RLS checks it.
  const { data, error } = await supabase
    .from("startups")
    // The slug is filled by a BEFORE INSERT trigger, so it's never sent; the
    // generated Insert type requires it.
    .insert({ ...result.fields, ...m2.extra, listed } as TablesInsert<"startups">)
    .select("id, slug")
    .single();
  if (error || !data) {
    if (error?.code === "23505" && error.message.includes("startups_one_per_owner")) {
      return { status: "error", message: ALREADY_HAVE_ONE, values };
    }
    console.error("createStartup insert failed:", error?.code, error?.message);
    return { status: "error", message: "Couldn't create your startup. Please try again.", values };
  }

  revalidateStartup(data.slug);
  // The dashboard opens on the new startup's record and says it was created.
  redirect("/dashboard?created=1");
}

export async function updateStartup(_prev: StartupFormState, formData: FormData): Promise<StartupFormState> {
  const values = readStartupValues(formData);
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT, values };

  const result = validateStartup(values, maxFoundedYear(new Date()));
  if (!result.ok) return { status: "error", message: FIELD_ERRORS, errors: result.errors, rowErrors: result.rowErrors, values };

  const m2 = parseAndValidateM2Fields(formData, result.fields.founders);
  if (!m2.ok) {
    return {
      status: "error",
      message: FIELD_ERRORS,
      errors: m2.fieldErrors as StartupFormState["errors"],
      rowErrors: m2.rowErrors as StartupFormState["rowErrors"],
      values,
    };
  }

  // One startup per account, so the owner's id names it. RLS refusals match
  // no rows rather than failing, so check that one came back.
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startups")
    .update({ ...result.fields, ...m2.extra })
    .eq("created_by", viewer.id)
    .select("id, slug");
  if (error) {
    console.error("updateStartup failed:", error.code, error.message);
    return { status: "error", message: "Couldn't save your changes. Please try again.", values };
  }
  if (!data || data.length === 0) {
    return { status: "error", message: "There's no startup on this account to edit. Create one from your dashboard.", values };
  }

  revalidateStartup(data[0].slug);
  return { status: "saved", message: "Saved", values };
}

export async function setVisibility(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const choice = formData.get("visibility");
  if (choice !== "listed" && choice !== "unlisted") return { status: "error", message: "Choose Listed or Hidden." };
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT };

  const listed = choice === "listed";
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startups")
    .update({ listed })
    .eq("created_by", viewer.id)
    .select("id, slug");
  if (error) {
    console.error("setVisibility failed:", error.code, error.message);
    return { status: "error", message: "Couldn't save the visibility. Please try again." };
  }
  if (!data || data.length === 0) return { status: "error", message: "There's no startup on this account. Create one from your dashboard." };

  revalidateStartup(data[0].slug);
  return {
    status: "success",
    message: listed
      ? "Listed. It's in the catalogue."
      : "Hidden. Only you can see it.",
  };
}

/**
 * Delete the founder's startup. The form must repeat the startup's name.
 * Logo files go first: Storage checks ownership through the startups row, so
 * they can't be removed once it's gone. Updates and follows cascade.
 */
export async function deleteStartup(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const typed = formData.get("confirm_name");
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT };

  const supabase = await createClient();
  const { data: startup, error: loadError } = await supabase
    .from("startups")
    .select("id, slug, name, logo_path")
    .eq("created_by", viewer.id)
    .maybeSingle();
  if (loadError) {
    console.error("deleteStartup: loading failed:", loadError.code, loadError.message);
    return { status: "error", message: "Couldn't delete your startup. Please try again." };
  }
  if (!startup) return { status: "error", message: "There's no startup on this account to delete." };
  if (typeof typed !== "string" || oneLine(typed) !== oneLine(startup.name)) {
    return { status: "error", message: `Type the name exactly as shown, "${oneLine(startup.name)}", to confirm.` };
  }

  const UNCHANGED = "Couldn't delete your startup. Nothing was changed. Please try again.";
  const LOGO_ONLY = "Couldn't delete your startup. Its logo was taken off; everything else is unchanged. Please try again.";

  // 1. Find every file in the startup's folder: the current logo and any leftovers.
  const bucket = supabase.storage.from(LOGO_BUCKET);
  const { data: files, error: listError } = await bucket.list(startup.id, { limit: 1000 });
  if (listError) {
    console.error("deleteStartup: listing logo files failed:", listError.message);
    return { status: "error", message: UNCHANGED };
  }
  const paths = new Set((files ?? []).filter((f) => f.id).map((f) => `${startup.id}/${f.name}`));
  if (startup.logo_path) paths.add(startup.logo_path);

  // 2. Stop pointing at the logo, so a later failure never leaves a broken image.
  if (startup.logo_path) {
    const { error } = await supabase.from("startups").update({ logo_path: null }).eq("id", startup.id).eq("created_by", viewer.id);
    if (error) {
      console.error("deleteStartup: clearing logo_path failed:", error.code, error.message);
      return { status: "error", message: UNCHANGED };
    }
  }
  const changed = Boolean(startup.logo_path);

  // 3. Remove the files.
  if (paths.size > 0) {
    const { error: removeError } = await bucket.remove([...paths]);
    if (removeError) {
      console.error("deleteStartup: removing logo files failed:", removeError.message);
      if (changed) revalidateStartup(startup.slug);
      return { status: "error", message: changed ? LOGO_ONLY : UNCHANGED };
    }
  }

  // 4. The row itself; its updates and follows go with it (on delete cascade).
  const { data: deleted, error: deleteError } = await supabase
    .from("startups")
    .delete()
    .eq("id", startup.id)
    .eq("created_by", viewer.id)
    .select("id");
  if (deleteError || !deleted || deleted.length === 0) {
    console.error("deleteStartup: delete failed:", deleteError?.code, deleteError?.message);
    if (changed) revalidateStartup(startup.slug);
    return { status: "error", message: changed ? LOGO_ONLY : UNCHANGED };
  }

  revalidateStartup(startup.slug);
  redirect("/dashboard");
}
