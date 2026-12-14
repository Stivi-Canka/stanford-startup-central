// Shared target IDs and smooth-scroll helper for the homepage landing
// introduction (#about). Used by the hero's scroll cue, plaza About sign,
// fallback About button, and the phone menu when opened on /.

export const ABOUT_SECTION_ID = "about";
export const ABOUT_HEADING_ID = "about-heading";

/**
 * Smoothly scrolls to the landing introduction (#about), respecting
 * prefers-reduced-motion, and optionally moves focus to #about's heading
 * without triggering a second jump.
 */
export function scrollToAbout({ focus = true }: { focus?: boolean } = {}): boolean {
  const section = document.getElementById(ABOUT_SECTION_ID);
  if (!section) return false;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  section.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  if (focus) {
    const heading = document.getElementById(ABOUT_HEADING_ID) ?? section;
    heading.focus({ preventScroll: true });
  }
  return true;
}
