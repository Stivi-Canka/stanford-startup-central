// Shared HTTPS and LinkedIn URL normalization & validation helpers used across
// all client forms and Server Actions. Normalized valid URLs are guaranteed to
// satisfy the database CHECK constraints (https://, <= 2048 code points, no
// control characters, valid host).

export const URL_MAX = 2048;

export const URL_HINT = "We add https:// automatically.";
export const LINKEDIN_HINT = "e.g. linkedin.com/in/your-name — we add https:// automatically.";
export const GITHUB_HINT = "e.g. github.com/your-handle — we add https:// automatically.";

const HTTPS_URL = /^https:\/\/[^\s/?#]+\.[^\s/?#]+\S*$/i;
const LINKEDIN_URL = /^https:\/\/([a-z0-9-]+\.)*linkedin\.com\/\S+$/i;
const GITHUB_URL = /^https:\/\/([a-z0-9-]+\.)*github\.com\/\S+$/i;
const HTTP_OR_HTTPS_PREFIX = /^https?:\/\//i;
const ANY_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

function codePointLength(value: string): number {
  return [...value].length;
}

function hasControlChars(value: string): boolean {
  return [...value].some((ch) => {
    const code = ch.codePointAt(0) ?? 0;
    return code < 0x20 || (code >= 0x7f && code <= 0x9f);
  });
}

/** Build an https:// candidate from trimmed input without mangling disallowed schemes. */
function toHttpsCandidate(trimmed: string): string | null {
  if (!trimmed || /\s/.test(trimmed) || hasControlChars(trimmed)) return null;
  if (HTTP_OR_HTTPS_PREFIX.test(trimmed)) {
    return `https://${trimmed.replace(HTTP_OR_HTTPS_PREFIX, "")}`;
  }
  // Never rewrite disallowed schemes (javascript:, mailto:, ftp:, data:, etc.) or protocol-relative URLs.
  if (ANY_SCHEME.test(trimmed) || trimmed.startsWith("//")) {
    return null;
  }
  return `https://${trimmed}`;
}

/** Strict HTTPS-only URL validator matching SQL CHECK constraints and rejecting localhost/userinfo. */
export function isHttpsUrl(value: string): boolean {
  if (!value || codePointLength(value) > URL_MAX || hasControlChars(value)) return false;
  if (!HTTPS_URL.test(value) || /^https:\/\/[^/?#]*\\/i.test(value) || !URL.canParse(value)) return false;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || host === "localhost" || host.endsWith(".localhost")) return false;
    if (!host.includes(".") || host.startsWith(".") || host.endsWith(".") || host.includes("..")) return false;
    return true;
  } catch {
    return false;
  }
}

/** Strict HTTPS LinkedIn URL validator (linkedin.com or *.linkedin.com with a non-empty path). */
export function isLinkedInUrl(value: string): boolean {
  if (!isHttpsUrl(value) || !LINKEDIN_URL.test(value)) return false;
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.toLowerCase();
    const isLinkedInHost = host === "linkedin.com" || host.endsWith(".linkedin.com");
    const path = parsed.pathname.replace(/^\/+|\/+$/g, "");
    return isLinkedInHost && path.length > 0;
  } catch {
    return false;
  }
}

/**
 * Normalize an optional website/demo URL to https:// when valid.
 * - Trims outer whitespace; empty -> "".
 * - Upgrades http:// (case-insensitive) to https://.
 * - Prepends https:// to bare domains (example.com, www.example.com/demo).
 * - Leaves disallowed schemes (javascript:, mailto:, ftp:, data:) and invalid
 *   inputs unmangled so callers can display an inline validation error.
 */
export function normalizeHttpsUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const candidate = toHttpsCandidate(trimmed);
  return candidate && isHttpsUrl(candidate) ? candidate : trimmed;
}

/**
 * Normalize an optional LinkedIn profile URL to https:// when valid.
 * Preserves linkedin.com host + non-empty path validation.
 */
export function normalizeLinkedInUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const candidate = toHttpsCandidate(trimmed);
  return candidate && isLinkedInUrl(candidate) ? candidate : trimmed;
}

/** Validate an optional HTTPS URL (after normalization) and return a friendly inline error or null. */
export function httpsUrlProblem(raw: string, label = "website address"): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = toHttpsCandidate(trimmed);
  if (candidate && codePointLength(candidate) > URL_MAX) {
    return `Keep the link under ${URL_MAX.toLocaleString("en-US")} characters.`;
  }
  const normalized = normalizeHttpsUrl(trimmed);
  if (codePointLength(normalized) > URL_MAX) {
    return `Keep the link under ${URL_MAX.toLocaleString("en-US")} characters.`;
  }
  if (!isHttpsUrl(normalized)) {
    return `Enter a valid ${label}, like example.com.`;
  }
  return null;
}

/** Strict HTTPS GitHub URL validator (github.com or *.github.com with a non-empty path). */
export function isGitHubUrl(value: string): boolean {
  if (!isHttpsUrl(value) || !GITHUB_URL.test(value)) return false;
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.toLowerCase();
    const isGitHubHost = host === "github.com" || host.endsWith(".github.com");
    const path = parsed.pathname.replace(/^\/+|\/+$/g, "");
    return isGitHubHost && path.length > 0;
  } catch {
    return false;
  }
}

/**
 * Normalize an optional GitHub profile URL to https:// when valid.
 */
export function normalizeGitHubUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const candidate = toHttpsCandidate(trimmed);
  return candidate && isGitHubUrl(candidate) ? candidate : trimmed;
}

/** Validate an optional GitHub URL (after normalization) and return a friendly inline error or null. */
export function githubUrlProblem(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = toHttpsCandidate(trimmed);
  if (candidate && codePointLength(candidate) > URL_MAX) {
    return `Keep the GitHub URL under ${URL_MAX.toLocaleString("en-US")} characters.`;
  }
  const normalized = normalizeGitHubUrl(trimmed);
  if (codePointLength(normalized) > URL_MAX) {
    return `Keep the GitHub URL under ${URL_MAX.toLocaleString("en-US")} characters.`;
  }
  if (!isGitHubUrl(normalized)) {
    return "Enter a valid GitHub URL, like github.com/your-handle.";
  }
  return null;
}

/** Validate an optional LinkedIn URL (after normalization) and return a friendly inline error or null. */
export function linkedInUrlProblem(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = toHttpsCandidate(trimmed);
  if (candidate && codePointLength(candidate) > URL_MAX) {
    return `Keep the LinkedIn URL under ${URL_MAX.toLocaleString("en-US")} characters.`;
  }
  const normalized = normalizeLinkedInUrl(trimmed);
  if (codePointLength(normalized) > URL_MAX) {
    return `Keep the LinkedIn URL under ${URL_MAX.toLocaleString("en-US")} characters.`;
  }
  if (!isLinkedInUrl(normalized)) {
    return "Enter a valid LinkedIn URL, like linkedin.com/in/your-name.";
  }
  return null;
}
