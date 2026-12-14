# Stanford Startup Central design system

A founder publishes a startup and posts updates. Students and investors browse, follow and read. Anyone can open a public record. Start with the next action in that sequence. Give it a clear place on the page, then remove anything that competes with it.

## 1. Two surfaces

**Scene** is the halftone Stanford campus. Only the shared header, the homepage hero and a masthead title with brief context belong on it. Keep enough quiet sky behind each line to read it in both modes.

**Paper** holds all reading, editing, navigation panels and forms. It stays light: a white page ground, warm deeper stocks for folders and cards, flat ink and single hairlines. The paper of a work page extends from the horizon to the foot of the document. Only a single-task card, menu, dialog or record lifts above its surroundings.

Keep the campus dots, Doto readouts, letter folders, white dossier, four-segment stage track and solid gold Raising stamp. Gold is the only accent. Keep the project's student-led attribution visible. Avoid extra ornaments, promotional sections, glass, gradient panels and large rounded containers.

## 2. Page forms

Render one `PageForm` from `lib/page-form.ts`. Keep route layouts thin and preserve the transition structure in §8.

### 2.1 Home

Use `home` only on `/`. The scene occupies the first full viewport (`h-svh`, minimum `560px`) without pinning, dimming or scroll-jacking, and scrolls naturally into the landing introduction (§6.17). Position `SiteNav` `absolute inset-x-0 top-0` on `home` so it stays at `(0, 0)` over the sky and scrolls cleanly off-screen before the paper band arrives. Keep the heading, one short explanation, Browse startups, the applicable founder action and attribution together at lower left. At 360–639px, give the two actions equal room. Below 360px stack them. Include a quiet, WCAG AA scroll cue (`"More below"` with a stroke-1.5 chevron, clear of hero text and the plaza sign on desktop and 390px phones) that smoothly scrolls to `#about` (respecting `prefers-reduced-motion`). Enforce a minimum readable size (36×72 CSS px) for the plaza About sign in `components/skyline/layout.ts`; when the scene cannot fit it cleanly, omit the sign and provide a separate About touch target beside the credit. Give the interactive sign overlay a quiet pale-gold resting affordance, a pointer cursor and a crisp `"About"` label on hover and focus. On `/`, activating the plaza sign, fallback About button or phone-menu About item smoothly scrolls to `#about` (respecting reduced motion) and moves focus to `#about`'s heading. The hero measures its own bounds for sign clearance. Pause the hero `Skyline` WebGL loop via `IntersectionObserver` (never a scroll listener) once scrolled out of view and resume on re-entry (`data-paused="true" | "false"`). Leave the approved art and animation in `components/skyline/shaders.ts` intact.

### 2.2 Masthead

Use `MastheadPage` for the catalogue, dossier, dashboards, profile, Settings, Privacy and recovery pages. It passes the session-aware header into `MastheadFrame`. Client error boundaries use that frame with a minimal header so an error can render independently of session reads.

Align the title to the bottom of the band. Allow one specific, useful context line 8px below it: at most two explicit facts on the catalogue where every number says what it counts (e.g. `"N startups listed · M raising a round now"`), role-specific context on dashboards and profile (`"Founder · <Startup> · Listed"`, `"Student · <Affiliation>"`, `"Investor · <Firm or type>"`), `"Account, privacy and sign-in"` on Settings, and `"Draft · Updated <relative>"` on Privacy. Keep names, counts and contact details within their column. Put primary actions on paper. Default to one masthead h1. When the dossier owns the h1, set `titleAs="p"` and keep All startups in the band. The record in a dialog starts at h2.

### 2.3 Card

Use `CardPage` for authentication, confirmation, password recovery and onboarding. Choose a maximum width of 440px for a short form, 520px for a medium form or 640px for choices and multistep forms. Center one `CARD_SHEET` below the header. Allow vertical scrolling for short screens, errors and the software keyboard. Use 20px outer clearance and inner padding on phones. From 640px allow 40px vertical clearance and 32px inner padding. Put supporting links inside the card. The standalone global error document mirrors this treatment with self-contained styles.

### 2.4 Shared sky

Mount one fixed `Backdrop` in the root layout. Use `lib/sky-time.ts` for Stanford sunrise and sunset, the session toggle for a visit and `?time=day` or `?time=night` for review. Set the paper tint before paint with `lib/paper-tint.ts` and keep it synced via `PaperTint`.

Place the masthead skyline on the right, palms at the edges and their bases at `--mh`. Keep the tower and fronds legible at night. Use matching palette and lighting in the WebGL and 2D renderers. The card horizon sits at the viewport bottom. Pause obscured work, use `IntersectionObserver` for the masthead and keep the 2D still (`?backdrop=still`) and CSS gradient available.

## 3. Colour and contrast

### 3.1 Paper stocks

Use Tailwind surface names. RGB channels in `app/globals.css` switch on `html[data-sky]` and support alpha modifiers. Set light colour scheme on paper, including menus and dialogs opened over the sky.

The page ground is white by day and a barely warm white at night. Because the record and inputs share that white, figure and ground come from edges and depth rather than tone: folders keep `rule-strong` edges and a box-shadow on their back panel, the dossier sheet keeps a full `rule` ring with `shadow-sheet` (frameless on phones, where it meets the masthead), and inputs keep their `field` border.

| Token | Day | Night | Purpose |
| --- | --- | --- | --- |
| `paper` | #FFFFFF | #FAF8F4 | Page ground |
| `paper-board` | #F7F6F2 | #F2EFE8 | Cards, folder cover and menu stock |
| `paper-back` | #E9E6DF | #E3DED4 | Folder back, recessed or pressed surface |
| `paper-sheet` | #FFFFFF | #FFFDFA | Dossier, input and exposed sheet |
| `paper-wash` | #F6F5F1 | #F4F1EA | Quiet states and hover |

### 3.2 Ink and rules

Set fixed values in `tailwind.config.ts`. CSS consumers use the corresponding theme aliases in `app/globals.css`. Use opaque ink on paper. Reserve translucent rules for decoration.

| Token | Value | Use |
| --- | --- | --- |
| `ink` | #1C1B19 | Titles, reading, primary buttons, selected values |
| `ink-hover` / `ink-pressed` | #33312D / #0E0D0C | Filled control feedback |
| `ink-2` | #48453F | Supporting prose, labels and secondary actions |
| `ink-3` | #605B53 | Dates, counts and hints |
| `field` | #767167 | Required control boundaries |
| `rule-strong` / `rule` | #B2ADA2 / #CFCBC2 | Paper edges and dividers |

### 3.3 Accent and status

Use `gold` (#D6AF4D) for the Raising fill, the selected Raising filter and small marks. Set the lettering in ink. Use `gold-ink` (#7A5A12) for focus, text or strokes on paper. Reserve `danger` (#A3301E) for errors or destructive controls and `ok` (#3D6B3A) for confirmations. Always pair status colour with a word, icon or geometric change.

Check 4.5∶1 for ordinary text, 3∶1 for large text, interactive edges and focus. On the darkest stock, night `paper-back`, opaque `ink-3` gives 5.02∶1, `gold-ink` 4.75∶1, `ok` 4.66∶1 and `field` 3.62∶1. On the white ground `ink-3` gives 6.73∶1 and `field` 4.85∶1. Ink on gold gives 8.28∶1. Check composited states separately.

### 3.4 Sky

Use light paper text and a local shadow over dots. Use `FOCUS_SCENE` (#E8C062) for focus on sky. Invert primary actions to a light sheet with ink text. Match the CSS stand-in to the renderer to avoid a flash while it starts.

## 4. Typography

Load faces once in `lib/fonts.ts`. Use named steps in `components/paper/tokens.ts`. Set Doto to 700 with ROND 100. Restrict it to page titles and large numbers. Schibsted Grotesk carries the reading order. IBM Plex Mono identifies fields, dates, counts and short status labels.

### 4.1 Type scale

Sizes and line heights are CSS pixels. Three entries follow the phone, tablet and desktop breakpoints in §5. Two entries change at 640px.

| Role | Size / line height | Weight |
| --- | --- | --- |
| Home title | 40, 56, 64 at 0.95 | Doto 700 |
| `MASTHEAD_TITLE` | 36, 52, 64 at 0.95 | Doto 700 |
| `BIG_NUMBER` | 32, 40 at 1 | Doto 700, tabular |
| `H1` on paper | 30/34, 36/40 | 700 |
| `CARD_TITLE` | 26/32, 30/34 | 700 |
| `H2` | 22/28, 24/30 | 650 |
| `H3` and `LEDE` | 18/24 and 18/28 | 600 and 400 |
| `BODY` | 16/26 | 400 |
| `UI` and `SMALL` | 15/22 and 14/20 | 400, actions 600 |
| `LABEL` and `META` | 12/16 | Mono 500 and 400 |
| Masthead context | 13/20, compact counts 12/20 on phones | Mono 400 |
| Stamps | 11/16 | Mono 500–600 |

Use the token tracking on headings, balance short titles and keep long prose around 60–66 characters per line. Use tabular figures for changing counts. Wrap user text and URLs inside their column.

## 5. Layout and depth

### 5.1 Responsive grid

Use `CONTAINER`, `HEADER_ROW`, `GRID_12` and `SECTION_RHYTHM` in `lib/layout.ts`. The inner width caps at 1200px. At 1440px the content edges sit at 120px and 1320px. Keep `MASTHEAD_HEIGHT` and CSS `--mh` identical. The band includes a 64px header.

| Dimension | Below 640px | 640–1023px | 1024px and up |
| --- | ---: | ---: | ---: |
| Columns | 4 | 8 | 12 |
| Outer padding | 20 | 32 | 48 |
| Grid gap | 16 | 24 | 32 |
| Masthead height | 176 | 240 | 280 |
| Masthead bottom inset | 16 | 28 | 32 |
| Paper top inset | 24 | 32 | 40 |
| Section spacing | 32 | 40 | 48 |

Use a 4px base. Use 4–8px between a label and its value, 8–12px within control rows, 16–24px within sections and the section scale between groups. Use optical adjustments only for alignment or target area. Give each column one reading edge. Let short pages fill the viewport and keep the footer at the bottom.

### 5.2 Material

Use 1px rules, `rounded-paper` (2px) on stock and `rounded-control` (6px) on controls. Keep board panels flat with a hairline. Use `shadow-card` over the sky, `shadow-sheet` for a record or dialog, `shadow-menu` for menus and toasts and `shadow-scene` on the About panel. The folder's shadow is a box-shadow on its back panel, never a filter on the whole folder, so the hover lift and edge colours don't redraw it. Reserve circles and pill shapes for indicators, switches and identity marks.

## 6. Components and states

Use `components/paper/` and combine classes with `cn()`. Change shared behaviour at its source. Prefer semantic links for destinations and buttons for actions.

### 6.1 Header and menus

Hold the desktop account slot at the width of Dashboard plus the account button while the session streams. Size it with inert, hidden copies using the same styles. Keep Browse startups stationary. Mark the active destination with colour and font weight only (never a gold or ink underline): `paper-board` semibold over muted `paper-board/75` on the sky, and `ink` semibold over `ink-2` on paper menus and the account dropdown, keeping WCAG AA contrast in both day and night. Below 768px use the full-screen paper menu. Make Escape, dismissal and focus return work in every menu.

### 6.2 Actions

Use `Button` or `buttonClass`. Give each independent task one primary action. Use filled ink for submit, an outlined secondary for alternatives, quiet for local utility actions and danger for destructive choices. Use 40px default, 36px small, 32px compact and 40px square icon buttons. Expand targets to 44px on coarse pointers. Keep a loading control in place, disable repeat submission and expose busy state. A disabled action loses the fill and gains a dashed edge.

### 6.3 Inputs and choices

- Use `Field` with a visible label, a white input, one field border, a linked hint or error and an optional counter. Use 16px input text on phones and 15px from 640px. Keep autocomplete and the correct input type. Share `PasswordInput` and its named eye button everywhere.
- Use `RoleChoice` for sign-up, first visit and Settings. Keep the order Student, Founder, Investor. Use `ChoiceList` with native radios, an empty circle and a checked indicator. Stack on phones and use three columns when space allows.
- Use `ChipGroup` for multiple selections. Keep a native checkbox, visible legend or equivalent group title, check mark and selection count where limited. Disable unchosen options at the limit. Exclude unavailable choices from submissions.
- Keep switch state in words. Let file names truncate within their own space and wrap file actions as a group. Explain accepted formats, size and privacy beside the upload.
- Present errors in reading order. Keep browser input semantics, use inline messages in place of validation bubbles and focus the first enabled invalid input. Connect descriptions with `aria-describedby`, mark invalid controls and preserve typed values on recoverable failures. Keep server validation.

### 6.4 Feedback

Show feedback clearly and clear stale outcomes immediately when the user edits an input. Use the shared `SaveRow` for profile, Settings and editor forms: display `"Unsaved changes"` when dirty, `"Saving…"` with busy state while pending (preventing double submit), `"Saved"` when synced, and an inline error with an explicit Retry action on failure, paired with `beforeunload` protection for unsaved edits. Use `FileUpload` for upload progress and retry, and a live status for changing content. Keep one `ToastProvider` (`useToast()`) for crisp paper toasts on saves, follow toggles (`"Following <name>"` / `"Removed from Following"`), link copies (`"Link copied"`), and recoverable errors with a Retry action. Give actionable errors a recovery path and keep internal error details out of copy.

### 6.5 Onboarding

Use one card, a live “Step n of m” readout and one segment per step. Name each step once below its segment. Use the heading for the task. Retain accessible names, `aria-current="step"` and navigation to completed steps. Keep Back and Continue in the same order throughout.

### 6.6 Dashboards and profile

Use `DashboardWorkspace`. On desktop give eight columns to the task and four to the sticky profile summary, preview or completeness meter. Stack the summary after the main work on smaller screens. Mark the active tab with an ink underline. Keep Following and Feed together for students and investors. Use the same profile opening heading and private context for every role. Align the desktop form and summary using 20px insets.

### 6.7 Founder editor

Follow the dossier reading order. Keep the preview non-interactive and use the catalogue folder component. Put Save and Discard in the final record row, inside its edges and in normal document flow. Keep unsaved-change protection and separate logo, listing and update controls. Make it clear which details appear publicly.

### 6.8 Settings and first visit

Use four columns for section headings and eight for controls on desktop. Stack on smaller screens. Separate independent forms with rules. Use the shared `SaveRow` consistently across Settings and profile forms: clear stale saved messages, errors and prompts immediately on input change, highlight the save action as primary when dirty, keep controls synced to the saved baseline, preserve role-specific answers on a switch, refresh shell context after saves and link to onboarding for an incomplete profile.

### 6.9 Catalogue

Keep search and the applicable add or manage action on the first row. On phones and tablets place Sector, Stage and Raising together underneath. Use compact visible labels on phones and keep the full control name accessible. Keep filters shareable in the URL. Do not duplicate the unfiltered startup count above the folders (it already sits in the masthead context); show a count (`"Showing X of Y"`) and Clear filters on the results bar only when filters are active or results are paginated, keeping Sort right-aligned. Reset returns focus to search. Show more preserves the current list and moves focus to the first added folder.

Use one, two or three folder columns at the standard breakpoints, with 32px column and 40px row gaps. Keep the letter tab, back stock, exposed white sheet and cover. Give the name tab at least 32px height and print the name as the folder's heading (h2 in the catalogue). Use a 72px mark over the logo wash (§6.11), a 16px one-liner and a baseline of stage and sectors below a rule, with `"Updated <relative>"` via `RelativeTime` on its own line under it (deterministic UTC absolute date on SSR, live relative date after mount, exact absolute date in the `title` tooltip on hover), so every folder in a row keeps the same baseline. Make the full folder a single link. While the catalogue is sparse, `InviteFolder` can hold an open slot: a dashed folder with a "Your startup" tab, one line and a secondary link.

### 6.10 Dossier

Center the sheet at a maximum of 880px. Use 20px horizontal padding on phones, then 40px and 48px. At phone width the direct sheet meets the masthead and the dialog fills the screen. Keep actions, prose, records and updates aligned to the logo edge; a quiet first action pulls its padding back so its icon starts there. Put the Raising label beside the name (the record then keeps a Raising row only for "Not raising"). Set every record value in one face, 15/22 regular ink. Give each update `id="update-<id>"` so it can be linked, and render update dates and the closing `"Added"` / `"Updated"` line with `RelativeTime` (exact absolute date on hover). On phones with a share sheet, Copy link becomes Share; copying confirms with a `"Link copied"` toast. Offer a quiet desktop `"Print"` action at the trailing edge of the action bar for one-page PDF export (§6.15). Allow long links and stage labels to wrap. Use the same record for a direct URL and an intercepted folder. Reserve room for Close and use a labelled dialog that returns focus to the folder.

### 6.11 Identity marks

Use `StartupMark` with the supplied logo or the halftone emblem. The logo sits crisp in a plain white 2px tile with a `rule` ring and a hairline shadow; no blurred copy behind it. Mark it `decorative` (empty alt) wherever the name is printed beside it, and `preload` only the logos in view on arrival (the first catalogue row, the dossier).

`LogoWash` lays the same mark softly across the top left of a folder cover and, quieter, the dossier's head. A logo becomes one decorative image from the same URL and `sizes` as the tile (one request), enlarged from the left edge, blurred into colour (22px, saturate 1.6) at about 62% opacity (40% in the dossier, and none on phones, where the frameless dossier meets the masthead). A startup without a logo gets no wash: its emblem stands alone. One CSS mask: left to right, about half by 30% and gone by 78%, intersected with a downward fade so the wash never sits under the one-liner. No script, no blend modes (multiply muddied colours on the warm night stock). The share image (`app/startups/[slug]/opengraph-image.tsx`) has no wash, because its renderer can't blur. List rows keep the plain tile. Use `StageTrack` with four segments and an explicit stage name. Fill through the current stage. Omit unknown values. Use solid gold `RaisingLabel` with ink type. Use a quiet paper tag for other statuses. In forced colours the track draws its segments in system colours and the Raising label gains an edge.

### 6.12 Waiting, empty and error states

Reserve the exact final geometry in each skeleton (zero layout shift). Use the halftone dot-matrix `Skeleton` primitives (`radial-gradient` dots tinted in `ink-3` over `rule`, with a gentle opacity pulse disabled under `prefers-reduced-motion: reduce`). Keep decorative placeholders silent inside a single labelled `role="status"` wrapper. For no results use the full available width, a small dashed folder, a short explanation and one Clear filters action. Distinguish an empty catalogue, an empty personal list, a missing record and a fetch failure. Offer the next useful action in each case. Prefer retry for transient errors and Browse startups for a lost route.

### 6.13 Dialogs and About

Use a labelled modal with a visible close control over a uniform plain ink scrim (`rgb(14 13 12 / 0.48)`, no blur) across all dialogs (`PaperDialog`, `AboutDialog` and `CommandPalette`). Keep focus inside, lock background scrolling, allow Escape and restore focus on close. On `/`, the plaza sign, fallback About button and phone-menu About item scroll directly to the inline `#about` introduction (§6.17); on all other routes the phone menu opens `AboutDialog` with the same explanation of the project, its audiences and its student-led status.

### 6.14 Privacy and footer

Keep Privacy readable in one prose column. Use a linked index beside it on desktop and a disclosure above it on smaller screens. Preserve policy wording and draft notices unless the owner supplies new text. Leave 48px before the footer rule on phones and 64px on larger screens. Include the disclaimer and Privacy link on paper.

### 6.15 Dossier print styles

`@media print` formats any startup dossier (from either `/startups/[slug]` or the intercepted overlay dialog) as a clean, ink-on-white investor-forwardable one-pager. Hide the site header, sky backdrop, masthead band, interactive action controls, decorative logo wash, toasts, command palette, related startups and footer. Surface Website and Demo hosts as rows in the two-column record grid, preserve the crisp mark, name, gold Raising stamp, one-liner, description, founders and recent updates with `break-inside: avoid` on rows and updates, and include a quiet site attribution at the foot.

### 6.16 Command palette

Mount `CommandPalette` once in `app/layout.tsx` (without wrapping page `<ViewTransition>` trees). Open and toggle it with `Cmd+K` or `Ctrl+K`; strictly ignore `/` so the catalogue search shortcut stays undisturbed. Render it as a native modal `<dialog>` over the standard ink scrim with paper-sheet styling, live listed-startup search backed by cookie-free `/api/search`, direct jumps to primary pages (Home, Browse startups, Dashboard, Profile, Settings, Privacy), full keyboard navigation (`↑`/`↓`/`Home`/`End`/`Enter`/`Esc`), route prefetching on hover and highlight, and reduced-motion fade transitions.

### 6.17 Landing introduction

Below the full-screen hero on `/`, continue seamlessly out of the scene's exact bottom ground (`--hero-ground`: `#05060c` in golden hour, `#04060b` at night, paired with a soft 32px bottom feather on the hero) so there is zero horizontal seam in WebGL, 2D still or CSS fallback. Keep the entire landing page concise (at most ~2 screens on 1440×900 desktop).

- **Main Quad plaques (`#about`)**: over a quiet 5px (4px phone) halftone paving field, open with a single verified sentence on the 1896 Main Quad bronze class plaque tradition at AA+ contrast, followed by six flush dot-matrix plaques (text only, no company logos): five verified Stanford-founded companies (`1939 Hewlett-Packard`, `1984 Cisco`, `1994 Yahoo!`, `1997 Netflix`, `1998 Google`) and a sixth dashed-gold unfinished `"20__"` plaque linking to `/startups` with a blinking dot-matrix cursor (static under `prefers-reduced-motion: reduce`).
- **Baseline & `$2.7T` dot-matrix readout**: directly beneath the plaques on the 12-column grid, pair `"The next one might already be in the catalogue."` (8 columns) with a compact 26×7 halftone dot-matrix `$2.7T` readout (4 columns, aligned with the paper stat rail below). The readout illuminates dot-by-dot via `IntersectionObserver` when scrolled into view (`data-readout-state="waiting" | "lit"`) and renders immediately lit with no animation under `prefers-reduced-motion: reduce`, accompanied by the verified 2012 Eesley & Miller Stanford School of Engineering caption and an AA+ `#E8C062` link to the Stanford Engineering report.
- **Halftone dither to Paper**: step from the dark plaza ground onto `bg-paper` via a crisp 3-row halftone dot-dither band (zero blurry gradients).
- **Stanford Founders Club block**: on `bg-paper`, use the 12-column grid (8-column prose + 4-column hairline Doto stat rail for `53` Spring 2026 Demo Day startups and `150+` investment firms registered for a recent Demo Day). Use plain, warm prose with zero buzzwords, zero stock icons and zero emoji, followed by the three actions (`Browse startups`, `Add your startup`, `Join as a student or investor`) and the paper footer hairline with the mandatory student-led disclaimer and `Privacy` link.

## 7. Accessibility and copy

- Use one descriptive h1, ordered headings, labelled landmarks and native controls. Keep keyboard order consistent with reading order. Give icons an accessible name through the control and hide decorative graphics. Use Lucide at stroke 1.5.
- Use `FOCUS`, `FOCUS_WITHIN` or `FOCUS_SCENE` for a 2px solid outline offset by 2px. Keep `[outline-style:solid]` because tailwind-merge drops bare `outline`. Keep focus visible through loading, validation, opening, dismissal and history navigation.
- Use sentence case and plain verbs. Name the action and its object. Avoid uppercase eyebrows, decorative emoji and arrows on calls to action. Reserve middle-dot (`·`) separators for compact masthead context lines (at most two to three explicit facts where every number says what it counts); use real spacing or lists elsewhere. Render dates with `RelativeTime` (deterministic UTC absolute date on SSR, relative date after mount, exact absolute date on hover).
- Render user content as plain text. Keep private information separate from public records. Normalize web and LinkedIn URLs cleanly to `https://`, preserve stricter field rules and use `rel="noopener noreferrer nofollow ugc"` on user links. Require at least 8 characters for passwords with a clear strength hint.

## 8. Motion and View Transitions

Use 120ms ease-out for colour and border changes. For movement use `--ease-out` (0.2, 0.7, 0.2, 1) on entry and `--ease-in` (0.4, 0, 1, 1) on exit. Lift the folder insert 5px over 200ms on hover or keyboard focus. Keep menu motion small. A sheet enters from below and leaves downward. The About panel unfolds from its trigger.

Return a fragment with top-level named React `ViewTransition` elements. Keep wrapping DOM out of route layouts and above these elements. Leave `:root` uncaptured so the sky stays live. Place paper at layer 1, scene at 2, content at 3 and the shared `site-header` at 10. Disable automatic group geometry interpolation.

| Form | Groups alongside site-header |
| --- | --- |
| Home | `scene`, `home-copy` |
| Masthead | `masthead-text`, `paper`, `page-content` |
| Card | `card` |

`PageForm` sets `html[data-form]` in a layout effect. During an active transition it sets `data-vt-from` and `data-vt` for the rules in `app/globals.css`. Keep the horizon synchronized with the moving paper over roughly 460ms. History navigation without an active transition sets the final pose immediately.

| Pair | Approximate duration | Movement |
| --- | ---: | --- |
| home-masthead | 500ms | Lower the copy, clip the scene upward with the paper, then reveal the title and content |
| masthead-home | 500ms | Fade the text, lower the paper and expand the scene before the hero appears |
| masthead-masthead | 240ms | Crossfade title and content in place over steady paper |
| masthead-card | 460ms | Lower the paper and raise the card 16px |
| card-masthead | 480ms | Lower the card 8px, raise the paper, then reveal the title and content |
| home-card | 460ms | Dissolve the scene and raise the card |
| card-home | 500ms | Lower the card and restore the scene before the copy |
| card-card | 240ms | Crossfade at natural height without stretching |

For reduced motion, disable page transitions, animated sky motion, sliding, spinning and insert lift. Keep simple feedback such as a border change or a short opacity fade. Support immediate navigation without the View Transitions API.

## 9. Review before release

Compare the same pages and states side by side at 390×844 day and 1440×900 night, plus representative 768px layouts. Check keyboard and touch, streamed geometry, long content, reduced motion, loading, empty and failure states. Inspect the console and horizontal overflow. Exercise direct and intercepted dossier navigation, including Back, Forward and Escape.

Use headless Playwright only. Exercise each private role with confirmed disposable accounts. Keep production records untouched and remove test storage before deleting test users. Report any gaps in coverage. Run `npx tsc --noEmit`, `npm run lint` and `npm run build` before shipping.
