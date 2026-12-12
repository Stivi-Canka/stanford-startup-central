// Student resumes in Supabase Storage (private bucket `resumes`, owner-only).
// Rules mirror supabase/migrations/20261212155504_v2_resumes_bucket.sql and
// student_profiles_resume_path_valid: "<user_id>/resume-<16 hex>.pdf", PDF only,
// max 5 MB, served exclusively to the owner via 60-second signed URLs.

export const RESUME_BUCKET = "resumes";
export const RESUME_MAX_BYTES = 5 * 1024 * 1024; // 5 MB (5,242,880 bytes)
export const RESUME_MIME = "application/pdf";
export const RESUME_ACCEPT = "application/pdf,.pdf";
export const RESUME_SIGNED_URL_TTL = 60; // seconds
export const RESUME_NAME_MAX = 120;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RESUME_FILE_PATTERN = /^resume-[0-9a-f]{16}\.pdf$/;

/**
 * Verify PDF magic bytes (`%PDF-`) from the file's header. Never trust the
 * browser's declared MIME type or extension alone.
 */
export function sniffPdf(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d    // -
  );
}

/** A fresh immutable storage path for a student's resume: "<user_id>/resume-<16 hex>.pdf". */
export function newResumePath(userId: string): string {
  const random = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  return `${userId.toLowerCase()}/resume-${random}.pdf`;
}

/** Strict ownership and path-shape check before signing or deleting a resume object. */
export function isOwnResumePath(userId: string, path: string | null | undefined): path is string {
  if (!path || !UUID_PATTERN.test(userId)) return false;
  const slash = path.indexOf("/");
  if (slash <= 0 || path.indexOf("/", slash + 1) !== -1) return false;
  const folder = path.slice(0, slash);
  const file = path.slice(slash + 1);
  return folder.toLowerCase() === userId.toLowerCase() && RESUME_FILE_PATTERN.test(file);
}

/**
 * Clean a user-supplied filename for safe plain-text display (strips path
 * separators and control characters, ensures `.pdf`, caps length).
 */
export function sanitizeResumeFilename(rawName: string | null | undefined): string {
  const base = (rawName ?? "")
    .split(/[/\\]/)
    .pop()
    ?.replace(/[\u0000-\u001f\u007f-\u009f]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!base) return "resume.pdf";

  const withoutExt = base.replace(/\.pdf$/i, "").trim();
  const stem = [...(withoutExt || "resume")].slice(0, RESUME_NAME_MAX - 4).join("").trim() || "resume";
  return `${stem}.pdf`;
}
