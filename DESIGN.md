# Stanford Startup Central design system

A founder publishes a startup and posts updates. Students and investors browse, follow and read. Anyone can open a public record. Start with the next action in that sequence. Give it a clear place on the page, then remove anything that competes with it.

## 1. Two surfaces

**Scene** is the halftone Stanford campus. Only the shared header, the homepage hero and a masthead title with brief context belong on it. Keep enough quiet sky behind each line to read it in both modes.

**Paper** holds all reading, editing, navigation panels and forms. It stays light: a white page ground, warm deeper stocks for folders and cards, flat ink and single hairlines. The paper of a work page extends from the horizon to the foot of the document. Only a single-task card, menu, dialog or record lifts above its surroundings.

Keep the campus dots, Doto readouts, letter folders, white dossier, four-segment stage track and solid gold Raising stamp. Gold is the only accent. Keep the project's student-led attribution visible. Avoid extra ornaments, promotional sections, glass, gradient panels and large rounded containers.

## 2. Page forms

Render one `PageForm` from `lib/page-form.ts`. Keep route layouts thin and preserve the transition structure in §8.

### 2.1 Home

Use `home` only on `/`. The scene fills the first screen edge to edge (`h-svh`, minimum `560px`) without pinning, dimming or scroll-jacking. Its lower part fades into `--hero-ground` (a linear gradient that starts 180px above the measured copy block), so the title, tagline, Browse startups, the applicable founder action and the student-led line sit on the art with no dead band before the next section. Set them at the lower left of the shared `CONTAINER`, so the hero copy's left edge is the left edge of every section below it. At 360–639px, give the two actions equal room; below 360px stack them. The scroll cue is a dotted track with one gold dot running down it three times, then still, at the container's right edge on desktop: a link to `#about` (it works without JavaScript; with it, it scrolls smoothly), named "Scroll to the companies" with no visible text. The scene's edge palms stand just outside the frame so only their crowns show, and the plaza About sign is left out of the landing scene (it read as a stray glyph beside the title); the hero shows a small About link beside the student-led line instead, which scrolls to `#about` and moves focus to its heading. Pause the hero `Skyline` WebGL loop via `IntersectionObserver` once scrolled out of view. Hide the fixed shared `Backdrop` (`[data-backdrop-wrap]`) while resting on `home` (keeping it visible during active View Transitions so form glides stay live), and switch the root background to `var(--paper)` via `html[data-form="home"][data-home-paper="true"]` whenever the bottom Paper section is in view so overscroll and mobile dynamic toolbars never reveal dark sky below the footer. Leave the rest of the approved art and animation in `components/skyline/` intact.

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

Use `gold` (#D6AF4D) for the Raising fill, the selected Raising filter and small marks (the unread count on the header bell and the unread dot in Notifications). Set the lettering in ink. Use `gold-ink` (#7A5A12) for focus, text or strokes on paper. Reserve `danger` (#A3301E) for errors or destructive controls and `ok` (#3D6B3A) for confirmations. Always pair status colour with a word, icon or geometric change.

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

Hold the desktop account slot at the width of Dashboard, the notification bell and the account button while the session streams. The bell is a quiet 40px icon link on the sky with a small gold count (ink lettering, `99+` cap) and an accessible name that says the unread count; the phone menu lists Notifications with the count. Size it with inert, hidden copies using the same styles. Keep Browse startups stationary. Mark the active destination with colour and font weight only (never a gold or ink underline): `paper-board` semibold over muted `paper-board/75` on the sky, and `ink` semibold over `ink-2` on paper menus and the account dropdown, keeping WCAG AA contrast in both day and night. When an account holds multiple roles (Student, Founder, Investor), show a compact mode switcher inside the account menu and phone menu so switching dashboards takes one click, plus a link to add another role. Below 768px use the full-screen paper menu. Make Escape, dismissal and focus return work in every menu.

### 6.2 Actions

Use `Button` or `buttonClass`. Give each independent task one primary action. Use filled ink for submit, an outlined secondary for alternatives, quiet for local utility actions and danger for destructive choices. Use 40px default, 36px small, 32px compact and 40px square icon buttons. Expand targets to 44px on coarse pointers. Keep a loading control in place, disable repeat submission and expose busy state. A disabled action loses the fill and gains a dashed edge.

### 6.3 Inputs and choices

- Use `Field` with a visible label, a white input, one field border, a linked hint or error and an optional counter. Use 16px input text on phones and 15px from 640px. Keep autocomplete and the correct input type. Share `PasswordInput` and its named eye button everywhere.
- Use `RoleChoice` for sign-up, first visit and Settings. Keep the order Student, Founder, Investor. Use `ChoiceList` with native radios, an empty circle and a checked indicator. Stack on phones and use three columns when space allows.
- Use `ChipGroup` for multiple selections. Keep a native checkbox, visible legend or equivalent group title, check mark and selection count where limited. Disable unchosen options at the limit. Exclude unavailable choices from submissions.
- Use `TagInput` for freeform short tags (such as up to 10 student skills): white input border (`field`), `paper-board` removable tags with `X` icon, Enter or comma to add, Backspace to remove, mono `n / max` counter and inline limit/format feedback.
- Keep switch state in words. Let file names truncate within their own space and wrap file actions as a group. Explain accepted formats, size and privacy beside the upload.
- Present errors in reading order. Keep browser input semantics, use inline messages in place of validation bubbles and focus the first enabled invalid input. Connect descriptions with `aria-describedby`, mark invalid controls and preserve typed values on recoverable failures. Keep server validation.

### 6.4 Feedback

Show feedback clearly and clear stale outcomes immediately when the user edits an input. Use the shared `SaveRow` for profile, Settings and editor forms: display `"Unsaved changes"` when dirty, `"Saving…"` with busy state while pending (preventing double submit), `"Saved"` when synced, and an inline error with an explicit Retry action on failure, paired with `beforeunload` protection for unsaved edits. Use `FileUpload` for upload progress and retry, and a live status for changing content. Keep one `ToastProvider` (`useToast()`) for crisp paper toasts on saves, follow toggles (`"Following <name>"` / `"Removed from Following"`), link copies (`"Link copied"`), and recoverable errors with a Retry action. Give actionable errors a recovery path and keep internal error details out of copy.

### 6.5 Onboarding

Use one card, a live “Step n of m” readout and one segment per step. Name each step once below its segment. Use the heading for the task. Retain accessible names, `aria-current="step"` and navigation to completed steps. Keep Back and Continue in the same order throughout.

### 6.6 Dashboards and profile

Use `DashboardWorkspace`. On desktop give eight columns to the task and four to the sticky profile summary, preview or completeness meter. Stack the summary after the main work on smaller screens. Mark the active tab with an ink underline. Students get Following, Feed, Opportunities and Matches; investors get Following, Feed and Discover; founders get Startup, Updates, Team, Roles and Inbox (count: pending intros plus new applications). Recommendations always carry one mono gold-ink reason line ("Matches: AI, Seed"). Matching cards show the person's summary, the reason, and Interested / Not now; emails appear only under "Your matches" after both said yes. Application cards in the Inbox use a four-step status group (New, Reviewing, Contacted, Not a fit) with the current step filled in ink; the applicant's email appears only once Contacted. Inbox cards show the requester's summary (name, Verified badge, role-specific rows, their note, a shared resume download), Accept and Not now, and quiet Block and Report; contact emails appear only in an `Intro accepted` panel after acceptance. Investors' private notes are a collapsed `details` panel (stage select, notes, Save) under each followed folder and on the dossier. Show the follower count only as a number in the founder's summary card. Use the same profile opening heading and private context for every role; show a completeness `Meter` for each role (Student, Founder, Investor) whose checklist items jump directly to and focus the target field on `/dashboard/profile`. Clearly label private-only fields (resume and work authorization) and enforce student visibility (`Private` vs. `Visible to Stanford-Verified Founders`) in database RLS as well as copy. Align the desktop form and summary using 20px insets.

### 6.7 Founder editor

Follow the dossier reading order. Keep the preview non-interactive and use the catalogue folder component. Put Save and Discard in the final record row, inside its edges and in normal document flow. Keep unsaved-change protection and separate logo, listing and update controls. Make it clear which details appear publicly.

### 6.8 Settings and first visit

Use four columns for section headings and eight for controls on desktop. Stack on smaller screens. Separate independent forms with rules. Under "Your roles", display Student, Founder and Investor as individual role cards where users can hold multiple roles at once, switch their active dashboard mode, add a role (running onboarding if needed), or remove a role (hiding that profile while preserving saved answers until account deletion). Use the shared `SaveRow` consistently across Settings and profile forms: clear stale saved messages, errors and prompts immediately on input change, highlight the save action as primary when dirty, keep controls synced to the saved baseline, refresh shell context after saves and link to onboarding for an incomplete profile.

### 6.9 Catalogue

Keep search and the applicable add or manage action on the first row. On phones and tablets place Sector, Stage and Raising together underneath. Use compact visible labels on phones and keep the full control name accessible. Keep filters shareable in the URL. Do not duplicate the unfiltered startup count above the folders (it already sits in the masthead context); show a count (`"Showing X of Y"`) and Clear filters on the results bar only when filters are active or results are paginated, keeping Sort right-aligned. Reset returns focus to search. Show more preserves the current list and moves focus to the first added folder.

Keep the responsive folder grid with 32px column and 40px row gaps. Print the whole name on a 40px high tab that grows as needed. Show the exposed insert, a crisp 72px logo, a faded cover imprint of that mark at the upper right (3.5px halftone dot screen for uploaded raster logos; directional fade only for halftone SVG emblems so 1× screens stay free of cross moiré) and a 16px pitch. Align the four-segment stage track, sectors and gold Raising stamp below the rule. Put the relative update date on its own line. Keep each catalogue folder a single link. Reuse the same cover without a link for dashboard previews. Match the invite tab and loading skeleton to the same geometry.

### 6.9a Open roles board

`/roles` uses the masthead form with "N open roles · M startups hiring" as context. Filters (title search, Type, Area, Location, Commitment) sit on one row on desktop and stack on phones; they are a plain GET form so links are shareable. Role cards are board-stock cards in one column on phones and two from `lg`: startup mark and name, the role title as the card's single link to `/startups/<slug>#role-<id>`, facts joined in one line, pay and equity in mono, and the relative posted date. A role marked Open location also matches every location filter. The Hiring badge appears automatically on folders and dossiers while a startup has an open role.

### 6.9b Events and admin

`/events` uses the masthead form with Upcoming and Past sections of board-stock event cards: kind label, title, date and time in Pacific time with the zone shown, location, who it's for and capacity, and an Applications open or closed tag. The event page shows the description as text, then the apply section: the role to apply as (only roles the viewer holds that the event accepts), what is shared (a founder's dossier, or a student's or investor's profile summary, LinkedIn only when ticked), then the event's questions. After applying, a status card replaces the form; teammates of a startup that already applied see that status instead of the form.

`/admin` uses the masthead form titled Admin with tabs Overview, Events, Draft dossiers, Moderation and Audit log. It renders only for allowlisted admins; everyone else gets exactly what a missing page gives them. Applications show the applicant summary, a status select with an explicit Save status (decisions notify the applicant), the admin's own 1-5 score and note, and the other reviewers' scores and notes read-only. Moderation cards show the report, the reported content, and Dismiss, Hide or Restore actions; hiding asks for confirmation. Founders see "Hidden by moderators" on hidden content and can't relist or delete it.

### 6.10 Dossier

Use one profile for the direct route and the intercepted, labelled catalogue dialog. Cap both at 1,116px. Every startup opens in the full 1,116px 40/60 spread at 900px and wider (warm left page 40%, white right page 60%, matching `DossierSkeleton` with zero layout jump). Below 900px stack them in reading order. Keep a single scroll surface and the sticky Close button. Preserve Escape, history and focus return to the opening folder.

Keep the logo, sectors, location, Raising stamp, Doto title and pitch together. Offer Follow, Request an intro (investors) or I'm interested (students) as a secondary button beside it, Visit website, Demo, a quiet Report flag and compact sharing where applicable (grouping Demo and Copy so the share icon never orphans onto a trailing row). Align Stage, Founded, Team, Seeking and negative raising status in label/value rows. Put founder initials, role, affiliation and validated LinkedIn links below, then "Team on Startup Central" (names, Owner/Editor, Verified badges) when the team has editors, then "Open roles" (each at `#role-<id>`: title, facts, pay and equity, description, Apply for students or Applied with its status), then an investor's private notes. Omit absent data. The shared Quad illustration sits directly below the founders using proportional `1440:621` framing (`center bottom / cover`, capped at `max-width: 557px` with soft 28px horizontal edge feathering on 640–899px tablets) so the sun stays circular and Hoover Tower stays unclipped across viewports. It requires no startup artwork.

Start the right page with About when the startup has a description. Show the latest 50 updates, newest first. Offer oldest first within those results when there are multiple updates. Join successive logos with a thin vertical rule and mark the newest entry in gold in either order. Keep each post addressable at `#update-<id>`. Preserve edited status, exact dates on hover and relative dates after hydration. Share the canonical profile or post address through the native share sheet or clipboard, retaining manual copy fallback. For zero updates show a quiet empty state (with a subtle `DotPatch` on desktop `≥ 900px` when About is absent, keeping `Added / Updated` pinned to the bottom) and omit the connector for one.

### 6.11 Identity marks

Use `StartupMark` with the supplied logo or the halftone emblem. The logo sits crisp in a plain white 2px tile with a `rule` ring and a hairline shadow; no blurred copy behind it. Mark it `decorative` (empty alt) wherever the name is printed beside it, and `preload` only the logos in view on arrival (the first catalogue row, the dossier).

The decorative cover print uses the same image URL and size as the foreground tile and stays clear of text: uploaded raster logos receive the 3.5px halftone dot screen plus directional fade, while seeded halftone SVG emblems use only the directional fade mask (no second dot screen) so 1× displays stay free of cross moiré. Use plain tiles on the open profile and timeline. Keep the stage track labelled, omit unknown stages and show the gold Raising stamp only for a positive raising status. Use `VerifiedBadge` (a quiet ink `BadgeCheck` at stroke 1.5 with "Stanford-verified" text on `paper-sheet` and hairline border — never gold) for confirmed `stanford.edu` / `*.stanford.edu` accounts on dossier founders, intro requests and profile summaries. Use a plain mono `Hiring` tag on folders and dossiers automatically when a startup has open roles.

### 6.12 Waiting, empty and error states

Reserve the exact final geometry in each skeleton (zero layout shift). Use the halftone dot-matrix `Skeleton` primitives (`radial-gradient` dots tinted in `ink-3` over `rule`, with a gentle opacity pulse disabled under `prefers-reduced-motion: reduce`). Keep decorative placeholders silent inside a single labelled `role="status"` wrapper. For no results use the full available width, a small dashed folder, a short explanation and one Clear filters action. Distinguish an empty catalogue, an empty personal list, a missing record and a fetch failure. Offer the next useful action in each case. Prefer retry for transient errors and Browse startups for a lost route.

### 6.13 Dialogs and About

Use a labelled modal with a visible close control over a uniform plain ink scrim (`rgb(14 13 12 / 0.48)`, no blur) across all dialogs (`PaperDialog`, `AboutDialog` and `CommandPalette`). Keep focus inside, lock background scrolling, allow Escape and restore focus on close. On `/`, the plaza sign, fallback About button and phone-menu About item scroll directly to the inline `#about` introduction (§6.17); on all other routes the phone menu opens `AboutDialog` with the same explanation of the project, its audiences and its student-led status.

### 6.14 Privacy and footer

Keep Privacy readable in one prose column. Use a linked index beside it on desktop and a disclosure above it on smaller screens. Preserve policy wording and draft notices unless the owner supplies new text. Leave 48px before the footer rule on phones and 64px on larger screens. Include the disclaimer and Privacy link on paper.

### 6.15 Dossier print styles

Use the browser print command to print or save a profile as PDF. Omit an on-screen print action. Keep the direct page and the open overlay printable on white paper. Hide navigation, the underlying catalogue, controls and decorative artwork. Print website and demo hosts, text details, founders, updates and attribution. Fit a typical record on a single sheet and allow long records to flow onto additional pages without clipping.

### 6.16 Command palette

Mount `CommandPalette` once in `app/layout.tsx` (without wrapping page `<ViewTransition>` trees). Open and toggle it with `Cmd+K` or `Ctrl+K`; strictly ignore `/` so the catalogue search shortcut stays undisturbed. Render it as a native modal `<dialog>` over the standard ink scrim with paper-sheet styling, live listed-startup search backed by cookie-free `/api/search`, direct jumps to primary pages (Home, Browse startups, Dashboard, Profile, Settings, Privacy), full keyboard navigation (`↑`/`↓`/`Home`/`End`/`Enter`/`Esc`), route prefetching on hover and highlight, and reduced-motion fade transitions.

### 6.17 Landing story

Every section sits on the same `CONTAINER` as the hero copy, header and footer, so every left edge lines up; vertical rhythm comes from one scale (40 / 56 / 64 / 80 / 96px). One idea per section, one heading and at most one supporting sentence each (the Founders' Club gets two short ones), and no stretch taller than about a quarter of the viewport without content (the halftone ramp is the only exception). Type: dot-matrix boards for the hero title, plaque years, `"20__"`, `"$5T+"` and club numbers; heavy Schibsted Grotesk for the opening editorial headline (`clamp(44px, 6.4vw, 84px)`, 800, `0.98` leading, `-0.035em` tracking), section headings (`LANDING_H2`: 30 / 38 / 44px, 700) and company names; Plex Mono for small captions. Styles live in `components/home/landing.module.css`.

- **Plaque intro (`#about`).** A commanding full-measure editorial headline (`"Started at Stanford."`) with one concrete lead line underneath (`max-w-[54ch]`) tying the twenty companies to the bronze class plaques laid in front of Memorial Church since 1896. No decade histogram.
- **Plaque wall.** The twenty companies in `data/stanford-companies.ts`, oldest first: 4 columns from 1280px, 3 from 1024px, 2 from 640px, 1 on phones, equal heights per row, `role="list"`. Each compact plaque (16px padding) keeps its corner rivets: a row with the small gold static dot-matrix year (`DotFigure` with `animate={false}`) and optional `"as …"` founding-name caption; the company name as the primary element (an h3, 800 weight: 40px, 36px for two narrow columns at 640–767px, 38px from 1024px, 36px from 1280px, 34px under 360px; up to two lines) in its brand hue; and one muted tie line (13px; 12px wherever plaques are narrow, at 640–767px and from 1024px; names and their Stanford connection in class-year style, full names when they fit, surnames when they don't). Brand hues come from `brand` in the data and pass through `plaqueColor()` (`components/home/brand-color.ts`): same hue, chroma capped at 0.19 OKLCH, lightness lifted until the name has at least 4.5:1 on both plaque surfaces. Google uses its letter colours (one screen-reader label for the whole name) and Instagram its gradient (stops lifted to 5:1 and interpolated in OKLCH so the blend stays above 4.5:1; a single colour where that isn't supported); monochrome identities (Nike, VMware, Palantir, OpenAI) use warm white. Colour is on the name only: no logos, marks, coloured plaques or per-plaque source links (verified URLs remain in `data/stanford-companies.ts` as internal documentation).
- **Reveal.** `LandingReveal` holds back `[data-reveal]` blocks still below the fold and reveals each row once as it enters, left to right, 110ms apart (the whole run capped at 660ms when many enter together). On the twenty company plaques, each card settles smoothly via GPU-composited `opacity` and `translateY(14px)` while a shared zero-idle Canvas 2D particle engine (`components/home/plaque-particles.ts`) assembles its dot-matrix year on a short-lived DPR-scaled canvas before handing off seamlessly to the static `<DotFigure>` SVG (zero per-circle SVG transforms). As the year particles lock into place (~720ms), the company name crossfades from etched `.nameDim` into `.nameLit` accompanied by a warm pulsing `.nameGlow` ember flash (brand hue for single-colour names, warm `#fff8ec` for Google, `#e88ab4`/`#b66fd6` for Instagram) promoted to its own GPU compositor layer (`will-change: opacity; transform: translateZ(0)`) only during `waiting`/`lit` and released once `LandingReveal` flips the block to `data-state="settled"` (~2.4s) so scrolling stays at 60fps with tiny GPU memory. Focal boards (`"20__"`, `"$5T+"`, and the four Paper club stats) keep SVG dot scatter fly-in (`DotFigure` `animate` and `DotReadout`). Keyboard focus inside a held-back block reveals it at once. A block that has been shown is never held back again, even when Next restores the page from a hidden Activity. `LandingReveal` also observes `[data-home-paper-section]` (including under reduced motion) to toggle `html[data-home-paper="true"]` whenever the bottom Paper section is in view.
- **Blank plaque.** The wall closes with a full-width plaque with a dotted gold edge: a large animated dot-matrix `"20__"` (`DotFigure` with `grid`, `cursor`, `animate`) with a cursor on the right (it blinks four times, under five seconds, each time it comes into view, then holds), `"The next one might already be in the catalogue."` and Browse startups on the right.
- **`$5T+` (`components/home/number-moment.tsx`).** The 25×9 dot-matrix board (`$` and `+` in accent gold, `5` and `T` in warm white) and its fly-in-and-settle scroll animation (`DotReadout`), `sr-only` `"$5 trillion+"`, and one crisp, transparent supporting sentence noting the current $5T+ estimate alongside Stanford's 2012 `$2.7 trillion` study (no link clutter), flowing straight into the 96px halftone ramp onto white Paper.
- **Stanford Founders' Club and footer.** The white Paper section (`data-home-paper-section`) opens with `"Stanford Founders’ Club"` (`LANDING_H2`), a concise two-sentence origin and mission paragraph, `"Join as a student or investor"` (primary) and `"Add your startup"` (secondary), and a 2×2 grid of four animated dot-matrix club figures (`1,150+` Graduate founders, `150+` Startups pitched, `300+` Investors at Demo Day, `1,500+` Demo Day attendees) with mono captions, followed directly by the minimal `SiteFooter` (disclaimer + `Privacy` link, with `pb-[env(safe-area-inset-bottom)]` so mobile safe areas stay white Paper; no sources bibliography).
- **States.** Everything renders at rest first. With reduced motion or without JavaScript nothing is held back: every plaque, figure and name shows in its resting colours.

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
