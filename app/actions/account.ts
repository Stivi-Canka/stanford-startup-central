"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { passwordProblem } from "@/components/auth/passwords";
import { getViewer, hasProfileForRole, signInPath } from "@/lib/auth";
import { LOGO_BUCKET } from "@/lib/logos";
import { DISPLAY_NAME_MAX, hasControlCharacters, isRole, normalizeRoles, roleLabel, type Role } from "@/lib/profiles";
import { invalidatePublicStartups } from "@/lib/public-data";
import { RESUME_BUCKET } from "@/lib/resumes";
import { charLength } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// The signed-in account's own settings: multi-role management
// (public.profiles.roles + active mode public.profiles.role), display name,
// password, and deleting the account. Every action checks the session on the
// server and writes only the viewer's own row; RLS ("own row only") is the
// final guard. Roles are dashboard/profile preferences, never authorization.
// Removing a role hides that profile without deleting saved answers.

export type AccountFormState = {
  status: "idle" | "ok" | "error";
  message?: string;
  /** The field the error belongs to, for aria-describedby and focus. */
  field?: "role" | "displayName" | "password" | "confirm";
  /** The value to show after saving or a failed save (display name). */
  value?: string;
  role?: Role | null;
  roles?: Role[];
  /** True when the newly selected/added role has no saved profile row yet. */
  needsOnboarding?: boolean;
};

export type RoleMutationResult = {
  status: "ok" | "error";
  message: string;
  activeRole?: Role | null;
  roles?: Role[];
  needsOnboarding?: boolean;
};

const SIGNED_OUT: AccountFormState = { status: "error", message: "Your session has ended. Sign in again, then retry." };

/** Upsert-by-update: the profiles trigger creates a row at sign-up, but older accounts may lack one. */
async function saveProfile(
  userId: string,
  changes: { role?: Role | null; roles?: Role[]; display_name?: string | null },
) {
  const supabase = await createClient();
  const update = () => supabase.from("profiles").update(changes).eq("id", userId).select("id");

  const { data, error } = await update();
  if (error) return error;
  if (data.length > 0) return null;

  // No row yet. Insert sets id/role/roles; display_name follows via update if needed.
  const insertRow: { id: string; role?: Role | null; roles?: Role[] } = { id: userId };
  if (changes.role !== undefined) insertRow.role = changes.role;
  if (changes.roles !== undefined) insertRow.roles = changes.roles;

  const { error: insertError } = await supabase.from("profiles").insert(insertRow);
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
 * First-visit role picker (accounts without any role yet): save the initial
 * role, then go to /onboarding?role=<role> if they don't have a profile row
 * for it yet, otherwise /dashboard.
 */
export async function setRole(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const viewer = await getViewer();
  if (!viewer) redirect(signInPath("/onboarding"));

  const role = readRole(formData);
  if (!role) return { status: "error", field: "role", message: "Choose Student, Founder, or Investor." };

  const nextRoles = normalizeRoles([...viewer.roles, role]);
  const error = await saveProfile(viewer.id, { role, roles: nextRoles });
  if (error) {
    console.error("Saving role failed:", error.code, error.message);
    return { status: "error", message: "Couldn't save your role. Please try again." };
  }

  const onboarded = await hasProfileForRole(viewer.id, role);
  revalidatePath("/", "layout");
  redirect(onboarded ? "/dashboard" : `/onboarding?role=${role}`);
}

/** Switch the active dashboard mode among roles already held by this account. */
export async function switchActiveRole(role: Role): Promise<RoleMutationResult> {
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT.message! };
  if (!isRole(role)) return { status: "error", message: "Choose Student, Founder, or Investor." };
  if (!viewer.roles.includes(role)) {
    return { status: "error", message: `Add the ${roleLabel(role)} role first.` };
  }

  const error = await saveProfile(viewer.id, { role, roles: viewer.roles });
  if (error) {
    console.error("Switching active role failed:", error.code, error.message);
    return { status: "error", message: "Couldn't switch dashboard mode. Please try again." };
  }

  const needsOnboarding = !(await hasProfileForRole(viewer.id, role));
  revalidatePath("/", "layout");
  return {
    status: "ok",
    activeRole: role,
    roles: viewer.roles,
    needsOnboarding,
    message: `Switched to ${roleLabel(role)} mode.`,
  };
}

/** Add a role to the account and make it the active dashboard mode. Saved answers are restored if present. */
export async function addAccountRole(role: Role): Promise<RoleMutationResult> {
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT.message! };
  if (!isRole(role)) return { status: "error", message: "Choose Student, Founder, or Investor." };

  const nextRoles = normalizeRoles([...viewer.roles, role]);
  const error = await saveProfile(viewer.id, { role, roles: nextRoles });
  if (error) {
    console.error("Adding role failed:", error.code, error.message);
    return { status: "error", message: "Couldn't add that role. Please try again." };
  }

  const needsOnboarding = !(await hasProfileForRole(viewer.id, role));
  revalidatePath("/", "layout");
  return {
    status: "ok",
    activeRole: role,
    roles: nextRoles,
    needsOnboarding,
    message: needsOnboarding
      ? `${roleLabel(role)} role added. Complete onboarding to finish setup.`
      : `${roleLabel(role)} role restored with your saved profile.`,
  };
}

/**
 * Remove a role from the account's active roles. Hides that role's profile
 * (and immediately removes a student from discoverable_student_profiles via DB
 * trigger) while keeping saved profile data until account deletion.
 */
export async function removeAccountRole(role: Role): Promise<RoleMutationResult> {
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT.message! };
  if (!isRole(role)) return { status: "error", message: "Choose Student, Founder, or Investor." };

  const nextRoles = viewer.roles.filter((r) => r !== role);
  const nextActive: Role | null = viewer.role === role ? (nextRoles[0] ?? null) : viewer.role;

  const error = await saveProfile(viewer.id, { role: nextActive, roles: nextRoles });
  if (error) {
    console.error("Removing role failed:", error.code, error.message);
    return { status: "error", message: "Couldn't remove that role. Please try again." };
  }

  revalidatePath("/", "layout");
  return {
    status: "ok",
    activeRole: nextActive,
    roles: nextRoles,
    message: `${roleLabel(role)} role removed. Your saved answers are kept if you re-add it later.`,
  };
}

/** Legacy form action kept for progressive enhancement: activates `role` while preserving existing roles. */
export async function updateAccountType(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const viewer = await getViewer();
  if (!viewer) return SIGNED_OUT;

  const role = readRole(formData);
  if (!role) return { status: "error", field: "role", message: "Choose Student, Founder, or Investor." };

  const nextRoles = normalizeRoles([...viewer.roles, role]);
  const error = await saveProfile(viewer.id, { role, roles: nextRoles });
  if (error) {
    console.error("Saving account type failed:", error.code, error.message);
    return { status: "error", message: "Couldn't save your account type. Please try again." };
  }

  const needsOnboarding = !(await hasProfileForRole(viewer.id, role));
  revalidatePath("/", "layout");
  return {
    status: "ok",
    role,
    roles: nextRoles,
    needsOnboarding,
    message: needsOnboarding
      ? `Saved. Active mode is now ${roleLabel(role)}. Complete your ${roleLabel(role).toLowerCase()} onboarding.`
      : `Saved. Active mode is now ${roleLabel(role)}.`,
  };
}

/** Settings: the optional display name. Trimmed; empty clears it. */
export async function updateDisplayName(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const viewer = await getViewer();
  if (!viewer) return SIGNED_OUT;

  const raw = formData.get("displayName");
  if (typeof raw !== "string") return { status: "error", field: "displayName", message: "Enter a name, or leave it empty." };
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
    return { status: "error", value, message: "Couldn't save your display name. Please try again." };
  }

  revalidatePath("/", "layout");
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

/** Shown when the account owns a startup that has other members. */
const TRANSFER_REQUIRED =
  "You own a startup with teammates. Make one of them the owner on the Team tab, or delete the startup, then delete your account.";

/**
 * Settings: permanently delete the signed-in account.
 *
 * 1. public.account_deletion_blocker() first: an owner whose startup has other
 *    members must hand it over (or delete it) before anything is touched.
 * 2. Storage, which the cascade doesn't cover. The account's only files are
 *    resumes/<uid>/ (lib/resumes.ts) and, when it owns the startup (and so is
 *    its only member), startup-logos/<startup id>/ (lib/logos.ts). An editor's
 *    team keeps its logo.
 * 3. public.delete_own_account(), which re-checks the blocker under a lock,
 *    hands the startup's event applications to a teammate, then deletes
 *    auth.users; the rest cascades (profiles, role profiles, verifications,
 *    follows, notes, intro requests, applications, cofounder decisions,
 *    notifications and preferences, a solely owned startup). Updates posted on
 *    a team's startup stay with it (author_id set null).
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

  // Before listing or removing any file.
  const { data: blocker, error: blockerError } = await supabase.rpc("account_deletion_blocker");
  if (blockerError) {
    console.error("deleteAccount: account_deletion_blocker failed:", blockerError.code, blockerError.message);
    return { status: "error", message: FAILED };
  }
  if (blocker === "transfer_required") return { status: "error", message: TRANSFER_REQUIRED };

  const { data: startup, error: startupError } = await supabase
    .from("startups")
    .select("id, slug")
    .eq("created_by", viewer.id)
    .maybeSingle();
  if (startupError) {
    console.error("deleteAccount: loading the startup failed:", startupError.code, startupError.message);
    return { status: "error", message: FAILED };
  }
  // Close the startup's open invite links first, so nobody can join between
  // the check above and the file removal below (owner-only RLS allows it).
  if (startup) {
    const { error } = await supabase
      .from("startup_invites")
      .update({ revoked_at: new Date().toISOString() })
      .eq("startup_id", startup.id)
      .is("used_at", null)
      .is("revoked_at", null);
    if (error) {
      console.error("deleteAccount: revoking invite links failed:", error.code, error.message);
      return { status: "error", message: FAILED };
    }
  }
  const resumes = await listFolder(supabase, RESUME_BUCKET, viewer.id);
  const logos = startup ? await listFolder(supabase, LOGO_BUCKET, startup.id) : { paths: [], error: null };
  if (!resumes.paths || !logos.paths) {
    console.error("deleteAccount: listing files failed:", (resumes.error ?? logos.error)?.message);
    return { status: "error", message: FAILED };
  }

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

  const refresh = () => {
    revalidatePath("/", "layout");
    if (startup) invalidatePublicStartups(startup.slug);
  };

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

  const { error: rpcError } = await supabase.rpc("delete_own_account");
  if (rpcError) {
    console.error("deleteAccount: delete_own_account failed:", rpcError.code, rpcError.message);
    if (touched) refresh();
    // A teammate joined between the check above and now.
    if (rpcError.hint === "transfer_required") {
      return {
        status: "error",
        message: touched ? `${TRANSFER_REQUIRED} Your resume and logo files may already be gone.` : TRANSFER_REQUIRED,
      };
    }
    return { status: "error", message: touched ? PARTLY : FAILED };
  }

  const { error: signOutError } = await supabase.auth.signOut();
  if (signOutError) console.error("deleteAccount: sign out failed:", signOutError.message);

  refresh();
  redirect("/");
}
