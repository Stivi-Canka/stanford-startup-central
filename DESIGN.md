# Stanford Startup Central design system

A founder publishes a startup and posts updates. Students and investors browse, follow, apply, and read. Anyone can open a public record. Start with the next action in that sequence, give it a clear place on the page, and remove anything that competes with it.

## 1. Two surfaces

**Scene** is the halftone Stanford campus. Only the shared header, the homepage hero, and a masthead title with brief context belong on it. Keep dimmed dots and a soft dark scrim behind text so every line reads cleanly in both day and night modes.

**Paper** holds all reading, editing, navigation panels, tables, and forms. It stays light: a white page ground, warm deeper stocks for folders and cards, flat ink, and single hairlines. The paper of a work page extends from the horizon to the foot of the document. Only a single-task card, menu, dialog, or record lifts above its surroundings.

Keep the campus dots, letter folders, white dossier, four-segment stage track, and solid gold Raising tag. Gold is the only accent. Keep the project's student-led attribution visible, once per page, in the footer disclaimer. Avoid extra ornaments, promotional sections, glass, gradient panels, dot rings, and large rounded containers.

## 2. Page forms

Render one `PageForm` from `lib/page-form.ts`. Keep route layouts thin and preserve the transition structure in §8.

### 2.1 Home

Use `home` only on `/`. The scene fills the first screen edge to edge (`h-svh`, minimum `560px`) without pinning, dimming, or scroll-jacking. Its lower part fades into `--hero-ground` (a linear gradient that starts 180px above the measured copy block), so the hero wordmark, tagline, Browse startups, the applicable founder action, and the About link sit cleanly on dark ground with >= 4.5:1 contrast in both day and night and no dead band before the next section. Set them at the lower left of the shared `CONTAINER`, so the hero copy's left edge aligns with every section below it. At 360–639px, give the two actions equal room; below 360px stack them. The scroll cue is a dotted track with one gold dot running down it three times, then still, at the container's right edge on desktop: a link to `#about` named "Scroll to the companies" with no visible text. Pause the hero `Skyline` WebGL loop via `IntersectionObserver` once scrolled out of view. Hide the fixed shared `Backdrop` (`[data-backdrop-wrap]`) while resting on `home` (keeping it visible during active View Transitions so form glides stay live), and switch the root background to `var(--paper)` via `html[data-form="home"][data-home-paper="true"]` whenever the bottom Paper section is in view so overscroll and mobile dynamic toolbars never reveal dark sky below the footer. Leave the approved scene art and animation in `components/skyline/` intact.

### 2.2 Masthead

Use `MastheadPage` for the catalogue, dossier, open roles, events, dashboards, profile, Settings, Admin, Privacy, and recovery pages. It passes the session-aware header into `MastheadFrame`. Client error boundaries use `MastheadFrame` with a minimal session-free header.

Align the bold Schibsted Grotesk title (`MASTHEAD_TITLE`, `DISPLAY` step) to the bottom of the band. Allow one specific context line 8px below it in Schibsted Grotesk at 15–16px (`MASTHEAD_CONTEXT`, never mono): at most two explicit facts on the catalogue and roles boards where every number says what it counts (e.g. `"N startups listed · M raising now"`), role-specific context on dashboards and profile (`"Founder · <Startup> · Listed"`, `"Student · <Affiliation>"`, `"Investor · <Firm or type>"`), `"Account, roles and privacy"` on Settings, `"Club operations"` on Admin, and `"Updated <relative>"` on Privacy. Put primary actions on paper. Default to one masthead `h1`. When page content owns the `h1` (dossier, event detail, notice), set `titleAs="p"` and keep a Schibsted back link (`MASTHEAD_BACK_LINK`, e.g. `"All startups"`, `"All events"`) in the context slot. Records opened inside a dialog start at `h2`.

The title stands at the same height on every masthead page: a back link in the context line (`MASTHEAD_BACK_LINK`) takes exactly one line of text, touch target included. Everything under the masthead starts on the content edge; a narrow page is narrower, not centred.

### 2.3 Card

Use `CardPage` for authentication, confirmation, password recovery, claim/join flows, and onboarding. Choose a maximum width of 440px (`sm`) for a short form, 520px (`md`) for a medium form, or 640px (`lg`) for choices and multistep forms. Center one `CARD_SHEET` below the header; a multistep card (onboarding) uses `align="top"` instead, so its top edge and step track stay put while step heights change. Each card holds one heading, at most one supporting line, the form, and a hairlined footer of secondary links (44px rows on touch). A link that leaves a form (`Forgot password?`) sits right-aligned under its field, after it in keyboard order. An email address in card copy moves to the next line whole and never splits at its hyphens. A password strength meter appears only once the minimum length is met; below it the field's hint and error already speak. Errors are short: one sentence, plus a second only for the way forward (`Wrong email or password.`, `Passwords don't match.`, `Ask the club for a new one.`). Server-action forms space their children with a flex gap, since React's hidden action inputs would count under `space-y`. Allow vertical scrolling for short screens, errors, and software keyboards. Use 20px outer clearance and inner padding on phones; from 640px allow 40px vertical clearance and 32px inner padding. Keep all auth and onboarding text inside opaque paper (`CARD_SHEET`) so contrast is never affected by sky dots. The standalone global error document mirrors this treatment with self-contained styles.

### 2.4 Shared sky

Mount one fixed `Backdrop` in the root layout. Use `lib/sky-time.ts` for Stanford sunrise and sunset, the session toggle for a visit, and `?time=day` or `?time=night` for review. Set the paper tint before paint with `lib/paper-tint.ts` and keep it synced via `PaperTint`.

Place the masthead skyline on the right, palms at the edges, and their bases at `--mh`. Keep the tower and fronds legible at night. Use matching palette, lighting, and masthead text-zone dot dimming in both the WebGL (`shaders.ts`) and 2D still (`still.ts`) renderers. The card horizon sits at the viewport bottom. Pause obscured work, use `IntersectionObserver` for the masthead, and keep the 2D still (`?backdrop=still`) and CSS gradient available.

## 3. Colour and contrast

### 3.1 Paper stocks

Use Tailwind surface names. RGB channels in `app/globals.css` switch on `html[data-sky]` and support alpha modifiers. Set light colour scheme (`[color-scheme:light]`) on paper, including menus, toasts, and dialogs opened over the sky.

The page ground is white by day and a barely warm white at night. Figure and ground come from edges and depth rather than tone: folders keep `rule-strong` edges and a box-shadow on their back panel, the dossier sheet keeps a full `rule` ring with `shadow-sheet` (frameless on phones), and inputs keep their `field` border.

| Token | Day | Night | Purpose |
| --- | --- | --- | --- |
| `paper` | #FFFFFF | #FAF8F4 | Page ground |
| `paper-board` | #F7F6F2 | #F2EFE8 | Cards, folder cover, and menu stock |
| `paper-back` | #E9E6DF | #E3DED4 | Folder back, recessed, or pressed surface |
| `paper-sheet` | #FFFFFF | #FFFDFA | Dossier, input, and exposed sheet |
| `paper-wash` | #F6F5F1 | #F4F1EA | Quiet states and hover |

### 3.2 Ink and rules

Set fixed values in `tailwind.config.ts`. CSS consumers use the theme aliases in `app/globals.css`. Use opaque ink on paper. Keep one disciplined border system across the product: `border-rule` for interior dividers and table rows, `border-rule-strong` for outer card/panel/menu frames, `border-field` for required interactive control boundaries, and `border-ink` for secondary actions and active/selected controls.

| Token | Value | Use |
| --- | --- | --- |
| `ink` | #1C1B19 | Titles, reading, primary buttons, selected values |
| `ink-hover` / `ink-pressed` | #33312D / #0E0D0C | Filled control feedback |
| `ink-2` | #48453F | Supporting prose, labels, and secondary actions |
| `ink-3` | #605B53 | Dates, counts, and hints |
| `field` | #767167 | Interactive control boundaries |
| `rule-strong` / `rule` | #B2ADA2 / #CFCBC2 | Outer frames and interior dividers |

### 3.3 Accent and status

Use `gold` (#D6AF4D) ONLY for the Raising status tag (`StatusTag tone="gold"`), the selected Raising filter, the completeness progress fill, and small unread marks (the unread count on the header bell and unread dot in Notifications). Set lettering on gold in `ink`. Use `gold-ink` (#7A5A12) for focus rings and accents on paper. Reserve `danger` (#A3301E) for errors or destructive controls and `ok` (#3D6B3A) for positive status and confirmations. Always pair status colour with a word, icon, or geometric change.

Check 4.5:1 for ordinary text, 3:1 for large text, interactive edges, and focus. On the darkest stock (night `paper-back`), opaque `ink-3` gives 5.02:1, `gold-ink` 4.75:1, `ok` 4.66:1, and `field` 3.62:1. On the white ground `ink-3` gives 6.73:1 and `field` 4.85:1. Ink on gold gives 8.28:1. Check composited states separately.

### 3.4 Legibility on the sky

Every line sitting over the halftone sky (header links, homepage hero copy, masthead title, masthead context line, and back links) must maintain WCAG AA >= 4.5:1 against the brightest underlying dots in both day and night modes.

- **Masthead**: combine two layers. First, the backdrop renderers (`shaders.ts` and `still.ts`) dim halftone dot radius and ink brightness smoothly behind the lower-left masthead text zone (`uTextCalm` / `mastheadCalmEnd`), keeping the right-hand Stanford skyline and golden-hour sun clear. Second, `MastheadFrame` paints one soft radial scrim (`--masthead-scrim`, clipped to `[0, var(--mh)]`) anchored at the lower left behind `masthead-text` and gone by the middle of the band. Keep both light: the sky, skyline and sun must keep their look, and the target is about 7:1 against the 99th-percentile background pixel behind each line (measured with the text hidden), not the maximum the scrim can reach.
- **Header**: on masthead and card pages `SiteNav` adds a light top-edge veil (0.5 → 0 over 80px) so nav links clear 4.5:1 over bright night stars. The homepage scene gets no veil: its art stays exactly as drawn.
- **Hero, auth, and onboarding**: hero copy rests over the `--hero-ground` bottom fade; auth and onboarding copy rests inside opaque `CARD_SHEET` paper.
- **Focus and actions on sky**: use `FOCUS_SCENE` (#E8C062) for focus rings and invert primary actions to `paper-sheet` with `ink` text. Match CSS sky stand-ins to the renderer to prevent paint flashes.

## 4. Typography

Load faces once in `lib/fonts.ts` (Doto alone in `lib/fonts-home.ts`, imported only by `components/home`, so no other page downloads it) and consume shared steps from `components/paper/tokens.ts`.

- **Doto (`ROND 100`, 700)**: restricted strictly to ONE place on the entire site: the homepage hero wordmark (`"Stanford Startup Central"`, via `HERO_WORDMARK`). The landing estimate readout (`~$4.3T`) is drawn as an SVG dot-matrix (`DotReadout`, `components/home/dot-readout.tsx`) in the same halftone language, falling back to plain bold Schibsted Grotesk on phones. Never use Doto on masthead titles, startup or event names, dossiers, dashboard counters, completeness meters, or admin tiles.
- **Schibsted Grotesk**: primary face everywhere else, including masthead page titles, startup and event names, folder names, headings, masthead context lines (15–16px), body copy, controls, and every number/KPI/percentage (always with `TABULAR` / `tabular-nums`).
- **IBM Plex Mono**: strictly for small labels and metadata (`<= 13px`, standardized at 12/16px): dates, compact counts, field labels, table column headers, card type labels (e.g. `"Panel"`), and `StatusTag` badges. Never use mono for headings, masthead context lines, or sentences.

### 4.1 Unified 7-step type scale

Every text element in the product maps onto one of seven canonical steps in `components/paper/tokens.ts`. Legacy semantic aliases (`MASTHEAD_TITLE`, `BIG_NUMBER`, `CARD_TITLE`, `LEDE`, `UI`, `META`, `STAMP`) map strictly onto these seven steps with zero Doto and zero mono above 13px.

| Step | Token | Size / line height (px) | Face & weight | Use |
| --- | --- | --- | --- | --- |
| 1. Display | `DISPLAY` (`MASTHEAD_TITLE`) | 34/40, 44/48 (`sm`), 52/56 (`lg`) | Schibsted 700, `-0.025em` | Masthead page titles, editorial display |
| 2. H1 | `H1` (`CARD_TITLE`, `BIG_NUMBER`) | 28/34, 34/40 (`sm`) | Schibsted 700, `-0.02em` | Dossier/event/card titles; tabular KPI & % readouts (`leading-none`) |
| 3. H2 | `H2` | 22/28, 24/30 (`sm`) | Schibsted 650, `-0.015em` | Page section headings |
| 4. H3 | `H3` | 18/24 | Schibsted 600, `-0.01em` | Card titles, folder names, subsections, `SiteName` (`sm+`) |
| 5. Body | `BODY` (`LEDE`, `MASTHEAD_CONTEXT`) | 16/26 (context 15/22, 16/24 `sm`) | Schibsted 400 | Reading prose, masthead context lines, form inputs |
| 6. Small | `SMALL` (`UI`) | 14/20 | Schibsted 400 (600 actions) | Secondary copy, helper sentences, buttons, nav links, table cells |
| 7. Label | `LABEL` (`META`, `STAMP`) | 12/16 (`<= 13px`) | IBM Plex Mono 500 (400 `META`) | Field labels, dates, counts, type labels, `StatusTag` |

Dedicated exception: `HERO_WORDMARK` (`40 / 56 / 64px` at `0.95` leading, Doto 700 `ROND 100`) for the homepage hero wordmark only.

Use `TABULAR` (`tabular-nums`) for all numbers, counts, percentages, and date columns. Tabular figures go on numeric columns and counts, never on prose or date sentences: Schibsted's tabular set widens commas and colons too ("Jan 7 , 2027 , 11 : 59 PM"). Keep long prose around 60–66 characters per line and wrap user text and URLs inside their column.

## 5. Layout and depth

### 5.1 Responsive grid

Use `CONTAINER`, `HEADER_ROW`, `GRID_12`, and `SECTION_RHYTHM` in `lib/layout.ts`. The inner width caps at 1200px. At 1440px content edges sit at 120px and 1320px. Keep `MASTHEAD_HEIGHT` and CSS `--mh` identical. The band includes the 64px header.

| Dimension | Below 640px | 640–1023px | 1024px and up |
| --- | ---: | ---: | ---: |
| Columns | 4 | 8 | 12 |
| Outer padding | 20 | 32 | 48 |
| Grid gap | 16 | 24 | 32 |
| Masthead height | 176 | 240 | 280 |
| Masthead bottom inset | 16 | 28 | 32 |
| Paper top inset | 24 | 32 | 40 |
| Section spacing | 32 | 40 | 48 |

Use one 4px spacing scale across all components: 4–8px between label and value, 8–12px within control rows, 16–24px within cards and sections, and `SECTION_RHYTHM` (32 / 40 / 48px) between groups. Give each column one reading edge. Let short pages fill the viewport and keep the footer at the bottom.

### 5.2 Material

Use 1px borders, `rounded-paper` (2px) on stock surfaces (cards, sheets, folders, tags, dialogs, toasts), and `rounded-control` (6px) on interactive controls (buttons, inputs, selects, chips, dropdown menus). Reserve circles and pills strictly for unread indicators, switches, and radio dots. Use `shadow-card` over the sky, `shadow-sheet` for records and modal dialogs, `shadow-menu` for dropdown menus and toasts, and `shadow-scene` on the About panel. Folder shadow sits on the back panel only so hover lift never redraws it.

## 6. Components and states

Use `components/paper/` and combine classes with `cn()`. Change shared behaviour at its source. Prefer semantic links for destinations and buttons for actions. Use Lucide icons uniformly at **16px (`size-4`) and stroke 1.5** across controls, navigation, menus, and forms (14px only inside compact 12px mono tags such as `VerifiedBadge`).

### 6.1 Header and menus

The desktop header (`lg`, 1024px and up) holds `SiteName` on the left and on the right: `SkyModeToggle`, `Browse startups`, `Open roles`, `Events`, then either `Sign in` as a link and `Sign up` in the ringed button (signed out; the phone menu lists both) or `Dashboard`, the notifications bell, and the account menu (signed in). Hold the desktop account slot at a steady width with hidden inert copies while the session streams so links never shift, and let every header link hold its semibold width (`HeldLabel`, like `Tabs`), so marking the current page never moves the row between pages. The bell is a 36px control (`44px` on touch) with a 16px Lucide icon, a small gold unread count (`ink` lettering, `99+` cap), and an accessible unread label. The bell and the sun/moon button are borderless (`ICON_BUTTON_QUIET`: a faint white wash on hover, and on the bell while on Notifications); the account button and the phone Menu button keep the only rings. The sun/moon icon follows `html[data-sky]`, set before paint, so it never flips at hydration. While the skip link has focus, the site name it covers hides.

Mark active destinations with colour and font weight ONLY (never underlines): `text-white font-semibold` over `text-paper-board/88 font-normal` on the sky, and `text-ink font-semibold` over `text-ink-2 font-normal` inside paper menus and the account dropdown.

The account menu opens as a `w-60` (240px) paper sheet with `shadow-menu`, right-aligned to its trigger (`align="end"`, `sideOffset={8}`, `collisionPadding={12}`) so it never covers main content awkwardly or overflows the viewport. Its top shows the name and the whole email (wrapping, never truncated); "Signed in as" is for screen readers. Below 640px every shared Radix menu (`MenuContent`, `[data-paper-menu]`) sits on the bottom edge as a full-width sheet over the ink scrim, like the compact dialogs (§6.13): position and paint only, the items, keyboard, dismissal and focus return stay Radix's. A press outside an open menu only closes it: it never also opens the folder or link underneath (`dropClickOfThisPress` in `components/paper/menu.tsx`). When an account holds multiple roles (Student, Founder, Investor), show a compact one-click dashboard mode switcher inside the account menu and phone menu, plus `"Add a role"`. Below 1024px (`lg`) collapse into the full-screen paper `MobileMenu` (with Notifications + count, About, and sky toggle; its body rises 12px over 220ms, and its groups sit 24px apart). Escape, outside dismissal, and focus return work in every menu.

Notifications (`/dashboard/notifications`) is one `max-w-2xl` list on the content edge (rows 16/24 with the mono date under them; the hover wash stays inside the hairlines). Answers use the status words of the UI (`"<Startup> replied: Not now"`, `"replied: Not a fit"`).

### 6.2 Actions

Use `Button` or `buttonClass` (`components/paper/button.tsx`) with one unified size scale:
- `md`: 40px default (`h-10 px-4`)
- `sm`: 36px small (`h-9 px-3.5`)
- `xs`: 32px compact (`h-8 px-2.5`)
- `icon`: 40px square icon button (`h-10 w-10`)
- `icon-sm`: 36px square icon button (`h-9 w-9`)

Expand targets to 44px on coarse pointers, by padding or an overlapping hit area that never moves its neighbours. Taps act at once with no grey flash, so every control draws its own pressed state. Every button uses `rounded-control`, `text-sm font-semibold`, and 16px Lucide icons at stroke 1.5. Give each independent task one primary action (`ink` fill on paper, `paper-sheet` fill on sky). Use outlined `secondary` for alternatives, `quiet` for local utility actions, and `danger` for destructive choices. Loading keeps surface stability with `aria-busy` and prevents double submission; a busy or waiting button stays focusable (`aria-disabled`, never `disabled`), so keyboard focus survives the wait. Disabled controls lose fill and take a dashed `rule-strong` border.

### 6.3 Inputs and choices

- Use `Field` with a `LABEL` above, a white `INPUT` / `TEXTAREA` / `SELECT` (40px height, 44px on touch, 16px text, 1px `field` border, `rounded-control`), linked hint or error, and optional counter. The counter appears in the label row, at the right, once there is something to count (`12 / 120`, never `0 / 120`), where it takes the place of the `Required` / `Optional` tag; the row under the control holds only the hint, error or confirmation. Share `PasswordInput` everywhere.
- Use `RoleChoice` / `ChoiceList` with native radios, empty circle + checked mark, stacking on phones and up to three columns when space allows. Keep role order Student, Founder, Investor.
- Use `ChipGroup` for multi-select checkboxes with visible legend, check mark, and `n / limit` counter. Disable unchosen options at limit and exclude unavailable choices.
- Use `TagInput` for freeform short tags (white `INPUT`, `Button variant="secondary"` Add trigger, `paper-board` removable tags, mono `n / max` counter).
- Keep switch state in words (`Switch`). Present validation errors inline in reading order, connect via `aria-describedby`, mark `aria-invalid`, focus the first invalid field, and preserve typed values. One field's problem shows under that field; only what no single field explains (wrong email or password, offline) sits above the submit button.
- What someone types while a save is running stays, and a request that never arrives keeps the whole form. A form resets once its page is left, so nobody returns to a filled-in password or a stuck `Signing in…`.

### 6.4 Feedback

Clear stale status immediately on input edit. Use `SaveRow` for profile, Settings, and editor forms: `"Unsaved changes"` when dirty, `"Saving…"` with busy state while pending, `"Saved"` when synced, and inline error with an explicit `Retry` button on failure, paired with `useUnsavedChangesWarning`. Use `FileUpload` for upload progress and retry. Keep one `ToastProvider` (`useToast()`) for crisp paper toasts (`shadow-menu`, `rounded-paper`, one `rule-strong` hairline; only errors keep a tinted edge, the check carries the positive tone) on saves, follow toggles (`"Following <Startup>"`, `"Unfollowed"`), link copies (`"Link copied"`), and recoverable errors with Retry. A control's new toast replaces the one it showed last, so contradictory toasts never stack. Toasts enter in 200ms and fade out in 120ms (none under reduced motion); a one-line toast centres its icon, text and close button, and the stack clears the phone's safe-area inset. A control whose answer stays in view where it was clicked doesn't also toast (§6.7), and an error shows in one place, never inline and in a toast.

When the control that was used goes away, focus moves to the nearest thing that explains the result, never to the top of the page: the section's heading for a removed row, the count line after `Mark all read`, the `Applied` link after a form dialog. Unfollowing a startup with private notes says so, and `Follow again` in the same place brings the notes back.

### 6.5 Onboarding

Use one `CardPage` (`align="top"`), a live mono `"Step n of m"` readout (`StepTrack`), and one segment per step. Name each step once below its segment with one word (Student: Basics, Links, Goals; Founder: Basics, Links), and title later steps with that same word; step 1 names the profile (`Student profile`). Use `CARD_TITLE` (`H1`) for the task heading (1–4 words) and one supporting line under it (`Private by default.`, `All optional.`). Tag only required fields (`Required`); optional is the default and goes unsaid. URL fields show the format in the placeholder and carry no hint. A switch sits in a plain row (label left, switch right) under a hairline, never in a box. On a step change, focus moves to the new heading (`tabIndex={-1}`, no ring) and the card's top scrolls back into view if it was passed; the new step fades and rises 4px in over 200ms (none with reduced motion). Back is quiet with its label on the content edge (on phones pulled out 12px, so its focus ring stays inside the paper); on phones Continue fills the row on every step. While a step saves, Back and Skip dim in place rather than turning dashed. Retain `aria-current="step"`, navigation to completed steps, and consistent Back / Continue order. The role picker (no role yet) is `Choose your role`, the three role cards and `Just following`, then a hairlined footer with `You can add roles later in Settings.` and Continue at the right.

### 6.5a Verification, approval and two-factor

A gate is one short step, never a dead end: it names what's missing, offers the one action that fixes it, and leaves a quiet way out (`Not now`, `Sign out`).

- **Single-step cards** (`CardPage`): `Verify your Stanford email`, `Apply as an investor`, `Set up two-factor`, `Enter your code`. One heading, one line, the control, then a hairline and the way out. The investor application is one screen, not a wizard; every field is required, so none is tagged.
- **Google** comes first, above an `or` rule and the email form: a secondary button with the standard four-colour mark. In Settings and on gates it reads `Connect Google`. It's absent, not disabled, until it works.
- **Codes**: one field (`6-digit code`, tabular figures, wide tracking) that submits itself on the sixth digit; a wrong code clears the field and keeps focus. Setup shows the QR code at 208px on white, the key in groups of four that never break mid-group, `Copy key`, and on touch `Open authenticator app`.
- **Banner** (`AccessBanner`): board stock with a hairline, above the tab's content, one per waiting role (`Your investor application is in`). It carries at most one button.
- **Locked tabs**: the tab row stays, and the body is an `EmptyState` with the missing step. Never show a disabled copy of the tool.
- **Marks**: `Approved investor` uses `VerifiedBadge`'s form. A role that's waiting shows a `StatusTag` (`Pending`, `Locked`) in Settings, and the switcher lists `Investor (pending)`.

### 6.6 Dashboards and profile

Use `DashboardWorkspace` (8 columns main work, 4 columns sticky summary on desktop, or only part of it sticky when the summary can outgrow the screen, §6.7; stacked below). Mark active tabs with a 2px ink underline as wide as the label (`Tabs`); a row wider than the screen opens with the current tab in view and fades the edge that hides more (`TabRow`); every tab holds its semibold width so switching tabs never moves the row, and 4px of padding keeps the focus ring off the letters while the first label stays on the content edge. Members get Following and Feed; students get Following, Feed, Opportunities, and Matches; investors get Following, Feed, and Discover; founders get Startup, Updates, Team, Roles, and Inbox. The ink rule slides to the tab that was followed (§8). Streaming parts never move what's around them: sections of one tab that load side by side appear together (one `<Suspense>`), and the aside and Opportunities space their parts with a flex gap (React's hidden `<template>` markers would count under `space-y`), and the masthead context line's placeholder is one empty line of text. Followed and recommended folders use the catalogue's subgrid rows (covers in a row start on one line) and its focus ring round the folder's body. The aside's profile card shows only what it adds (no row repeating the masthead line or a checklist item); its footer links and checklist items are 44px rows on touch. Recommendations carry one mono gold-ink reason line; recommended role rows follow the role cards (one stretched link with the title underlined on hover, one mono facts line that breaks only between facts, pay and equity on their own mono line). Event application rows use the event page's words (`"Applied as a student · 3 days ago"`, `"Your startup's application · 3 days ago"`). Intro rows on Discover and Opportunities share that layout (`"Intro request · 3 days ago"`); the status tag carries Accepted or Not now, and an accepted row adds one line: `Contact` with the mailto link, or `The team has your email.` when there is no address. An intro list that fails to load keeps its heading and says so in one quiet line with a `Try again` link. Each followed folder on the investor Following tab carries a hairline `Private notes` panel (no icon, the stage and `Notes` in ink-2 when closed) that opens with the inline 150ms fade and 4px rise; its `Private notes` title is the privacy label (no extra hint); its note grows with its text (long unbroken text such as a URL wraps rather than widening the column) and it saves through `SaveRow` (`Unsaved changes`, `Saved` with a check, error with Retry). Not yet in cofounder matching: `"Cofounder matching"`, one line, then a `"To join"` list across the column, each row the state needed on the left (`"Open to cofounding"`) and a short link on the right (`"Edit profile"`); nested under founder Roles, whose section already names and explains matching, it starts at the `"To join"` list. A multi-role account in another mode sees one `Notice` ("Switch to student mode", `"You're in founder mode."`) on both Opportunities and Matches. Application cards use a four-step status control (New, Reviewing, Contacted, Not a fit); applicant email appears only once Contacted. Inbox intro cards reveal contact email only after acceptance. Show follower count as a plain tabular Schibsted number. Show a completeness `Meter` (Schibsted Grotesk tabular percentage, never Doto, over a borderless 6px track; summary `"6 of 9"`, none at 100%) whose checklist items focus target fields on `/dashboard/profile`. Clearly label private fields and enforce visibility in RLS. Profile forms follow the onboarding rules (§6.5): sections are short nouns (Student: Basics, Links, Availability, Goals, Cofounding, Visibility, Resume; Founder: Basics, Cofounding; Investor: Basics, Focus, Links), only `Required` (and the plain `Private` on work authorization) tags a label, URL fields carry no hint, placeholders are bare values, optional selects read `Not set`, and switches sit in hairline rows. Privacy is said where it applies: the Basics line under founder visibility (`Resume and work authorization stay private unless you share them.`, or `Private. Choose who sees it under Visibility.`), the `Stanford-verified founders` choice (`Resume stays private unless you share it.`), the Resume section and the `Private` tag on work authorization. Eligibility rules stay named next to the cofounding switch. Revealed fields (cofounding) open with the 150ms fade and 4px rise. The form spaces sections with a flex gap (hidden action inputs would count under `space-y`), and while dirty its Save row sticks to the viewport's foot at every width, spanning the frame's padding.

### 6.7 Founder editor

Follow the dossier reading order. Keep the preview non-interactive using the catalogue folder component. Put Save and Discard in the final record row in normal document flow; while there's something to save the row sticks to the viewport's foot across the sheet's full width (its padding included). Keep unsaved-change protection and separate logo, listing, and update controls.

- **Aside**: on Startup and Updates the aside is not pinned as a whole (`DashboardWorkspace asideSticky={false}`): the profile card scrolls away and only the `Your folder` block sticks, so nothing in the aside is ever out of reach. The card shows Profile and Followers only (the masthead names the startup and its visibility; the Updates tab carries the count).
- **Words**: the founder's own choice is `Listed` / `Unlisted` everywhere (switch, masthead, messages); `Hidden` belongs to moderation only (`Hidden by moderators.`).
- **Feedback**: a control whose answer stays in view doesn't also toast: the switch's `Saving…` / `Saved` on its own row (so the record never moves), FileUpload's logo answer and the composer's `Update posted`. The editor's save does toast (`Changes saved`), because the bar stops sticking once saved and its `Saved` drops back to the end of the form. Toasts stay for outcomes that close a form, remove a row or leave the view (`Update saved`, `Update deleted`, `Role added`): short, with no final period. Steps that share the founder's email say so in the copy: `Accepting shares your email.`, `Contacted shares your email.`, and the toasts `Intro accepted. Emails shared` / `Marked Contacted. Emails shared`.
- **Record**: no mono helper sentences under fields (`We add https:// automatically.` is for screen readers only; links are completed on blur). Founders are ruled rows on the sheet, not boxes, with `LABEL` field labels like `Field` and `Select`. The description grows with its text (`field-sizing: content`, up to 28rem). Number placeholders are bare values (`2025`, `4`), never `e.g.`.
- **Confirms**: irreversible steps (delete a role, leave the team, block someone) confirm in one small `ConfirmDialog` (a `PaperDialog`, `sm`: question, one line, the action, Cancel), never the browser's confirm box. Inline confirm panels (delete startup on a neutral `rule-strong` frame, delete update, remove logo), the Add role panel and a new invite link open with a 150ms fade and 4px rise (none under reduced motion).
- **Roles and Inbox**: role rows follow the role cards (`H3` title, one quiet mono facts line, pay and equity in mono `ink-2`; Edit, Close and Delete as plain quiet buttons on the text edge). The role form's pay and equity fields sit two to a row on phones, primary action first, then a quiet Cancel. Inbox sections share the title-less `EmptyState`; `Pending` and `Answered` are mono labels with a count, so only Applications and Intro requests are headings. The application status control is a 2 x 2 grid on phones, one row from 640px.

### 6.8 Settings and first visit

Use 4 columns for section headings and 8 for controls on desktop; stack on smaller screens. Each heading carries one short balanced hint (`Removing a role keeps its saved answers.`). Every section's controls share one measure (`max-w-2xl`, inputs `max-w-md` inside it), so the control column keeps a single right edge. Separate independent forms with `border-rule`. Under `"Your roles"`, display Student, Founder, and Investor role cards (light `rule` edge on board stock, name and line on the left, actions at the right while they fit, else on their own line) to switch active mode, add a role, or remove a role while preserving saved data until account deletion. Notification rows keep their boxes in two fixed columns (In app, then Email or `In app only`; the email-only digest leaves the first empty), so every row lines up at every width. Use `SaveRow` consistently across Settings and profile forms; its `Saved` (or the roles status line) is the answer, so successes don't also toast, except adding a role that leaves for onboarding (`Founder role added`). Two-factor and Connected accounts are plain hairline rows (name, date or address, one quiet action). The delete dialog keeps one line (`This can't be undone.`) and two short mono-labelled lists, Deleted and Kept.

### 6.9 Catalogue and folders

Keep search and the applicable add/manage action on the first row. On phones and tablets place Sector, Stage, Raising, and Open to students underneath; on phones as two equal columns (two rows) so chosen values and full labels never truncate. Keep filters shareable in the URL. Do not duplicate the unfiltered startup count above the folders (it sits in the masthead context); show the count (`"X of Y startups"`, `"X of Y matches"` when paginated, `"N matches"`) and `Clear filters` only when filtered or paginated, keeping Sort right-aligned. The results bar is always one row of fixed height, in every state (loading skeleton and no results included), so filtering never moves the grid; on phones the count's noun is left to screen readers. While a search, filter, or sort change loads, the results fade to 60% after 150ms (`CatalogueResultsFrame`, `aria-busy`).

Keep the responsive folder grid with 32px column and 40px row gaps. Print the startup name in **larger high-contrast bold Schibsted Grotesk** on the folder tab so names are crisp and never awkwardly truncated. Show the exposed insert, crisp 72px `StartupMark`, faded cover imprint (raster logos lighter than dot emblems, fading in from the cover's top edge), and pitch. Below the rule, end every folder on the same two lines: `StageTrack` and sectors, then the relative update date with `HiringBadge` and `RaisingLabel` (`StatusTag`) at the right. In the catalogue grid the folder's tab and body are subgrid rows, so covers in a row start on one line and a long name's taller tab hangs up from it. On hover the edges darken to `field` and the insert lifts; focus and press turn the edges ink. Each catalogue folder, the invite folder included, is a single link whose hit area and gold focus ring are the folder itself (the ring goes round the body, with the tab passing over its top edge); match invite tab and skeleton geometry identically.

### 6.9a Open roles board

`/roles` uses `MastheadPage` with `"N open roles · M startups hiring"` in Schibsted context. Filters (search, Type, Area, Location, Commitment) sit in one row on desktop and stack on phones (search full width, then two columns) as a shareable GET form. A labelled secondary `Search` button ends the row (full width on phones) and applies every field without JavaScript; with it, selects apply on change and the search on Enter. While there's text, a quiet clear button sits inside the search field (never the browser's own), its focus ring inset so it stays inside the field. Selects show short labels (`Founding team`, `Business dev.`, `On-site`, `Few hours`) so a chosen value never clips; cards and the dossier keep the full labels, and both say `Any location` for roles open to any location. An applied select takes the ink edge. Below the filters, a fixed-height results bar (the catalogue's: hairline under it) always carries the count (`2 roles`, `Newest 200 roles` when capped, `0 roles` with no matches), plus Clear filters when filtered, so applying a filter never moves the cards; loading, empty and error states keep the bar too. Role cards sit on board stock (1 column phones, 2 columns `lg+`) and are one stretched link: startup mark and name, Schibsted `H3` role title (balanced) linking to `/startups/<slug>#role-<id>`, one quiet mono facts line (`Facts`: no boxed chips; lines break only between facts, and none starts or ends with a `·`), as on the dossier, pay and equity in mono `ink-2`, and relative posted date. The card's edge goes field grey on hover and ink on press, with the gold focus ring round the whole card. The skeleton copies the card's structure and border. Roles with Open location match every location filter. `HiringBadge` appears automatically on folders and dossiers while open roles exist.

### 6.9b Events

`/events` uses `MastheadPage` with clearly separated **Upcoming** and **Past** sections (an `H2` row with a mono count at the right, `SECTION_RHYTHM` on both sides of the hairline rule above Past; past cards sit on `paper-wash` in ink-2). With no upcoming events the section keeps its one heading and shows a title-less `EmptyState` ("New events appear here when announced.", Browse startups). Each event card: the kind as a quiet mono label (`Panel`, `Demo Day`, `VC dinner`, `Site visit`; no box) with `StatusTag` only for the status (`Applications open`, `Applications closed`, `Happening now`) at the right, the event name in `H3` (600, balanced wrap; the card's one stretched link), the date in `SMALL` medium and the place in `SMALL` ink-2 (no icons), then one mono facts line under a hairline rule (`Founders, students and investors · Up to 250 guests`, the same audience wording as the event page; it breaks only between facts). Hover, press and focus follow the role cards: field-grey edge on hover, ink edge on press and keyboard focus, and the gold ring round the whole card. Dates are Pacific with the zone once: `Wed, Jan 13, 2027 · 6:00–8:30 PM PST`, `Fri, Feb 5, 9:00 AM – Sat, Feb 6, 2027, 2:00 PM PST` (en dash for ranges; dates and times never break inside, only at the `·` or `–`). The event page puts the mono kind label over the `H1`, the plain-text description (`text-wrap: pretty`) and the Apply section in 8 columns, and the facts (When, Where, Open to, Capacity, Apply by; mono keys, 16/24 values, divided rows, no box) in 4 columns from `lg` (`grid-rows-[auto_1fr]`, so the gap under the title never grows with the facts), or straight under the title between two rules on phones. Signed out, Apply shows one line and a primary `Sign in to apply`. The form's questions read as Schibsted 14/20 sentences (the Required/Optional tag stays mono); after applying, a status card ("Your application" with "Applied as a student · 3 days ago", or "Your startup's application" with "Applied 6 days ago"; tag at the right, one note that never repeats the tag) rises in to replace the form (200ms, none with reduced motion). Skeletons copy the card and page geometry.

### 6.9c Admin operations console

`/admin` uses `MastheadPage` titled `Admin` with tabs `Overview`, `Approvals`, `Events`, `Draft dossiers`, `Moderation`, `Accounts`, and `Audit log`, and one context line on every admin page (`Club operations`; the tabs and the section's `H2` name where you are). It renders only for allowlisted admins: signed in without admin rights, the ordinary 404; signed out, the usual sign-in redirect, like any unknown path.

- **Overview stat tiles**: 5 real-count Schibsted Grotesk tabular stat tiles (`BIG_NUMBER`) linking directly to their tabs. No dot rings or decorative circles; zero always renders as plain `"0"` (never `"–"`).
- **Quick actions**: direct `New event` and `New draft dossier` controls on Overview.
- **Recent activity**: compact table of the last 10 audit-log entries on Overview linking to the full `Audit log` tab.
- **Consistent tables**: uniform hairline-ruled table structure (`rule-strong` outer frame, `rule` row dividers, `LABEL` column headers, `SMALL` Schibsted rows, `TABULAR` numeric columns, unified `StatusTag` status badges, compact `xs` row actions) across every view. Event dates use the public format (`Wed, Jan 13, 2027 · 6:00–8:30 PM PST`, §6.9b) without tabular figures; on the event edit and applications pages the kind is a quiet mono label beside them (the events list keeps it as a `StatusTag` beside the title), and the applications page names itself with a mono `Applications` label over the event title. A draft event shows only `Draft`, with no applications tag. States are tags, never parentheses (`Unlisted`, `No link`); a report's status stays neutral (`Hidden` in ink) so only the content's own `Hidden` is red.
- **On phones**: below 640px each table row stacks into one block in reading order (name, facts, status, actions), with no sideways scrolling; the header row stays for screen readers, and a value that needs its column's name carries it (`Applied 2 days ago`). The first stat tile (investors to approve) spans the row and the rest sit two by two. The back link (`AdminBackLink`) puts its arrow on the content edge.
- **Audit wording**: actions read as sentences (`Added a draft dossier`, `Hid a startup`, `Viewed audit log`) with the recorded action as the tooltip, targets use the product's names (`Event`, `Draft dossier`), and an empty target or detail is blank, with `None` for screen readers.
- **Filters and reveals**: filter chips (Moderation, Audit log) are links on a `field` edge that hold their semibold width like `Tabs`. The review drawer and the delete-event panel (neutral `rule-strong` frame) open with the inline 150ms fade and 4px rise; the drawer's toggle stays secondary in both states, so the drawer's own Save buttons are the only primary.
- **Confirms**: deleting a draft confirms in `ConfirmDialog`, never the browser's box; hiding a startup or update uses the same layout (question, one line, the danger action first, quiet Cancel). Row-level Delete on drafts is a quiet danger-text button; the danger button lives in the confirm.

### 6.10 Dossier

Use one profile for the direct route and the intercepted catalogue dialog (40/60 spread at 1,000px+, stacked below; a narrower jacket can't hold the action row on one line). The overlay caps it at 1,116px; the page record fills the shared `CONTAINER`, so its edges match the masthead and "More startups". Keep a single scroll surface, sticky Close button, Escape, history, and focus return. Spacing stays on the 4px scale (32px top inset, 24px on phones; 24px between record sections with the rule 20px above each title).

- **Header**: logo, sectors, location, `HiringBadge` / `RaisingLabel` (`StatusTag`; beside the text while it has 9rem, else under it, so sectors and place never wrap word by word), and a **large bold Schibsted Grotesk title (`H1`, never Doto)** with the pitch underneath (17/24, `text-wrap: pretty`: balance would pull a short pitch into two half-width lines).
- **Actions**: one line: `Follow` as the primary button, the intro/interest action where applicable (`"Request intro"` / `"I'm interested"`, no icon), then compact **Report** and **Copy link** icon buttons at the right (`size="icon-sm"` / `icon`) with descriptive `title` tooltips and accessible labels (`aria-label` / `sr-only`). Website and demo sit under About, not among the buttons, so the session-dependent control streaming in never wraps the row (it fits from 375px phones and on every spread, which starts at 1,000px).
- **Record and Team**: align Stage, Founded, Team size, Seeking and raising status in clean label/value rows (`LABEL` keys, 16/24 values). Every section title (About, Updates, Team, Open roles, Private notes) uses the `H3` step, so none competes with the name. Merge founders and Startup Central team members into one unified **`Team`** section (initials/monogram, name, role/affiliation, `VerifiedBadge`, LinkedIn links): founder entries first, then team accounts only when the team has more than its owner (a solo owner's account name stays private), unnamed accounts as Owner or Teammate, an account whose name exactly matches a founder entry folded into that row, and the owner's Stanford-verified badge beside the heading whenever it applies (with a one-line note when there are no rows). Then investor private notes as one more jacket section (top rule, the jacket's reading edge, a closed summary of the stage plus `Notes` once one is written; the investor dashboard keeps the boxed panel). Omit absent data.
- **Quad skyline**: keep the Quad illustration only as a faint, thin, low-opacity bottom accent (or remove it where it adds clutter), and **hide it on phones**.
- **Right page**: what there is to read, in one order: `About` (the description, then Website and Demo as host links with an up-right arrow under mono labels; titled `Links` without a description), `Open roles`, `Updates`. Open roles and Updates share one ruled section head. Each role (`#role-<id>`) has its title, one quiet mono facts line (`Full-time employee · Engineering · Hybrid`; a full-time commitment on a full-time role left out, part-time keeps its hours), pay and equity, Apply at the right of the title while both fit (else under it), then the description; no boxed chips. The page is never blank: with no updates the section is one line (`None yet. Follow Ottertrail to see the first one in your feed.`), and a bare listing (nothing to read at all) moves the record and Team here from the jacket. The latest 50 updates (newest first, with oldest-first toggle when multiple exist) are joined by a thin vertical rule with the newest entry marked in gold, addressable at `#update-<id>`, with `RelativeTime`. Each post's byline is only its date (plus "Edited"): the startup's name and mark are already beside it. Its Report and Copy link icons show on hover or focus with a mouse and stay visible on touch.

### 6.11 Identity marks and status tags

Use `StartupMark` with uploaded logos in a crisp white 2px tile (`rule` ring, subtle shadow) or halftone emblem. Mark `decorative` when the name sits beside it, and `preload` only above-the-fold marks.

Use ONE shared **`StatusTag`** component (`components/paper/marks.tsx`, alias `Badge`) for all inline status and type labels sitewide (`Applications open`, `Applications closed`, `Hiring`, `Listed`, `Draft`, `Hidden`, `Raising`, event kinds in admin tables; public event cards and role cards show their kind as a plain mono label): strictly 12/16 IBM Plex Mono (`<= 13px`), `rounded-paper` (2px), 1px border, uniform `px-2 py-0.5` padding, and WCAG AA tones (`default`, `muted`, `ink`, `ok`, `danger`, `gold`). `RaisingLabel`, `HiringBadge`, and `VerifiedBadge` build directly on `StatusTag`.

### 6.12 Waiting, empty, and error states

Reserve exact final geometry in halftone dot-matrix `Skeleton` primitives (gentle pulse disabled under reduced motion, wrapped in a single labelled `role="status"`). A placeholder has the shape of the page it stands for: whatever is known before the data arrives is real (tab labels, section titles and hints), inputs are empty bordered boxes (`SkeletonField`), and the summary card is as tall as the loaded one. Each founder tab has its own body (`FounderSkeleton`), Settings, Profile and Notifications theirs, and `AdminSkeleton` takes the page's shape. Where the shape can't be known yet (`/dashboard` before the account type), show only what every version shares. While a placeholder shows, the footer (and on phones the dashboard summary) stays hidden, so nothing visible jumps when the content arrives. Use `EmptyState` consistently across the product: one concise heading (1–4 words), one plain sentence under 15 words, one clear next action, always (an empty queue or filter links to the wider view; a page header drops its own copy of the action while the empty state carries it), and appropriate art (`folder` for catalogue, `dots` for lists/dashboards, `none` for compact admin tables). Prefer retry for transient errors (`LoadFailed` with a `Try again` button that keeps the scroll position, never an instruction to reload; a count that didn't load reads `Unavailable`, never `0`) and Browse startups for lost routes.

An empty tab helps before it asks: recommendations without a profile to match on show the newest listings under `New here` / `New startups`, with one line linking to the fields that would give matches. A page of several empty lists shows one empty state with the single most useful step (the founder Inbox: list the startup, then add a role, then post an update); a lone empty section beside a full one is a single line (`None yet. Add a role`). An opt-in is one button that says what it turns on (`Join matching`), not a tour of the profile form. Never show a disabled control for something the person hasn't added: leave it out and link to where it's added (`Stand out: add your resume or LinkedIn.`).

### 6.13 Dialogs and About

Use a native modal `<dialog>` with a visible close control over a uniform ink scrim (`rgb(14 13 12 / 0.48)`, no blur) across `PaperDialog`, `AboutDialog`, and `CommandPalette`. Lock background scroll, trap focus, support Escape, and restore focus on close (to `returnFocus` when the trigger is replaced by the result). A dialog leaves with a short exit, can't be dismissed while it is sending (`busy`), asks before dropping typed text (`mayClose`), and opens empty the next time.

`AboutDialog` tips up out of its trigger (240ms, a 24° tilt and 0.92 scale) from 640px; below that it is a bottom sheet like the compact dialogs (rises 12px over 220ms, leaves in 160ms), without the sign mark so the heading and line get the full width. It doesn't repeat the disclaimer: the menu behind it and the footer carry it.

Compact `PaperDialog`s (`sm`, `md`) are their own paper (`paper-sheet`, `rule` hairline ring, `shadow-sheet`, `rounded-paper`); content passes padding only, never its own surface. Below 640px they sit at the bottom as full-width sheets (square top corners, safe-area inset at the foot) so the primary action is in thumb reach; from 640px they are centered. Only the heading clears the close button, which stays a quiet X there (only the dossier's close button gets a ring and shadow on phones, since its text scrolls under it). Form dialogs keep one voice: a short heading, one supporting line (`"Shares your profile. Email only if they accept."`), `LABEL` legends (`"Share with the team"`) with plain option names (`Resume`, `LinkedIn`; `ShareFields` offers only what the profile has and links to the rest), a short submit (`Send`, `Apply`, `Send report`), and a two-word success toast (`"Interest sent"`, `"Intro requested"`, `"Application sent"`, `"Report sent"`). A missing choice shows its error under the group's legend and focuses the first option.

### 6.14 Privacy and footer

Keep Privacy readable in one prose column with a desktop index (titled with a mono `LABEL`, so it never competes with the section headings) and a mobile disclosure (hairlined row with a chevron, no browser triangle). Keep policy wording clear and free of placeholder text or draft banners; the lede names who runs the site (`DISCLAIMER`), since a policy states its operator in its own text. Leave 48px before the footer rule on phones and 64px on larger screens. Include the student-led disclaimer and Privacy link on paper (`SiteFooter`).

### 6.15 Dossier print styles

Browser print produces a clean ink-on-white summary from either `/startups/[slug]` or the dossier overlay, hiding navigation, masthead scrim/band, controls, and decorative artwork. Dates print absolute (`PrintableDate`), since a relative date goes stale on paper.

### 6.16 Command palette

Mount `CommandPalette` once in `app/layout.tsx`. Toggle with `Cmd+K` / `Ctrl+K`; ignore bare `/` so catalogue search stays undisturbed. Live startup search via `/api/search`, direct jumps to primary routes, keyboard navigation, prefetching, and uniform `StatusTag` badges. Page rows show the label alone in semibold (their detail stays searchable, and a page named like the search comes before pages that only mention it); 12px mono keyboard hints (`↑↓ Navigate`, `↵ Open`) show only on devices with a keyboard; the `Esc` button in the search row closes it.

### 6.17 Landing page

Every section aligns on the shared `CONTAINER` with vertical rhythm from one spacing scale. Keep homepage scene art and animation in `components/skyline/` intact.

- **Typography**: `HERO_WORDMARK` (Doto) for the hero title and the SVG dot-matrix `DotReadout` for the single compact estimate on tablet/desktop (at most 340px wide; plain bold Schibsted Grotesk on phones, with proportional figures since it stands alone rather than in a column). Heavy Schibsted Grotesk for section headings and company names; `<= 13px` IBM Plex Mono for small captions only.
- **Numbers**: the landing page shows one headline number, the labelled estimate, plus years on the plaques. Its value, method and sources live in `data/economic-impact.ts` (the 2012 Stanford study's $2.7T scaled by IMF world GDP growth, 2011 to 2025, shown as `~$4.3T`). On desktop the readout sits in the left five columns and its meaning on the right, sharing the `20__` plaque's text edge (columns 9 to 12): one short `H2` built on its GDP rank (`"On the scale of a top-five economy."`), a one-line caption, then a closed `Method and sources` disclosure whose short lines may show the study figure, years and growth factor, followed by the source links. Opening it never moves the readout. No citations in brackets anywhere.
- **Stanford Founders Club**: the `DISPLAY` heading and at most two short lines on the left, the two actions (`Add your startup` primary, `Sign up` secondary; `Browse startups` already closes the plaque wall above) aligned to the bottom of the text block on the right from `lg`, stacked full width on phones, then `SiteFooter` on white Paper (`data-home-paper-section`). No storytelling paragraphs, no product-explainer sections, no buzzwords.
- **Attribution**: the hero carries no student-led line; the footer disclaimer is the one place it appears on the page.
- **Plaque names** sit on a tight 1.02 line. A gradient name paints only inside its box, so it keeps 0.2em of room below for descenders.
- **States**: render at rest first; under reduced motion or without JavaScript, show everything in its resting state.

## 7. Accessibility and copy standards

### 7.1 Accessibility

- One descriptive `h1`, ordered headings, labelled landmarks, and native controls. Match keyboard order to reading order. Give every icon-only button a `title` tooltip and an accessible name (`aria-label` or `sr-only`); hide decorative graphics. Use Lucide at 16px (`size-4`) and stroke 1.5.
- Use `FOCUS`, `FOCUS_WITHIN`, or `FOCUS_SCENE` (2px solid outline offset 2px; keep `[outline-style:solid]` so `tailwind-merge` retains it).
- Render user content as plain text, keep private fields separate from public records, normalize external URLs to `https://`, and use `rel="noopener noreferrer nofollow ugc"` on user links. Require at least 8 characters for passwords.

### 7.2 Copy standards

- **Headings**: 1–4 words, sentence case, plain nouns or verbs.
- **Helper text and descriptions**: one sentence under 15 words.
- **No paragraphs inside product UI**: never add explanatory blocks, onboarding lectures, or product-explainer sections.
- **Tone**: neutral, direct, confident, institutional-editorial.
- **Strictly forbidden**: storytelling, cute phrasing, marketing buzzwords, em-dash asides (`—`), decorative emoji, uppercase eyebrows, arrows on CTAs, and placeholder text.
- **Separators and dates**: reserve middle dots (`·`) for compact masthead context lines (at most two to three explicit facts where every number names what it counts); render dates with `RelativeTime`.

## 8. Motion and View Transitions

Use 120ms ease-out for colour and border changes, `--ease-out` (0.2, 0.7, 0.2, 1) on entry, and `--ease-in` (0.4, 0, 1, 1) on exit. Lift folder inserts 5px over 200ms on hover or focus (edges `field` on hover, `ink` on focus and press). Keep menu motion small.

Following a tab slides its 2px ink rule from the old tab to the new one in 220ms (`tab-line`, only on a tab press); the labels don't move. Nothing on a page shifts after it is shown: the target is a layout shift of 0.

Return a fragment with top-level named React `ViewTransition` elements (`site-header` z 10; `masthead-text`, `page-content`, `card`, `home-copy` z 3; `scene` z 2; `paper` z 1). Keep wrapping DOM out of route layouts and leave `:root` uncaptured so the live fixed `Backdrop` stays continuous underneath. Synchronize horizon and paper glides over ~460ms; disable motion cleanly under `prefers-reduced-motion: reduce`.

| Form | Named ViewTransition groups alongside `site-header` |
| --- | --- |
| Home | `scene`, `home-copy` |
| Masthead | `masthead-text`, `paper`, `page-content` |
| Card | `card` |

## 9. Review before release

Verify key pages and states across 390px, 768px, 1024px, and 1440px in both day and night modes: sky contrast (>= 4.5:1 on masthead, header, hero, auth, onboarding), typography (zero stray Doto or > 13px mono), copy conciseness, keyboard focus, empty/loading/error states, direct and intercepted dossier navigation, and zero horizontal overflow. Run `npx tsc --noEmit`, `npm run lint`, and `npm run build` before shipping.
