# DESIGN.md

Stanford Startup Central is **one world** built from **two surfaces**: the **Scene** (the Stanford campus sky drawn in halftone dots, following real Stanford time) and **Paper** (warm off-white stock, crisp ink, hairline rules, and gold as the sole accent).

- **Identity elements kept everywhere:** halftone dot scene (sky, palms, Stanford skyline), Doto dot-matrix readouts, paper and ink, letter folders and white dossier records, four-segment stage track, solid gold `Raising` label, and mosaic gold as the only accent hue.
- **Hierarchy rule:** the product loop sets every screen — founders list startups and post updates; students and investors browse, follow, read, and maintain profiles. Anything that does not help a person browse, follow, post, read, or complete their profile does not belong on screen.

---

## 1. Two surfaces

| Surface | Role | Rules |
| --- | --- | --- |
| **Scene** | Atmosphere, place, arrival, and top-of-page framing. | Halftone dot sky + palms + Stanford skyline following Stanford time (`lib/sky-time.ts`). Never holds body prose, forms, filters, or dashboards — only the shared header, the homepage hero overlay, and a masthead's title + quiet context line. |
| **Paper** | Every reading, browsing, form, and working area. | Full-width warm off-white surface below the masthead horizon on browse/work pages, or one compact centered card on single-task backdrop pages. Paper **never** floats as a full-page box on the sky; content **never** sits directly on the sky. |

Day and night follow sunrise and sunset at Stanford (`37.43° N, 122.17° W`, computed locally in `lib/sky-time.ts`), and the header's sun/moon toggle switches modes for the rest of the visit (`sessionStorage` key `sky-override`; `?time=day` / `?time=night` overrides for testing). Paper always stays clearly light — slightly warmer and dimmer at night so it never glares against the night sky.

---

## 2. Three scene forms

Every route uses exactly one `PageFormKind` (`"home" | "masthead" | "card"`, declared via `<PageForm form={...} />` in `lib/page-form.ts`):

### 2.1 Full scene (`home`)
- **Routes:** `/` only (`app/page.tsx`, `components/home/hero.tsx`).
- **What it shows:** The full-viewport interactive WebGL halftone Stanford scene (`components/skyline/` — Memorial Church, Hoover Tower, the Dish, palms at multiple depths, full moon at night or low golden-hour sun by day, and the interactive About sign on the plaza), with the shared header fixed at top and the hero title, tagline, primary actions, and student-led line anchored in the lower-left vignette.
- **Rules:** No scroll sections, no footer (the disclaimer lives inside the About dialog). Homepage dot art, animations, and About sign geometry stay untouched.

### 2.2 Masthead (`masthead`)
- **Routes:** Every browse and work page — `/startups`, `/startups/[slug]`, `/dashboard`, `/dashboard/*`, `/privacy`, 404, and error screens (`components/masthead-page.tsx`).
- **Band geometry:** Full-width sky band at the top of the page, height `--mh` (includes the 64px header):
  - Phone (`< 640px`): **`176px`**
  - Tablet (`640px–1023px`): **`240px`**
  - Desktop (`>= 1024px`): **`280px`**
- **Visual composition:** Muted day/night sky compressed vertically into `[0, H]` so golden hour's warm amber band rests directly on the horizon; palms anchored at the left and right edges with trunks meeting the horizon; a faint halftone Stanford skyline silhouette (arcade roofline, Memorial Church pediment, Hoover Tower) standing on the horizon toward the right so the left-aligned masthead text stays completely clear and readable.
- **Masthead content:** Aligned to the 1200px grid (`CONTAINER`):
  - **Title:** Doto light dots (`paper-board`), `36 / 52 / 64px` (`leading-[0.95]`) so even wrapped titles fit cleanly inside the compact `176px` phone masthead band. Renders as `<h1>` by default; on full-page dossier routes (`/startups/[slug]`), pass `titleAs="p"` with `"Startups"` and an `"All startups"` link in `context` so the startup name remains the page `<h1>`.
  - **Context line (optional):** IBM Plex Mono `13 / 20`, `paper-board` at `90%` opacity with a subtle dark readability halo (`[text-shadow:0_1px_8px_rgb(4_6_11/0.85)]`) so thin mono strokes stay crisp over golden-hour amber dots. One short quiet line (counts, account summary, or back link).
- **Below the horizon (`y = --mh`):** Plain full-width `paper` surface (`bg-paper`) extending to the bottom of the page behind `page-content`, with page content laid out on the centered 1200px grid and `SiteFooter` at the bottom.

### 2.3 Backdrop card (`card`)
- **Routes:** Short single-task pages — sign in, sign up, onboarding, password reset, email confirmation, and auth error (`components/card-page.tsx`).
- **Visual composition:** Full-viewport muted sky (`horizon` at viewport bottom), a larger faint halftone skyline silhouette standing along the bottom horizon, and palms framing the viewport left/right sides (brighter than dark side gutters so wide monitors read lush and intentional, never as dark bars).
- **Card surface:** One compact paper card centered horizontally and vertically below the header (`bg-paper-board`, `rounded-paper` 2px, `shadow-card`, `24px` phone / `32px` desktop padding). Widths: `sm` (`440px`), `md` (`520px`, default), `lg` (`640px`). Optional quiet footer renders **inside** the card's bottom rule, never directly on the sky.

### 2.4 Shared Backdrop canvas (`components/backdrop/`)
- **Single instance:** Mounted once in `app/layout.tsx` (`fixed inset-x-0 top-0 -z-10 h-lvh w-full`), `aria-hidden`, `pointer-events-none`. Never remounts between routes.
- **Grid parity:** Uses the exact dot grid as the homepage (`5 CSS px`, `4 CSS px` on phones, snapped to integer device pixels).
- **Form transitions:** Subscribes to `lib/page-form.ts` and `mastheadHeight(width)` from `lib/layout.ts`. Glides horizon, skyline, and palms smoothly (~460ms) **only** while `:active-view-transition` is active (and reduced motion is off); otherwise snaps immediately.
- **Efficiency & fallbacks:** 15fps palm sway; in `masthead` form, scissors drawing to `[0, H]` and pauses sway via `IntersectionObserver` when scrolled out of view (never a scroll listener). Also pauses when hidden, under `home`, under open dialogs/menus, or with `prefers-reduced-motion: reduce`. Falls back to a 2D canvas still (`components/backdrop/still.ts`, `?backdrop=still`) matching all three forms, then to the CSS `--sky-gradient` on `<html>`. `?debug=sky` shows live renderer telemetry.

---

## 3. Colour & contrast

Tokens live in `tailwind.config.ts` and `app/globals.css`. Every contrast ratio below is WCAG 2.x verified against the darker night paper surface (`#E9E5DD`) and night sheet (`#FDFBF7`).

### 3.1 Paper surfaces (day & night tints)

Paper tokens use RGB channels (`--c-paper`, etc.) toggled via `html[data-sky="night"]`, set synchronously before first paint by `PAPER_TINT_SCRIPT` (`lib/paper-tint.ts`) and synchronized by `<PaperTint />` (`components/paper/tint.tsx`).

| Token | Tailwind | Day | Night | Use |
| --- | --- | --- | --- | --- |
| `paper` | `bg-paper` | `#F0EFEB` | `#E9E5DD` | Full-width page paper background (warm light off-white, never cream). |
| `paper-board` | `bg-paper-board` | `#F8F7F4` | `#F2EFE9` | Folder front covers, backdrop cards, dashboard tiles, profile cards, composer boxes. |
| `paper-back` | `bg-paper-back` | `#E7E4DD` | `#E0DBD2` | Folder back panels and tabs, subtle pressed surfaces. |
| `paper-sheet` | `bg-paper-sheet` | `#FFFFFF` | `#FDFBF7` | Dossier records, folder peeking sheets, inputs, selects, menus, dialogs, toasts. |
| `paper-wash` | `bg-paper-wash` | `#F5F4F0` | `#F4F1EB` | Hover and active row states on white/board paper (menus, lists, subtle buttons). |

### 3.2 Ink & rules

| Token | Hex | Contrast (night paper / sheet) | Use |
| --- | --- | --- | --- |
| `ink` | `#1C1B19` | **13.70:1** / 16.65:1 | Primary text, headings, primary button fill, active folder edges. |
| `ink-2` | `#56524B` | **6.18:1** / 7.51:1 | Secondary text: one-liners, ledes, field labels, muted nav/button text. |
| `ink-3` | `#625D55` | **5.20:1** / 6.32:1 | Metadata in mono: dates, counts, hints, placeholders, disabled text (12px min). |
| `field` | `#7A756C` | **3.64:1** / 4.43:1 | Interactive control borders (inputs, selects, menus, chips, off switch track; ≥3:1 non-text AA). |
| `rule-strong` | `#B7B2A9` | — | Structural frames that must be seen: tile grids, menu/toast borders, folder hairlines, empty frames. |
| `rule` | `#D3CFC7` | — | Subtle hairlines: list dividers, record rows, footer rule, empty stage segments. |

### 3.3 The accent (gold only)

Gold is the **only** chromatic accent. Never introduce a second brand accent colour.

| Token | Hex | Contrast | Use |
| --- | --- | --- | --- |
| `gold` | `#D6AF4D` | **8.28:1** (`ink` on `gold`) | Solid fills only: `Raising` label, active Raising filter, emblem accent dots, active tile/stats dot, profile completeness meter fill. Never text on paper. |
| `gold-ink` | `#7A5A12` | **5.07:1** night paper / 6.16:1 sheet | Gold as stroke or text on paper: keyboard focus ring (`outline-gold-ink`), link hover underline, rare emphasized text. |

### 3.4 Status colours

| Token | Hex | Contrast (night paper / sheet) | Use |
| --- | --- | --- | --- |
| `danger` | `#A3301E` | **5.57:1** / 6.78:1 | Validation errors, destructive buttons/confirmations, danger toasts. |
| `ok` | `#3D6B3A` | **4.97:1** / 6.04:1 | Saved/confirmed indicators, completed upload/step checks, success toasts. |

### 3.5 Light UI on the sky

Used exclusively in the header (`SiteNav`), homepage hero (`Hero`), and masthead (`MastheadPage`):
- Primary text & Doto titles: `text-paper-board` (`#F8F7F4` day / `#F2EFE9` night) — **10.89:1–17.54:1** across night and golden-hour skies.
- Masthead context line: `text-paper-board/90` with `[text-shadow:0_1px_8px_rgb(4_6_11/0.85)]` — **9.3:1–13.5:1+** across golden-hour amber and night skies so thin 13px mono glyphs never break up over lit halftone dots.
- Secondary header links: `text-paper-board/[0.62]` (hover full `text-paper-board`) — **5.55:1+** across all sky bands.
- Sky focus ring (`FOCUS_SCENE`): `2px solid #E8C062` (mosaic gold), `outline-offset: 2px`.

---

## 4. Typography

Self-hosted with `next/font/google` (`lib/fonts.ts`), exposed on `<html>` via `PAPER_FONT_VARS`:

| Role | Face | Tailwind | Rules |
| --- | --- | --- | --- |
| **Readouts** | **Doto** (`ROND` 100, wght 700) | `font-dots` | **Only** for page titles (hero & masthead) and big numeric readouts (e.g. profile completeness `%`). Always set `[font-variation-settings:'ROND'_100]` so glyphs render as round dots matching the halftone art. |
| **Headings, body & UI** | **Schibsted Grotesk** (variable 400–900) | `font-sans` | One grotesk family for all headings, startup/person names, prose, buttons, and inputs; hierarchy comes from size and weight. |
| **Records & metadata** | **IBM Plex Mono** (400 / 500 / 600) | `font-mono` | Field labels, record labels, masthead context lines, counts, dates, hints, counters, and the `Raising` stamp. Sentence case, **never** ALL CAPS; tabular figures by default. |

### 4.1 Type scale (px)

| Step | Face | Size / Leading | Weight / Tracking | Use |
| --- | --- | --- | --- | --- |
| **Masthead / Hero** | Doto | `64 / 61` desktop · `52 / 49` tablet · `36 / 34` masthead phone (`40 / 38` hero phone, `leading-[0.95]`) | `700` | Masthead page titles and homepage title (`paper-board` on sky). |
| **Big number** | Doto | `36 / 36` or `40 / 40` | `700` | Profile completeness `%` readout (`ink` on paper). |
| **H1** | Schibsted | `36 / 40` (`30 / 34` phone) | `700`, `-0.02em` | Dossier startup name, card page titles, notice headings. |
| **H2** | Schibsted | `24 / 30` | `650`, `-0.015em` | Major page sections (Updates, Following, Profile sections). |
| **H3** | Schibsted | `18 / 24` | `600`, `-0.01em` | Update titles, tile/card titles, sub-sections (folder tab names at `14 / 18`). |
| **Lede** | Schibsted | `18 / 28` | `400` | Dossier one-liner, hero tagline. |
| **Body** | Schibsted | `16 / 26` | `400` | Update bodies, descriptions, prose (`max-w-[66ch]`). |
| **UI** | Schibsted | `15 / 22` | `400–600` | Folder one-liners, nav links (`500`), buttons (`600`), inputs (`400`). |
| **Small** | Schibsted | `14 / 20` | `400–600` | Secondary controls, menu items, chips (`600`), inline errors, descriptions. |
| **Context** | Plex Mono | `13 / 20` | `400` | Masthead context line, stats line, numeric record values. |
| **Label** | Plex Mono | `12 / 16` | `500` | Form field labels, dossier record labels. |
| **Meta** | Plex Mono | `12 / 16` | `400` | Dates, counts, hints, character/word counters, footer text. |
| **Stamp** | Plex Mono | `11 / 16` | `600` | `Raising` label, `"Soon"` disabled tags. |

Headings are sentence case and stand cleanly on their own — no ALL-CAPS eyebrows above, no middle-dot meta strings (separate lists with commas).

---

## 5. Layout, grid, shape & depth

Geometry constants live in `lib/layout.ts` and mirror `--mh` in `app/globals.css`.

### 5.1 Container & responsive 12 / 8 / 4 grid

| Breakpoint | Columns | Gutter | Horizontal padding | Inner content max width | Masthead `--mh` |
| --- | --- | --- | --- | --- | --- |
| Phone (`< 640px`) | 4 | `16px` (`gap-4`) | `20px` (`px-5`) | `100%` | `176px` |
| Tablet (`640px–1023px`) | 8 | `24px` (`gap-6`) | `32px` (`px-8`) | `100%` | `240px` |
| Desktop (`>= 1024px`) | 12 | `32px` (`gap-8`) | `48px` (`px-12`) | `1200px` (`max-w-[1296px]` border-box) | `280px` |

- **Edge alignment:** `HEADER_ROW`, `MastheadPage`'s `masthead-text`, `page-content`, and `SiteFooter` all share `CONTAINER` (`mx-auto w-full max-w-[1296px] px-5 sm:px-8 lg:px-12`), so the left and right edges align pixel-for-pixel across every route.
- **Common grid splits:**
  - Catalogue folders: `3 / 2 / 1` columns (`gap-x-8 gap-y-10`).
  - Dashboards (Founder, Investor, Student): `GRID_12` — `lg:col-span-8` primary workspace (tabs, feed, following, or dossier editor) + `lg:col-span-4` aside (profile card, completeness meter, or live folder preview).
  - Measures: prose `max-w-[66ch]`, standard forms `max-w-[640px]`, dossier record `max-w-[880px]`, compact card pages `440 / 520 / 640px`.

### 5.2 Spacing rhythm (4 / 8px scale)

Use multiples of `4px` and `8px`: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64`.
- Paper top inset below masthead: `32px` phone / `40px` tablet / `48px` desktop (`pt-8 sm:pt-10 lg:pt-12`).
- Section rhythm (`SECTION_RHYTHM`): `32px` phone / `40px` tablet / `48px` desktop (`space-y-8 sm:space-y-10 lg:space-y-12`).
- Form fields stack `20px` apart (`space-y-5`); label-to-input gap `6px`; footer clearance `64px` (`pt-16`).

### 5.3 Stacking layers (bottom to top)

1. `Backdrop` canvas (`-z-10`, `fixed`, `h-lvh`).
2. `paper` full-width surface (`z-0`, `absolute`, `top: var(--mh)` to bottom of `body`).
3. `page-content` or `card` (`z-10`, in-flow).
4. `masthead-text` (`z-20`, in-flow `h-[calc(var(--mh)-4rem)]`).
5. `SiteNav` header (`z-30`, fixed on homepage, relative in-flow elsewhere).
6. `ToastProvider` notification region (`z-50`, fixed bottom-right).
7. Portaled menus and native top-layer `<dialog>` overlays (dossier modal, phone menu, About dialog, confirmations).

### 5.4 Radii, borders & shadows

- **Radii by material:**
  - Paper surfaces (`rounded-paper`, **`2px`**): backdrop cards, folder covers, dossier sheets, tiles, profile cards, marks, labels, toasts, dialogs.
  - Interactive controls (`rounded-control`, **`6px`**): buttons, inputs, textareas, selects, menu triggers/contents, choice chips, choice cards, file upload dropzones, toggles.
  - Round (`rounded-full`): status dots, switch tracks/knobs, and circular monogram badges only.
- **Borders:** `1px` hairlines only (`border-rule`, `border-rule-strong`, `border-field`). Never heavy borders, gradient blobs, or glassmorphism.
- **Shadows (only when paper lifts above another surface):**
  - `shadow-card`: compact card on the muted sky (`0 1px 1px rgb(2 3 8 / 0.28), 0 4px 12px -4px rgb(2 3 8 / 0.36), 0 28px 64px -24px rgb(2 3 8 / 0.72)`).
  - `shadow-sheet`: dossier record and modal dialogs over paper (`0 1px 2px rgb(28 27 25 / 0.06), 0 24px 56px -24px rgb(28 27 25 / 0.35)`).
  - `shadow-menu`: dropdown menus, popovers, and floating toasts (`0 1px 2px rgb(28 27 25 / 0.08), 0 12px 28px -12px rgb(28 27 25 / 0.30)`).
  - `shadow-scene`: paper over the homepage scene — About dialog, sign hover caption (`0 24px 64px -24px rgb(0 0 0 / 0.6)`).
  - Folders cast one soft paper drop-shadow; tiles, inputs, selects, chips, and buttons carry no shadow.

### 5.5 Iconography

- **One set:** `lucide-react` exclusively.
- **One weight:** `strokeWidth={1.5}` everywhere (small `14px` checkmarks inside compact chips/labels may use `strokeWidth={2}` for legibility).
- **Sizes:** `16px` inside buttons/inputs/inline links, `18px` inside 36px icon buttons, `20px` inside tiles/empty/mobile rows, `14px` for chevrons/external link indicators (`ArrowUpRight`). Never append decorative arrows to CTA buttons.

---

## 6. Components & states

All shared UI primitives live in `components/paper/` and page shells live in `components/`.

### 6.1 Universal interaction states

Every interactive primitive MUST cleanly implement all applicable states:
- **Default:** crisp hairline border (`field` or `ink`), high-contrast ink on paper (`paper-sheet` or `paper-board`).
- **Hover:** `120ms ease-out` color/border shift (`ink-2` border or `paper-wash` fill); no jumpy transforms on buttons/inputs.
- **Focus (`:focus-visible`):** `2px solid` ring (`FOCUS` on paper: `gold-ink`; `FOCUS_SCENE` on sky: `#E8C062`), `outline-offset: 2px`. Always write `[outline-style:solid]` (tailwind-merge 3 strips bare `outline`).
- **Active / pressed:** subtle grounded feedback (`paper-back` wash or deepened ink fill); toggles expose `aria-pressed` / `aria-checked`.
- **Disabled:** visibly off without looking like a faded primary — transparent fill, `1px dashed rule-strong` border, `ink-3` text, `cursor-not-allowed`. Never disable a form's submit button just because fields are empty; validate on submit.
- **Loading / busy:** `aria-busy="true"`, label transitions in place (e.g. `"Saving…"` / `"Uploading…"`) without width jump; pointer events suppressed.
- **Error:** `border-danger`, message in Small `14px` `text-danger` linked via `aria-describedby` and announced in an `aria-live="polite"` region.
- **Success:** `text-ok` / `border-ok/50` sparingly for confirmed saves, completed uploads, and ok toasts.
- **Touch targets:** minimum `44px` (`[@media(pointer:coarse)]:min-h-11`) on every interactive element.

### 6.2 Page shells & navigation
- **Header (`SiteNav`, `components/site-nav.tsx`, `components/nav/*`):** One `64px` light-on-sky bar aligned to `HEADER_ROW` on every page (fixed on `/`, relative in-flow elsewhere; scrolls with the page). Left: site name (`17 / 24 650`). Right (`>= 768px`): sun/moon toggle, Browse startups, and Sign in or Dashboard + account menu (`getViewer()` inside `<Suspense>`). Current section indicated by colour only (`aria-current="page"`). Below `768px`: full-screen `paper` modal menu (`MobileMenu`) with Browse startups, account actions, About, and sun/moon switch.
- **Masthead shell (`MastheadPage`, `components/masthead-page.tsx`):** Fragment of top-level `<ViewTransition>`s (`site-header`, `masthead-text`, `paper`, `page-content`) + `<PageForm form="masthead" />`.
- **Card shell (`CardPage`, `components/card-page.tsx`):** Fragment of top-level `<ViewTransition>`s (`site-header`, `card`) + `<PageForm form="card" />`.
- **Footer (`SiteFooter`, `components/site-footer.tsx`):** `1px rule` top border, IBM Plex Mono `12px` `ink-3`, verbatim Stanford Founders Club disclaimer and `Privacy` link. Omitted on `/`.

### 6.3 Form & action controls (`components/paper/`)
- **`Button` (`button.tsx`):** Variants `primary` (`ink` fill / `paper-board` text, at most one per view), `secondary` (`1px ink` border), `quiet` (borderless, `paper-wash` hover), `danger` (`1px danger` border), plus `scene` mode for sky buttons. Sizes `md` (40px), `sm` (36px), `xs` (32px); `loading` state supported.
- **`Field`, `Input`, `Textarea` (`field.tsx`):** Mono `12px` label above (`6px` gap), `paper-sheet` surface, `1px field` border, `rounded-control`, `40px` tall (`min-h-[144px]` resizable for textarea). Supports `hint`, `error`, `success`, and right-aligned live character/word `counter` linked via `aria-describedby`.
- **`Select` (`select.tsx`):** Native `<select>` styled identically to `Input` (`paper-sheet`, `1px field`, `rounded-control`, `40px`), custom `14px` Lucide `ChevronDown` (`strokeWidth={1.5}`), label/hint/error/disabled states.
- **`Menu` (`menu.tsx`):** Radix dropdown on `paper-sheet`, `1px rule-strong`, `rounded-control`, `shadow-menu`, `36px` rows (`paper-wash` hover, right check on selected item).
- **`ChipGroup` (`chips.tsx`):** Accessible multi-select chip group (real checkbox/toggle semantics, keyboard navigation). Off: `paper-sheet` + `1px field` border. Selected: `ink` fill + `paper-board` text + check. Disabled `"Soon"` options render with dashed `rule-strong` border, `ink-3` text, subtle `"Soon"` mono stamp, non-interactive and excluded from values.
- **`ChoiceList` (`choice-list.tsx`):** Generalized N-option selectable radio card list (2, 3, or more options for account type selection and onboarding). `paper-sheet` / `paper-board` cards, `rounded-control`, title + description, crisp `ink` selected border/indicator, optional disabled `"Soon"` support.
- **`FileUpload` (`file-upload.tsx`):** Reusable paper dropzone + browse control for both startup logos (PNG/JPEG/WebP, 1 MB) and student resumes (PDF, 5 MB). Shows file type/size hint, selected filename/size or preview, uploading/loading state, inline error, ok state, and Replace / Remove actions.
- **`Toggle` / `Switch` (`toggle.tsx`):** Raising filter toggle (`aria-pressed`; off `1px field`, on solid `gold` + `ink` + check) and `36×20` round switch (`field` off, `ink` on, `paper-sheet` knob, explicit text state beside it).
- **`Tabs` (`tabs.tsx`):** `40px` tab row over a `1px rule` line; active tab marked by `ink` colour (no heavy underline bar). Used across all three dashboards (Founder, Investor, Student).

### 6.4 Startups, identity & feedback (`components/paper/`)
- **`StartupFolder` (`folder.tsx`, `folder.module.css`):** Letter folder in paper stock: `paper-back` cut angled tab (placed across 5 grid offsets, wrapping full startup name), tilted `paper-sheet` peeking 10px, `paper-board` front cover (`2px` radius, `20px` pad) with `72px` `StartupMark`, `RaisingLabel`, full one-liner, `StageTrack`, and comma-separated sectors. Hover/focus turns hairlines to `ink` and lifts the sheet `5px`.
- **`Dossier` (`dossier.tsx`):** White `paper-sheet` record (`max-w-[880px]`, `2px` radius, `shadow-sheet`). Opens as a native modal `<dialog>` (`dialog.tsx`) with soft backdrop blur/dim from the catalogue, or sits directly on `paper` at `/startups/[slug]`. Head (`88px` mark, H1 name, Lede one-liner, Follow/Copy/Website/Demo actions), two-column label/value record table (Stage, Raising, Sectors, Looking for, Location, Founded, Team, Founders with name/role/affiliation/LinkedIn), description, and newest-first Updates feed.
- **`StageTrack` (`marks.tsx`):** Four segments (Idea, Pre-seed, Seed, Series A+), `ink` filled through current stage, `rule-strong`/60% empty, bold stage name beside it (`aria-hidden` segments, accessible label on text).
- **`RaisingLabel` (`marks.tsx`):** Solid `gold` fill, `ink` text `"Raising"`, Plex Mono `11/16 600`, `2px 6px` pad, `rounded-paper`. Never outlined, no icon.
- **`StartupMark` (`mark.tsx`, `emblem-dots.ts`):** Square `paper-sheet` frame (`72px` folder, `88px` dossier, `40px` list) with `1px` inset `rule` border and `2px` radius: blurred self-backdrop behind contained logo, or deterministic `11×11` symmetric `ink`/`gold` halftone dot emblem when no logo exists.
- **`Monogram` (`monogram.tsx`):** Crisp initials avatar in paper/board/gold styling across configurable sizes (`sm`, `md`, `lg`).
- **`ProfileCard` (`profile-card.tsx`):** Compact `paper-board` summary card for dashboard asides: `Monogram`, display name, account type label, concise metadata rows, optional completeness `Meter` slot, and Edit / Settings action links.
- **`StepTrack` (`step-track.tsx`):** Onboarding progress indicator reusing `StageTrack`'s crisp segmented visual rhythm (`completed`, `current` with `aria-current="step"`, `upcoming`).
- **`Meter` (`meter.tsx`):** Profile completeness meter pairing a Doto `%` big-number readout, thin paper track (`rule`) with solid `gold` fill bar, and optional direct checklist links to incomplete profile items.
- **`ToastProvider` / `useToast` (`toast.tsx`):** Mounted once in `app/layout.tsx`. Polite `aria-live` floating paper notifications (`paper-sheet`, `rounded-paper`, `shadow-menu`) in `default`, `ok`, and `danger` tones with auto-dismiss (paused on hover/focus), dismiss button, Escape support, and reduced-motion safety.
- **`Dialog` (`dialog.tsx`, `dialog.module.css`):** Native top-layer modal `<dialog>` with focus trap, Escape/outside-click close, focus return, and quick paper rise/fade motion.
- **`EmptyState` (`empty.tsx`) & `Notice` (`notice.tsx`):** Never leave an empty page blank. One plain sentence, one clear action, and either the dashed empty folder (catalogue) or a subtle `5×3` `ink-3` dot patch (dashboards, notices, 404/error). No mascots, stock illustrations, or emoji.
- **`TileGrid` / `Tile` (`tiles.tsx`):** Printed-form `paper-board` cell grid divided by `1px rule-strong` lines with `20px` icon, title, and mono status line led by a `6px` status dot.
- **`Skeleton`, `SkeletonText`, `SkeletonCard`, `SkeletonRow` (`skeleton.tsx`):** Static `rule`-toned paper placeholders matching real component geometry. Subtle or no shimmer.

---

## 7. Accessibility & copy

### 7.1 Accessibility
- WCAG 2.1 AA contrast across all text (≥4.5:1) and interactive boundaries/focus rings (≥3:1) in both day and night paper tints and across all sky bands (§3).
- Visible focus ring on every interactive control (`FOCUS` / `FOCUS_SCENE`).
- Native modal dialogs trap focus, close on Escape, return focus to trigger, and carry `aria-labelledby` / `aria-label`.
- Every form control has a programmatic `<label>`, `aria-describedby` linking hints/counters/errors, `aria-invalid` on error, and live error announcements.
- Decorative surfaces (`Skyline`, `Backdrop`, dot patches, halftone emblems, stage segments) are `aria-hidden="true"`.
- Touch targets ≥44px on coarse pointers; layouts survive 200% browser zoom without horizontal overflow or clipping.

### 7.2 Copy
- Short, plain, specific, sentence case, active voice.
- Buttons state the exact action (`"Save changes"`, `"Post update"`, `"Upload resume"`, `"Follow"`).
- Errors state what happened and how to fix it. Describe only features that exist (mark upcoming options strictly as disabled `"Soon"` chips/choices where specified).
- Verbatim disclaimer: `"A student-led project of Stanford Founders Club. Not an official Stanford University website."`

### 7.3 Never
- Never float a full-page paper box over the sky.
- Never place reading content, forms, or footers directly on the sky.
- Never use dark/slate backgrounds for paper pages or cream/yellowed paper.
- Never add a second brand accent colour.
- Never use glassmorphism, gradient blobs, heavy borders, decorative emoji, mascots, or generic identical rounded cards with soft grey shadows.
- Never use ALL-CAPS labels, eyebrows over headings, middle-dot meta strings, or arrows appended to CTA buttons.
- Never use a scroll listener in the Backdrop (use `IntersectionObserver`).

---

## 8. Motion & View Transitions

Motion is purposeful, directional, and short (**120–500ms**). No geometry morphs, colour flashes, or inversions. Leaving elements move downward; arriving elements move upward.

### 8.1 Micro-interactions
- Colour and border shifts: `120ms ease-out` (`duration-120`).
- Menus and popovers: `120ms` fade + `4px` rise.
- Folder hover/focus: peeking sheet rises `5px`, `200ms --ease-out` (`cubic-bezier(0.2, 0.7, 0.2, 1)`).
- Modal dialogs / dossier overlay: open `180–220ms --ease-out` (`12px` rise); close `160ms --ease-in` (`cubic-bezier(0.4, 0, 1, 1)`, `8px` down).

### 8.2 Page View Transitions (Next.js 16 + React 19.3)

Built on React's `<ViewTransition>` and CSS View Transitions in `app/globals.css`:
- `:root { view-transition-name: none }` keeps the root uncaptured so the live fixed `<Backdrop>` canvas renders continuously beneath every transition while its horizon, skyline, and palms glide in sync (~460ms).
- Each page shell renders a **Fragment of top-level `<ViewTransition>` elements** with **no wrapping DOM element above them** (required by React 19.3 so enter/exit/share animations activate):
  - `Home`: `site-header`, `scene`, `home-copy`
  - `MastheadPage`: `site-header`, `masthead-text`, `paper`, `page-content`
  - `CardPage`: `site-header`, `card`
- `<PageForm form={...} />` (`lib/page-form.ts`) runs in `useLayoutEffect` (flushed synchronously inside `document.startViewTransition`'s update callback before new snapshots are captured), setting `html[data-form]`, and — only while `:active-view-transition` is active — `html[data-vt-from]` and `html[data-vt]="<from>-<to>"` (cleared after ~900ms, or cleared immediately on non-VT `popstate` navigations) while notifying `Backdrop`.
- **Group stacking order (`z-index`):** `paper: 1`, `scene: 2`, `masthead-text` / `page-content` / `card` / `home-copy`: `3`, `site-header`: `10`. Every named group sets `animation: none` so the browser never stretches or morphs bounding boxes.

| Transition (`html[data-vt]`) | Duration | Choreography |
| --- | --- | --- |
| **`home-masthead`** | ~500ms | `home-copy` fades down 12px (180ms); `scene` bottom clip rises from viewport bottom to `--mh` while buildings sink 12px and fade out with a top-feathered mask across the header band (460ms); `paper` rises in exact lockstep beneath the horizon (460ms); `masthead-text` (delay 200ms) and `page-content` (delay 240ms) fade up 8px; live `Backdrop` horizon & palms glide into masthead form. |
| **`masthead-home`** | ~500ms | `masthead-text` and `page-content` fade out (140ms); `paper` clips downward with the descending horizon (420ms); `scene` expands from `--mh` to full viewport rising into place (440ms, delay 40ms); `home-copy` rises 12px late (delay 240ms); live `Backdrop` glides back to hero poses. |
| **`masthead-masthead`** | ~240ms | `paper`, header, and masthead backdrop hold completely still; `masthead-text` and `page-content` cross-fade cleanly (`old` 120ms, `new` 170–180ms after 60ms, `mix-blend-mode: plus-lighter`, full container width + `height: auto` to prevent stretching). |
| **`masthead-card`** | ~460ms | `masthead-text` and `page-content` fade out (140ms); `paper` sinks with the descending horizon (420ms); `card` rises 16px and fades in (delay 160ms); live `Backdrop` lowers horizon to viewport bottom and brightens side palms. |
| **`card-masthead`** | ~480ms | `card` fades out sinking 8px (180ms); `paper` rises with the ascending horizon to `--mh` (420ms, delay 40ms); `masthead-text` (delay 180ms) and `page-content` (delay 220ms) fade up 8px; live `Backdrop` glides to masthead band. |
| **`home-card`** | ~460ms | `home-copy` fades down 12px (180ms); `scene` dissolves out (360ms) into the muted sky backdrop; `card` rises 16px and fades in (delay 160ms). |
| **`card-home`** | ~500ms | `card` fades out sinking 8px (180ms); `scene` fades in (360ms, delay 80ms); `home-copy` rises 12px (delay 240ms). |
| **`card-card`** | ~240ms | Sky holds steady; `card` cross-fades cleanly in place (`old` 120ms, `new` 180ms after 60ms, full width + `height: auto`, zero size morph). |

- **Browser Back / Forward:** Next.js handles `popstate` without view transitions; the page swaps cleanly over the persistent live sky and `Backdrop` snaps directly to the target form.
- **Reduced motion (`prefers-reduced-motion: reduce`) & unsupported browsers:** All View Transition animations are `none` (`0s`), micro-motion drops to opacity-only ≤150ms, and the Backdrop renders a single still frame.

---

## 9. Core files

- **Tokens & CSS:** `tailwind.config.ts`, `app/globals.css`, `lib/fonts.ts`, `lib/paper-tint.ts`, `components/paper/tint.tsx`, `components/paper/tokens.ts`.
- **Layout & page forms:** `lib/layout.ts`, `lib/page-form.ts`, `components/masthead-page.tsx`, `components/card-page.tsx`.
- **Navigation & chrome:** `components/site-nav.tsx`, `components/nav/*`, `components/site-footer.tsx`, `app/layout.tsx`.
- **Sky & homepage:** `components/backdrop/*` (shared three-form canvas + 2D still), `components/skyline/*` and `components/home/hero.tsx` (homepage full scene).
- **Paper UI library:** `components/paper/*` (`button`, `field`, `select`, `menu`, `chips`, `choice-list`, `file-upload`, `toggle`, `tabs`, `folder`, `dossier`, `marks`, `mark`, `emblem-dots`, `monogram`, `profile-card`, `step-track`, `meter`, `toast`, `dialog`, `empty`, `notice`, `tiles`, `skeleton`).
