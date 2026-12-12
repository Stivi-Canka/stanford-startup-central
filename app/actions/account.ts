"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { passwordProblem } from "@/components/auth/passwords";
import { getViewer, hasProfileForRole, signInPath } from "@/lib/auth";
import { DISPLAY_NAME_MAX, hasControlCharacters, isRole, roleLabel, type Role } from "@/lib/profiles";
import { charLength } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// The signed-in account's own settings: account type (public.profiles.role),
// display name and password. Every action checks the session on the server and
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
