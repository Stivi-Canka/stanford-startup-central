// Rules shared by the add-startup form and its Server Action.
// Keep them in step with the check constraints on public.startups.

export const ONE_LINER_MAX = 140;

// Same pattern as the startups_website_url check constraint.
const WEB_URL = /^https?:\/\/[^\s/?#]+\.[^\s/?#]+\S*$/i;

export function isWebUrl(value: string) {
  return WEB_URL.test(value) && URL.canParse(value);
}

/** Length as Postgres char_length() counts it (code points, not UTF-16 units). */
export function charLength(value: string) {
  return [...value].length;
}
