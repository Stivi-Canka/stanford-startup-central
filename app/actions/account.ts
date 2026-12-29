"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { passwordProblem } from "@/components/auth/passwords";
import { getViewer, hasProfileForRole, signInPath, TWO_FACTOR_NEEDED } from "@/lib/auth";
import { chooseRole, heldWith, saveProfile } from "@/lib/choose-role";
import { LOGO_BUCKET } from "@/lib/logos";
import { DISPLAY_NAME_MAX, hasControlCharacters, isRole, roleLabel, type Role } from "@/lib/profiles";
import { invalidatePublicStartups } from "@/lib/public-data";
import { RESUME_BUCKET } from "@/lib/resumes";
import { charLength } from "@/lib/startups";
import { createClient } from "@/lib/supabase/server";

// The signed-in account's own settings: multi-role management
// (public.profiles.roles + active mode public.profiles.role), display name,
// password, and deleting the account. Every action checks the session on the
// server and writes only the viewer's own row; RLS ("own row only") is the
// final guard. profiles.roles records what someone asked for: verification and
// approval decide what they hold (viewer.roles, docs/permissions.md). Removing
// a role hides that profile without deleting saved answers.

export type AccountFormState = {
  status: "idle" | "ok" | "error";
  message?: string;
  /** The field the error belongs to, for aria-describedby and focus. */
  field?: "role" | "displayName" | "password" | "confirm";
  /** The value to show after saving or a failed save (display name). */
  value?: string;
};

export type RoleMutationResult = {
  status: "ok" | "error";
  message: string;
  activeRole?: Role | null;
  roles?: Role[];
  /** The role still needs something: verification, an application or its profile (/onboarding shows which). */
  needsOnboarding?: boolean;
};

const SIGNED_OUT: AccountFormState = { status: "error", message: "Your session has ended. Sign in again, then retry." };

/**
 * "How are you joining?" for accounts without a role (Google sign-ups, older
 * accounts): save it, then go to the next thing that role needs. Members who
 * only follow startups need nothing.
 */
export async function setRole(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const viewer = await getViewer();
  if (!viewer) redirect(signInPath("/onboarding"));

  const choice = formData.get("role");
  if (choice === "member") redirect("/dashboard");
  if (!isRole(choice)) return { status: "error", field: "role", message: "Choose one." };

  const error = await chooseRole(viewer, choice);
  if (error) {
    console.error("Saving role failed:", error.code, error.message);
    return { status: "error", message: "Couldn't save your role. Please try again." };
  }
  revalidatePath("/", "layout");
  redirect(`/onboarding?role=${choice}`);
}

/** Switch the active dashboard mode among the roles this account holds. */
export async function switchActiveRole(role: Role): Promise<RoleMutationResult> {
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT.message! };
  if (!isRole(role)) return { status: "error", message: "Choose Student, Founder, or Investor." };
  if (!viewer.roles.includes(role)) {
    return { status: "error", message: `Add the ${roleLabel(role)} role first.` };
  }

  const error = await chooseRole(viewer, role);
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
    message: `Switched to ${roleLabel(role)} mode`,
  };
}

/** Add a role and make it the active mode. What it still needs comes next in onboarding. */
export async function addAccountRole(role: Role): Promise<RoleMutationResult> {
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT.message! };
  if (!isRole(role)) return { status: "error", message: "Choose Student, Founder, or Investor." };

  const error = await chooseRole(viewer, role);
  if (error) {
    console.error("Adding role failed:", error.code, error.message);
    return { status: "error", message: "Couldn't add that role. Please try again." };
  }

  const roles = heldWith(viewer, role);
  const needsOnboarding = !roles.includes(role) || !(await hasProfileForRole(viewer.id, role));
  revalidatePath("/", "layout");
  return {
    status: "ok",
    activeRole: roles.includes(role) ? role : viewer.role,
    roles,
    needsOnboarding,
    message: `${roleLabel(role)} role ${needsOnboarding ? "added" : "restored"}`,
  };
}

/**
 * Remove a role from the chosen ones. Hides that role's profile (and takes a
 * student out of discoverable_student_profiles via a trigger) while keeping its
 * saved answers until account deletion.
 */
export async function removeAccountRole(role: Role): Promise<RoleMutationResult> {
  const viewer = await getViewer();
  if (!viewer) return { status: "error", message: SIGNED_OUT.message! };
  if (!isRole(role)) return { status: "error", message: "Choose Student, Founder, or Investor." };
  if (role === "founder" && viewer.team) {
    return { status: "error", message: "You're on a startup's team, so you stay a founder." };
  }

  const held = viewer.roles.filter((r) => r !== role);
  const active = viewer.role === role ? (held[0] ?? null) : viewer.role;
  const chosen = viewer.chosenRoles.filter((r) => r !== role);
  const error = await saveProfile(viewer.id, { role: active ?? chosen[0] ?? null, roles: chosen });
  if (error) {
    console.error("Removing role failed:", error.code, error.message);
    return { status: "error", message: "Couldn't remove that role. Please try again." };
  }

  revalidatePath("/", "layout");
  return { status: "ok", activeRole: active, roles: held, message: `${roleLabel(role)} role removed` };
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
  return { status: "ok", value, message: value ? "Saved" : "Display name removed" };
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
  return { status: "ok", message: "Password changed" };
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
const LOGO_NEEDS_TWO_FACTOR = "Set up two-factor in Settings first. Deleting your startup's logo needs it.";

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
  if (viewer.authenticators > 0 && !viewer.twoFactor) return { status: "error", message: TWO_FACTOR_NEEDED };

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
  // Without a two-factor session RLS skips logo files silently, and the public
  // file would outlive the account.
  if (logos.paths.length > 0 && !viewer.twoFactor) return { status: "error", message: LOGO_NEEDS_TWO_FACTOR };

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
    // Storage reports files it wasn't allowed to remove only by leaving them out.
    const { data: removed, error } = await supabase.storage.from(bucket).remove(paths);
    if (error || removed.length < paths.length) {
      console.error(`deleteAccount: removing ${bucket} files failed:`, error?.message ?? `${removed?.length} of ${paths.length} removed`);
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
