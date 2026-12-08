// Startup logos in Supabase Storage (bucket startup-logos, public). Rules are
// mirrored in supabase/migrations/*_v1_startup_logos_bucket.sql and the
// startups_logo_path_valid check constraint: "<startup id>/<name>.(png|jpg|webp)".

export const LOGO_BUCKET = "startup-logos";
export const LOGO_MAX_BYTES = 1024 * 1024; // 1 MB
export const LOGO_TYPES = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
} as const;
export type LogoType = keyof typeof LOGO_TYPES;
export const LOGO_ACCEPT = Object.keys(LOGO_TYPES).join(",");

/** The public URL of a stored logo, served from this project's own Storage. */
export function logoUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${base.replace(/\/+$/, "")}/storage/v1/object/public/${LOGO_BUCKET}/${encoded}`;
}

/**
 * The image type from a file's first bytes (its magic number), or null if it
 * isn't PNG, JPEG or WebP. Don't trust the browser's declared type: check this
 * on the server before uploading. SVG is never accepted.
 */
export function sniffLogoType(bytes: Uint8Array): LogoType | null {
  const b = bytes;
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) {
    return "image/png";
  }
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (
    b.length >= 12 &&
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && // "RIFF"
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50   // "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

/** A fresh storage path for a startup's logo: "<startup id>/logo-<random>.<ext>". */
export function newLogoPath(startupId: string, type: LogoType): string {
  const random = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  return `${startupId}/logo-${random}.${LOGO_TYPES[type]}`;
}
