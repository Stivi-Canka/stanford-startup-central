// Password rules, checked in the forms and again on the server. Minimum is
// 8 characters; bcrypt-backed auth cannot use more than 72 bytes.

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX_BYTES = 72;

export const PASSWORD_HINT = `At least ${PASSWORD_MIN} characters.`;

export type PasswordStrengthLevel = "short" | "weak" | "fair" | "strong";

export type PasswordStrengthResult = {
  level: PasswordStrengthLevel;
  label: string;
  hint: string;
};

/** Simple, honest strength check for new-password fields (plain copy, never blocks a valid 8+ char password). */
export function passwordStrength(password: string): PasswordStrengthResult {
  const chars = [...password];
  const len = chars.length;

  if (len === 0) {
    return { level: "short", label: "Too short", hint: PASSWORD_HINT };
  }
  if (len < PASSWORD_MIN) {
    const remaining = PASSWORD_MIN - len;
    return {
      level: "short",
      label: "Too short",
      hint: `Add ${remaining} more ${remaining === 1 ? "character" : "characters"}.`,
    };
  }
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) {
    return {
      level: "weak",
      label: "Too long",
      hint: "Use 72 characters or fewer.",
    };
  }

  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^a-zA-Z0-9\s]/.test(password);
  const hasSpace = /\s/.test(password);
  const classes = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;
  const uniqueChars = new Set(chars).size;

  if (uniqueChars <= 3 || (len < 10 && classes <= 1)) {
    return {
      level: "weak",
      label: "Weak",
      hint: "Mix letters and numbers, or make it longer.",
    };
  }

  if (
    (len >= 12 && (classes >= 3 || (classes >= 2 && hasSpace))) ||
    (len >= 14 && uniqueChars >= 6) ||
    (len >= 10 && classes >= 3 && uniqueChars >= 7)
  ) {
    return {
      level: "strong",
      label: "Strong",
      hint: "Good length and mix.",
    };
  }

  return {
    level: "fair",
    label: "Fair",
    hint: len < 12 ? "Longer or a mix of characters makes it stronger." : "Add a number or symbol to make it stronger.",
  };
}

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
