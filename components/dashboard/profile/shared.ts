// Layout shared by the three profile forms (DESIGN.md §6.6).

/**
 * The form's column. A flex gap rather than space-y: the leading hidden
 * inputs would count as children under space-y and push the first section down.
 */
export const PROFILE_FORM = "flex w-full flex-col gap-8";

/** A switch row: label and line on the left, the switch at the right, under a hairline (never boxed). */
export const SWITCH_ROW = "flex items-center justify-between gap-4 border-t border-rule pt-4";

/** Content a switch reveals fades and rises 4px in (none with reduced motion). */
export const PROFILE_REVEAL =
  "duration-150 ease-out motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1";

/** The final Save row at rest. */
export const PROFILE_SAVE_ROW = "border-t border-rule pt-5";

/**
 * While there's something to save, the row sticks to the viewport's foot at
 * every width (the forms are long), spanning the frame's padding so nothing
 * shows at its sides: page paper below lg, the board frame from lg.
 */
export const PROFILE_SAVE_ROW_DIRTY =
  "sticky bottom-0 z-10 -mx-5 bg-paper px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:bg-paper-board";
