"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { passwordProblem } from "@/components/auth/passwords";
import { getViewer, hasProfileForRole, signInPath } from "@/lib/auth";
import { LOGO_BUCKET } from "@/lib/logos";
import { DISPLAY_NAME_MAX, hasControlCharacters, isRole, roleLabel, type Role } from "@/lib/profiles";
import { invalidatePublicStartups } from "@/lib/public-data";
import { RESUME_BUCKET } from "@/lib/resumes";
import { charLength } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// The signed-in account's own settings: account type (public.profiles.role),
// display name, password, and deleting the account. Every action checks the session on the server and
// writes only the viewer's own row; RLS ("own row only") is the final guard.
// The account type is a dashboard preference, never authorization. Switching
// types preserves all saved student/founder/investor profile rows.

export type AccountFormState = {
  status: "idle" | "ok" | "error";
  message?: string;
  /** The field the error belongs to, for aria-describedby and focus. */
  field?: "role" | "displayName" | "password" | "confirm";
  /** The value to show after saving or a failed save (display name). */
  value?: string;
  role?: Role;
  /** True when the newly selected role has no saved profile row yet. */
  needsOnboarding?: boolean;
};

const SIGNED_OUT: AccountFormState = { status: "error", message: "Your session has ended. Sign in again, then retry." };

/** Upsert-by-update: the profiles trigger creates a row at sign-up, but older accounts may lack one. */
async function saveProfile(userId: string, changes: { role?: Role; display_name?: string | null }) {
  const supabase = await createClient();
  const update = () => supabase.from("profiles").update(changes).eq("id", userId).select("id");

  const { data, error } = await update();
  if (error) return error;
  if (data.length > 0) return null;

  // No row yet. Insert may only set id and role (column grants), so the
  // display name follows as an update.
  const { error: insertError } = await supabase
    .from("profiles")
    .insert(changes.role ? { id: userId, role: changes.role } : { id: userId });
  // 23505: created meanwhile (another tab), which is fine.
  if (insertError && insertError.code !== "23505") return insertError;
  if (changes.display_name === undefined && !insertError) return null;
  const { error: retryError } = await update();
  return retryError;
}

function readRole(formData: FormData): Role | null {
  const role = formData.get("role");
  return isRole(role) ? role : null;
}

/**
 * First-visit account type picker (accounts without a type): save the choice,
 * then go straight to /onboarding if they haven't completed onboarding for that
 * role yet, otherwise /dashboard.
 */
export async function setRole(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const viewer = await getViewer();
  if (!viewer) redirect(signInPath("/onboarding"));

  const role = readRole(formData);
  if (!role) return { status: "error", field: "role", message: "Choose Student, Founder, or Investor." };

  const error = await saveProfile(viewer.id, { role });
  if (error) {
    console.error("Saving account type failed:", error.code, error.message);
    return { status: "error", field: "role", message: "Couldn't save your account type. Please try again." };
  }

  const onboarded = await hasProfileForRole(viewer.id, role);
  revalidatePath("/", "layout");
  redirect(onboarded ? "/dashboard" : "/onboarding");
}

/** Settings: switch between Student, Founder, and Investor. All saved role profiles are preserved. */
export async function updateAccountType(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const viewer = await getViewer();
  if (!viewer) return SIGNED_OUT;

  const role = readRole(formData);
  if (!role) return { status: "error", field: "role", message: "Choose Student, Founder, or Investor." };

  const error = await saveProfile(viewer.id, { role });
  if (error) {
    console.error("Saving account type failed:", error.code, error.message);
    return { status: "error", field: "role", message: "Couldn't save your account type. Please try again." };
  }

  const needsOnboarding = !(await hasProfileForRole(viewer.id, role));

  // Header, dashboard, onboarding and follow controls all read the active role.
  revalidatePath("/", "layout");
  return {
    status: "ok",
    role,
    needsOnboarding,
    message: needsOnboarding
      ? `Saved. Your account type is now ${roleLabel(role)}. Complete your ${roleLabel(role).toLowerCase()} onboarding from your dashboard.`
      : `Saved. Your account type is now ${roleLabel(role)}.`,
  };
}

/** Settings: the optional display name. Trimmed; empty clears it. */
export async function updateDisplayName(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const viewer = await getViewer();
  if (!viewer) return SIGNED_OUT;

  const raw = formData.get("displayName");
  if (typeof raw !== "string") return { status: "error", field: "displayName", message: "Enter a name, or leave it empty." };
  // Runs of spaces, tabs or line breaks become one space.
  const value = raw.replace(/\s+/g, " ").trim();
  if (charLength(value) > DISPLAY_NAME_MAX) {
    return { status: "error", field: "displayName", value, message: `Use ${DISPLAY_NAME_MAX} characters or fewer.` };
  }
  if (hasControlCharacters(value)) {
    return { status: "error", field: "displayName", value, message: "Remove the hidden characters from the name, then save again." };
  }

  const error = await saveProfile(viewer.id, { display_name: value === "" ? null : value });
  if (error) {
    console.error("Saving display name failed:", error.code, error.message);
    return { status: "error", field: "displayName", value, message: "Couldn't save your display name. Please try again." };
  }

  revalidatePath("/dashboard", "layout");
  return { status: "ok", value, message: value ? "Saved." : "Display name removed." };
}

async function savePassword(formData: FormData): Promise<AccountFormState> {
  const password = formData.get("password");
  const problem = passwordProblem(password, formData.get("confirm"));
  if (problem) return { status: "error", field: problem.field, message: problem.message };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: password as string });
  if (error) {
    console.error("Changing password failed:", error.code, error.message);
    return {
      status: "error",
      field: error.code === "weak_password" || error.code === "same_password" ? "password" : undefined,
      message: authErrorMessage(error, "Couldn't change your password. Please try again."),
    };
  }
  return { status: "ok", message: "Password changed. Use the new one next time you sign in." };
}

/** Settings: change the password of the signed-in account. */
export async function changePassword(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const viewer = await getViewer();
  if (!viewer) return SIGNED_OUT;
  return savePassword(formData);
}

/** /auth/update-password (after a reset link, or signed in): set it, then go to the dashboard. */
export async function setNewPassword(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const viewer = await getViewer();
  if (!viewer) {
    return { status: "error", message: "You're signed out. Open your reset link again, or request a new one." };
  }
  const result = await savePassword(formData);
  if (result.status !== "ok") return result;
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

// ---------------------------------------------------------------------------
// Delete account
// ---------------------------------------------------------------------------

export type DeleteAccountState = { status: "idle" | "error"; message?: string };

type SessionClient = Awaited<ReturnType<typeof createClient>>;

/** Every file directly under `folder` in `bucket` (folders have no id), as full paths. */
async function listFolder(supabase: SessionClient, bucket: string, folder: string) {
  const { data, error } = await supabase.storage.from(bucket).list(folder, { limit: 1000 });
  if (error) return { paths: null, error };
  return { paths: (data ?? []).filter((file) => file.id).map((file) => `${folder}/${file.name}`), error: null };
}

/**
 * Settings: permanently delete the signed-in account. The viewer confirms by
 * typing their account email (compared case-insensitively). With their own
 * session (owner-only storage policies), this removes their resume files
 * (resumes/<uid>/) and, if they own a startup, its logo files
 * (startup-logos/<startup id>/), clearing the database references first so
 * nothing points at a missing file if a later step fails. Then
 * public.delete_own_account() deletes auth.users for auth.uid(), and the
 * foreign keys cascade to the profile rows, startup, updates and follows.
 * Finally it signs out and goes home.
 */
export async function deleteAccount(_prev: DeleteAccountState, formData: FormData): Promise<DeleteAccountState> {
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT.message };

  const email = viewer.email?.trim().toLowerCase();
  if (!email) {
    return { status: "error", message: "This account has no email address to confirm with. Contact the site team to delete it." };
  }
  const typed = formData.get("confirm_email");
  if (typeof typed !== "string" || typed.trim().toLowerCase() !== email) {
    return { status: "error", message: "Type your account email exactly as shown to confirm." };
  }

  const FAILED = "Couldn't delete your account. Please try again.";
  const PARTLY = "Couldn't finish deleting your account. Some of your files may already be gone, but your account is still here. Please try again.";
  const supabase = await createClient();

  // 1. Find the files: the resume folder, and the startup's logo folder if there is one.
  const { data: startup, error: startupError } = await supabase
    .from("startups")
    .select("id, slug")
    .eq("created_by", viewer.id)
    .maybeSingle();
  if (startupError) {
    console.error("deleteAccount: loading the startup failed:", startupError.code, startupError.message);
    return { status: "error", message: FAILED };
  }
  const resumes = await listFolder(supabase, RESUME_BUCKET, viewer.id);
  const logos = startup ? await listFolder(supabase, LOGO_BUCKET, startup.id) : { paths: [], error: null };
  if (!resumes.paths || !logos.paths) {
    console.error("deleteAccount: listing files failed:", (resumes.error ?? logos.error)?.message);
    return { status: "error", message: FAILED };
  }

  // 2. Stop pointing at the files (0 rows is fine: no student profile, or no startup).
  if (resumes.paths.length > 0) {
    const { error } = await supabase
      .from("student_profiles")
      .update({ resume_path: null, resume_name: null, resume_uploaded_at: null })
      .eq("user_id", viewer.id);
    if (error) {
      console.error("deleteAccount: clearing the resume failed:", error.code, error.message);
      return { status: "error", message: FAILED };
    }
  }
  if (startup && logos.paths.length > 0) {
    const { error } = await supabase
      .from("startups")
      .update({ logo_path: null })
      .eq("id", startup.id)
      .eq("created_by", viewer.id);
    if (error) {
      console.error("deleteAccount: clearing the logo failed:", error.code, error.message);
      return { status: "error", message: FAILED };
    }
  }

  // Public pages (catalogue, dossier, share image) are cached: expire them
  // whenever the startup changed, so it disappears for everyone at once.
  const refresh = () => {
    revalidatePath("/", "layout");
    if (startup) invalidatePublicStartups(startup.slug);
  };

  // 3. Remove the files.
  const touched = resumes.paths.length + logos.paths.length > 0;
  for (const [bucket, paths] of [
    [RESUME_BUCKET, resumes.paths],
    [LOGO_BUCKET, logos.paths],
  ] as const) {
    if (paths.length === 0) continue;
    const { error } = await supabase.storage.from(bucket).remove(paths);
    if (error) {
      console.error(`deleteAccount: removing ${bucket} files failed:`, error.message);
      refresh();
      return { status: "error", message: PARTLY };
    }
  }

  // 4. The account itself; everything in public cascades from auth.users.
  const { error: rpcError } = await supabase.rpc("delete_own_account");
  if (rpcError) {
    console.error("deleteAccount: delete_own_account failed:", rpcError.code, rpcError.message);
    if (touched) refresh();
    return { status: "error", message: touched ? PARTLY : FAILED };
  }

  // 5. Clear the session cookies. The user is gone, so the API may answer
  //    404/401/403, which supabase-js treats as signed out anyway.
  const { error: signOutError } = await supabase.auth.signOut();
  if (signOutError) console.error("deleteAccount: sign out failed:", signOutError.message);

  refresh();
  redirect("/");
}
