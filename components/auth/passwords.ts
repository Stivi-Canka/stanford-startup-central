// Password rules, checked in the forms and again on the server. Supabase's
// default minimum is 6 characters; it can't use more than 72 bytes.

export const PASSWORD_MIN = 6;
export const PASSWORD_MAX_BYTES = 72;

export const PASSWORD_HINT = `At least ${PASSWORD_MIN} characters.`;

/** What's wrong with a new password (and its confirmation), or null when it's fine. */
export function passwordProblem(password: unknown, confirm?: unknown): { field: "password" | "confirm"; message: string } | null {
  if (typeof password !== "string" || password.length === 0) {
    return { field: "password", message: "Enter a new password." };
  }
  if ([...password].length < PASSWORD_MIN) {
    return { field: "password", message: `Use at least ${PASSWORD_MIN} characters.` };
  }
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) {
    return { field: "password", message: "That password is too long. Use 72 characters or fewer." };
  }
  if (confirm !== undefined && confirm !== password) {
    return { field: "confirm", message: "The two passwords don't match. Type the same password in both fields." };
  }
  return null;
}
