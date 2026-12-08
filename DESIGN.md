# DESIGN.md

Stanford Startup Central has two visual systems. Every page belongs to exactly one.

| System | Pages | Character |
| --- | --- | --- |
| **Marketing** (halftone dot art) | `/` landing, `/startups` catalogue and dossiers, `/auth/*`, `/privacy`, 404 and error pages | The campus at night or in golden hour, drawn in dots. Atmospheric, restrained, follows the site's day/night. |
| **App** (graphite ASCII) | `/dashboard/**` | A well-made terminal. Graphite greys on near-black, monospace labels, 1px lines, gold used sparingly. The same by day and night. |

The product loop decides the hierarchy on every screen: founders post, investors follow and read. If an element doesn't help someone browse, follow, post or read, cut it.

Shared rules for both systems are at the end (accessibility, copy, motion, focus).

---

## 1. Marketing system: halftone dot art

### 1.1 Principles

1. **The dots are the art.** Scenes, emblems, empty states and the Open Graph image are made of round dots on a fixed grid. No flat fills for illustration, no gradient blobs, no glassmorphism as decoration.
2. **Night and golden hour, never "light mode".** Both scenes are dark. Night is navy with warm white and pale gold; golden hour is deep blue sky warming to amber at the horizon. UI stays dark in both.
3. **Restraint.** Colour appears where light would fall: the mosaic, lit windows, the sun. Text is white or stone; gold marks focus, the current page and the one most important thing.
4. **Content sits on calm surfaces.** Forms, dossiers and panels use dark, slightly translucent cards so the scene stays visible but never competes.
5. **Never blank.** Every scene has a still and a CSS fallback (see CLAUDE.md, `components/skyline/still.ts`).

### 1.2 Colour tokens

Defined as Tailwind colours under `site.*` (tailwind.config.ts) and as CSS variables in `app/globals.css` (`--site-*`).

| Token | Hex | Use |
| --- | --- | --- |
| `site-ink` | `#04060b` | Night paper: page background behind the hero and sky pages |
| `site-ink-day` | `#05060c` | Golden-hour paper |
| `site-navy` | `#121729` | Night sky, quiet backgrounds |
| `site-card` | `#070a12` (at 70-85% opacity) | Cards, panels, the About plaque (`SKY_CARD`) |
| `site-stone` | `#efe6d2` | Warm white: headings on scenes, dossier sheet text accents |
| `site-sand` | `#d9c3a0` | Sandstone: emblem dots, secondary illustration |
| `site-gold` | `#fde68a` | Focus rings, current page, links on hover (Tailwind `amber-200`) |
| `site-mosaic` | `#e8c062` | Mosaic gold: emblems, the "i" glint, Raising mark, folder glint |
| `site-slate` | `#8a93a6` | Slate: emblem dots, cool shadows |
| `site-amber` | `#f2a65a` | Golden-hour horizon only (scenes, OG image), never UI text |

Text on dark surfaces: `text-white` (headings), `text-zinc-200`/`text-zinc-300` (body), `text-zinc-400` (meta; minimum for small text). Never put body text below `zinc-400` on `#04060b`-`#121729`.

Errors: `text-red-300` on dark cards.

### 1.3 Type

- One family: **Geist Sans** (`font-sans`, `--font-geist-sans`) for everything, **Geist Mono** (`font-mono`) only for index-tab numbers, dossier field labels and dates where alignment helps.
- Scale (px): 12 / 14 / 16 / 18 / 20 / 24 / 30 / 36 / 48 / 60. Body 16, leading 1.6. Headings semibold, `tracking-tight`, leading 1.1.
- Hero heading: 48 (phone) / 60 (desktop), semibold, `tracking-tight`, `leading-none`.
- Line length: 40-72 characters for prose (`max-w-prose` or `max-w-xl`).
- Sentence case everywhere. No all-caps labels except the existing `SKY_LABEL` style, which is used at most once per section and only where it names a real section.

### 1.4 Spacing, radii, elevation

- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96 (Tailwind 1, 2, 3, 4, 6, 8, 12, 16, 24). Page gutters: 20px phone, 32px tablet, 56px desktop.
- Radii: cards and panels `rounded-2xl` (16px); buttons and inputs `rounded-md` (6px); folders `rounded-md` with a tab whose top corners are `rounded-t-md`; chips `rounded-full`. Don't use one radius for everything: hierarchy decides.
- Elevation is light and dark, not grey shadows: `shadow-2xl shadow-black/40` on cards over scenes; folders get a 1px top highlight instead of a shadow.

### 1.5 Components

- **Header** (`components/site-nav.tsx`): site name left; right: sun/moon toggle, "Browse startups", then "Sign in" (signed out) or "Dashboard" and the account menu (signed in). Below `sm`, one row with a menu button that opens a full-screen dot-art menu (focus-trapped, Esc closes, 48px tap targets).
- **Buttons**: shadcn `Button`. Primary (`default`): white on dark. Secondary: `outline`. Gold focus ring `outline-amber-200`, 2px, offset 2px. At most one primary action per view.
- **Cards** (`SKY_CARD` in `components/page-sky/styles.ts`): dark, translucent, `sky-avoid`.
- **Links** (`SKY_LINK`): underlined, gold underline on hover.
- **Folders** (catalogue): a dark folder (`#0f1116` front, `#151821` tab) with an index tab carrying the name; the front shows the logo or emblem, the one-liner, the stage, and a small gold Raising mark. Hover/focus: the tab lifts 2px and a faint gold glint runs once along the top edge. Grid, not rows of identical cards: the tab positions vary by index so the grid reads like a drawer of files.
- **Dossier**: a sheet sliding out of the folder: dark paper (`#0c0e13`), field labels in Geist Mono 12px `text-zinc-400`, values in Geist Sans. Updates timeline newest first with a thin vertical rule and dated entries.
- **StartupEmblem**: a symmetric halftone dot pattern generated from the startup's id in sandstone, gold and slate on a dark tile. Logos replace it when uploaded, shown on a stone tile (`#ece6da`).
- **About sign**: a campus wayfinding sign drawn in dots in the hero, standing near the plaza; its "i" glints now and then. An HTML button sits exactly over it. The panel unfolds from the sign like a plaque opening.
- **Empty states**: one line saying what's missing, one action, and a small patch of halftone (the emblem generator or a CSS dot patch). Never a mascot, never an emoji.

### 1.6 Backgrounds

- Landing: the full WebGL scene.
- Auth, privacy, 404: `PageSky` (sky without buildings; palms on auth pages; gulls by day).
- Catalogue: the **quiet sky**: a static CSS dot grid that follows day/night (navy dots at night, warm amber dots in golden hour), no canvas, so the folders are the focus.

---

## 2. App system: graphite ASCII

Used by everything under `/dashboard`. Independent of the site's day/night: no sky, no toggle, no canvas.

### 2.1 Principles

1. **Calm, precise, quiet.** Like a terminal someone cared about. Everything aligns to a 4px grid; borders are 1px; nothing glows except gold focus.
2. **Monochrome first.** Graphite greys carry the hierarchy. Gold is the only accent and appears at most twice per screen: the primary action and the focus ring (plus the current item in a list).
3. **Box-drawing structure.** Sections are framed or divided with 1px lines that read like `┌─ Updates ──────┐`. Use the `AppSection` and `AppRule` components; don't draw ASCII characters by hand in content.
4. **Line icons.** lucide-react at `strokeWidth={1.5}`, 16px in rows, 20px in tiles. No filled icons, no emoji.
5. **Numbers and labels in mono.** Counts, dates, character counters, statuses and field labels use Geist Mono. Prose (update bodies, one-liners) stays in Geist Sans.

### 2.2 Colour tokens

Tailwind colours under `app.*`; CSS variables `--app-*` in `app/globals.css`. All text pairs below pass WCAG AA on `app-bg` and `app-surface`.

| Token | Hex | Use | Contrast on `app-bg` |
| --- | --- | --- | --- |
| `app-bg` | `#0b0c0e` | Page surface (with the faint dot grid) | |
| `app-surface` | `#111316` | Panels, tiles, inputs | |
| `app-raised` | `#171a1e` | Hover, selected rows, menus | |
| `app-line` | `#25282d` | 1px borders and dividers | |
| `app-line-strong` | `#3a3e45` | Emphasised frames, secondary button borders | |
| `app-field` | `#666b73` | Input, textarea and choice-box borders (3:1 non-text contrast: 3.65 on app-bg, 3.47 on app-surface) | |
| `app-text` | `#e7e6e3` | Primary text | 15.7:1 |
| `app-muted` | `#a2a5ab` | Secondary text | 7.9:1 |
| `app-faint` | `#7f838a` | Mono meta, placeholders (12px minimum) | 5.1:1 |
| `app-gold` | `#d9b45c` | The accent: primary button fill, focus ring, current marker | 9.9:1 |
| `app-gold-ink` | `#16130b` | Text on a gold fill | 9.4:1 on gold |
| `app-danger` | `#f0958a` | Errors and destructive actions | 8.7:1 |
| `app-ok` | `#a9c7a4` | A saved/confirmed state, sparingly | 10.6:1 |

The dot grid: `radial-gradient(rgb(255 255 255 / 0.05) 0.8px, transparent 1.2px)` every 8px, fixed, behind content (`AppBackground`).

### 2.3 Type

- Geist Sans for headings and prose; Geist Mono for labels, numbers, statuses, counters, timestamps, keyboard hints.
- Scale (px): mono 11 / 12 / 13; sans 14 / 16 / 20 / 28. Page title 28 semibold `tracking-tight`; section titles are mono 12 in the frame label; body 14-16.
- Mono labels are sentence case (`Visibility`, not `VISIBILITY`), `text-app-faint`.

### 2.4 Spacing, radii, elevation

- 4px grid. Page max width 960px (`max-w-5xl`), gutters 20px / 32px.
- Radii: `rounded-sm` (2px) on everything: frames, tiles, inputs, buttons. Pills don't exist in the app.
- No shadows. Elevation = a lighter surface (`app-raised`) plus `app-line-strong` border.

### 2.5 Components (`components/app/`)

- **AppShell** (the `/dashboard` layout): `AppBackground`, the site header in its `app` variant, a `<main>` with `max-w-5xl`.
- **AppPageHeader**: mono breadcrumb (`dashboard / updates`), page title, one line of context, optional primary action on the right.
- **TileGrid / Tile**: the dashboard home. One outer 1px frame divided into cells by 1px lines (a grid, not floating cards). Each tile: a 20px line icon, a label, and one mono status line ("Listed", "3 updates", "No logo yet"). Hover/focus: surface lifts to `app-raised`, icon turns gold, a `→`-free underline appears on the label. Whole tile is the link.
- **AppSection**: a framed section with its title set into the top border (`┌─ Title ───`). Optional right-side mono meta.
- **AppRule**: a 1px divider, optionally with a mono label.
- **Fields**: label (sans 14 medium), input (`app-surface`, 1px `app-field` border with `app-muted` on hover, 2px radius, 40px tall, gold focus ring), hint (mono 12 faint), error (sans 14 `app-danger`, linked with `aria-describedby`). Character counters are mono 12 right-aligned, referenced by the field's `aria-describedby` (not live regions), and turn `app-danger` past the limit.
- **Buttons**: `AppButton` primary (gold fill, `app-gold-ink` text), secondary (1px `app-line-strong`, `app-text`), danger (1px `app-danger`, `app-danger` text), ghost. 40px tall, 44px on touch screens. Labels say exactly what happens ("Post update", "Save changes", "Delete update").
- **Status lines**: mono 12, a leading glyph from `●` (gold, active) or `○` (faint, inactive).
- **Lists** (updates, following): rows divided by 1px lines, date in mono on the left column at ≥640px.
- **Empty states**: a framed section with one sentence and one action. No illustration in the app.

### 2.6 Motion (app)

- Hover and focus: colour only, 120ms.
- Navigations and saves: no transitions beyond a 150ms opacity on status text. No skeleton shimmer; skeletons are static `app-raised` blocks.

---

## 3. Shared rules

### 3.1 Motion

- User-triggered motion is welcome when it shows what changed (the folder opening, the plaque unfolding, the menu sheet). Ambient motion is limited to the scenes (palms, stars, gulls, the plane, the mosaic shimmer and the sign's glint).
- Durations: 120ms micro, 200ms UI, 320-480ms for the folder/dossier and the plaque. Easing `cubic-bezier(0.2, 0.7, 0.2, 1)` out, `cubic-bezier(0.4, 0, 1, 1)` in.
- `prefers-reduced-motion: reduce`: no transforms or travelling glints; replace with an opacity change of 150ms or less. Scenes show a still frame (already handled).
- Never move or scale the dot grid; animate dot size and colour only.

### 3.2 Accessibility

- WCAG AA contrast for all text in every theme and both day and night.
- Visible focus everywhere: 2px gold outline, 2px offset (`outline-amber-200` marketing, `outline-app-gold` app).
- Overlays (mobile menu, dossier, About panel, account menu) trap focus, close on Esc, return focus to their trigger and set `aria-modal`/`role="dialog"` with a label.
- Every input has a `<label>`; errors are linked with `aria-describedby` and announced (`aria-live="polite"`).
- Tap targets ≥ 44px on touch.
- Decorative art (`Skyline`, `PageSky`, emblems, dot patches) is `aria-hidden`.

### 3.3 Copy

- Short, plain, specific. Sentence case. Active voice. Buttons name the action.
- Describe only what exists. No invented numbers, testimonials or features, no "Coming soon".
- Errors say what happened and how to fix it; empty states invite the one next action.
- The disclaimer, verbatim where needed: "A student-led project of Stanford Founders Club. Not an official Stanford University website."

### 3.4 Never

Gradient blobs, glassmorphism as decoration, emoji, badge soup (more than two chips on a folder front), identical rounded cards in rows, numbered markers on non-sequences, `→` appended to every link, vague marketing copy, flat-fill illustrations on marketing pages, hero canvas or sky on dashboards.
