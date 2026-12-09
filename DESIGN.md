# DESIGN.md

Stanford Startup Central has **one** visual system: the campus drawn in round dots, in two editions.

- **The Scene** is the homepage picture: Memorial Church, Hoover Tower and the palms in lit dots, at night or in golden hour. It's for arriving: the landing page, the sign-in pages and the 404.
- **The Print** is the same picture printed in light grey ink on paper: the quiet edition for reading and working. It's every page where people do something: the catalogue, the dossiers, the dashboards and the privacy page.

Everything a person touches is paper and ink in both editions. In the Print it's paper on paper. On the Scene it's a paper card laid on the night. Gold, the colour of the church mosaic, is the only colour.

The product loop sets the hierarchy on every screen: founders post, investors follow and read. If an element doesn't help someone browse, follow, post or read, it goes.

---

## 1. Editions

| Edition | Pages | Background | Day/night toggle |
| --- | --- | --- | --- |
| Scene | `/` (unchanged WebGL scene), `/auth/*`, `app/not-found.tsx`; `app/error.tsx` and `global-error` | `Skyline` on `/`; `PageSky` (palms on auth) on the auth pages and the 404; the error pages keep a static night background with no canvas, so an error never depends on WebGL | Shown: the scene follows Stanford time and the toggle |
| Print | `/startups`, `/startups/[slug]` and its overlay, `/dashboard/**`, `/privacy` (a document, so it reads best on paper) | `PrintBackground`: the hero's skyline as a faint static halftone (§4) | Hidden: the Print doesn't change by day or night |

The Print is always light, whatever the toggle says. The `sky-override` value is kept for the Scene pages, but no Print page shows the sun/moon button (header or phone menu).

---

## 2. Colour

Tailwind colours (`tailwind.config.ts`) and CSS variables (`app/globals.css`, `--paper` and so on). Contrast ratios are WCAG 2.x against the surface named.

### 2.1 Paper and ink (the Print)

| Token | Hex | Use |
| --- | --- | --- |
| `paper` | `#E9E7E2` | The page: a light warm grey. Never cream. |
| `paper-board` | `#F3F1EC` | Folder covers, dashboard tiles, the composer box: the folder stock, a step lighter than the page. |
| `paper-back` | `#E6E2DA` | A folder's back panel and tab: the same stock in shadow behind the cover. |
| `paper-sheet` | `#FFFFFF` | Sheets: the dossier, the sheet peeking out of a folder, inputs, menus, cards on the Scene. |
| `paper-wash` | `#F1EFEA` | Hover and selected rows on white (menus, lists). |
| `rule` | `#D3CFC7` | Decorative hairlines: record rows, list dividers, empty stage segments. |
| `rule-strong` | `#B7B2A9` | Frames that have to be seen: tile grids, menu borders, the empty-state folder. |
| `field` | `#827D74` | Input, menu-button and choice borders. 3.31 on paper, 4.09 on sheet (3:1 needed). |
| `ink` | `#1C1B19` | Text and the folder's ink lines. 13.9 on paper, 17.2 on sheet. |
| `ink-2` | `#56524B` | Secondary text: one-liners on folders, ledes, nav links. 6.3 on paper. |
| `ink-3` | `#6B665E` | Meta in mono: dates, counts, field labels' hints, placeholders. 4.6 on paper, 5.7 on sheet. 12px minimum; never on `paper-wash`-darker surfaces. |
| `print` | `#1C1B19` at 10% | The background halftone only (§4). |

### 2.2 The accent

One hue, gold, in two values, and only in these places: Raising (the label, the Raising filter when on, the stats line's dot), the focus ring, the current page's underline in the header, and the accent dots of emblems. Nothing else is gold.

| Token | Hex | Use |
| --- | --- | --- |
| `gold` | `#D6AF4D` | Fills: the Raising label, the Raising filter when on, the emblem's accent dots, the stats line's dot. Ink on gold: 8.3. Never text on paper. |
| `gold-ink` | `#7A5A12` | Gold as text or line on paper: the focus ring, the current-page underline, a rare emphasised link. 5.2 on paper, 6.4 on sheet. |

### 2.3 Status

| Token | Hex | Use |
| --- | --- | --- |
| `danger` | `#A3301E` | Errors, destructive actions. 5.7 on paper, 7.0 on sheet. |
| `ok` | `#3D6B3A` | A saved/confirmed state, sparingly. 5.1 on paper. |

### 2.4 The Scene

The scene's own palette lives in the shaders (`components/skyline/`, `components/page-sky/`) and doesn't change. UI on the Scene: text `paper-board` (`#F3F1EC`, 18.0 on the night); secondary text `#F3F1EC` at 72%; focus ring `mosaic` `#E8C062` (11.7 on the night). Cards, inputs and buttons on the Scene are Print components on a `paper-sheet` card (§6.17).

---

## 3. Type

Self-hosted with `next/font/google` (`lib/fonts.ts`), set as CSS variables on `<html>`.

| Role | Face | Tailwind | Notes |
| --- | --- | --- | --- |
| Text: headings, names, body, buttons | **Schibsted Grotesk** (variable 400–900, italic) | `font-sans` | A sturdy news grotesk, made for a newspaper group: print in its bones, compact enough for names on folder tabs. One family for headings and body; weight does the hierarchy. |
| Records: labels, numbers, dates, counts, statuses | **IBM Plex Mono** 400/500/600 | `font-mono` | Typed records. Sentence case, never all caps. Tabular by nature. |
| The readout | **Doto** (ROND 100, wght 700) | `font-dots` | Dot-matrix, so the title is made of the same round dots as the art. Only the catalogue's "Startups" title. |

### 3.1 Scale (px, line height in px)

| Step | Face | Size / leading | Weight | Use |
| --- | --- | --- | --- | --- |
| Readout | Doto | 84 / 84 (phone 56 / 56) | 700 | "Startups" |
| H1 | Schibsted | 36 / 40 (phone 30 / 34) | 700, tracking −0.02em | Dossier name, page titles |
| H2 | Schibsted | 24 / 30 | 650, −0.015em | Sections: Updates, Following |
| H3 | Schibsted | 18 / 24 | 600, −0.01em | Update titles, tile titles, folder tab names (at 14) |
| Lede | Schibsted | 18 / 28 | 400 | A dossier's one-liner |
| Body | Schibsted | 16 / 26 | 400 | Update bodies, prose (max 66ch) |
| UI | Schibsted | 15 / 22 | 400–600 | Folder one-liners, nav, buttons (600), inputs |
| Small | Schibsted | 14 / 20 | 400–600 | Menu items, errors, secondary actions |
| Label | Plex Mono | 12 / 16 | 500 | Field labels, record labels |
| Meta | Plex Mono | 12 / 16 or 13 / 20 | 400 | Dates, counts, the stats line (13), hints, counters |
| Stamp | Plex Mono | 11 / 16 | 600 | The Raising label |

Headings are sentence case and stand alone: no eyebrow above, no subtitle under. Numbers in running records (founded year, team size, counts) are mono. Separate lists with commas, not middle dots.

---

## 4. Background: the print

`components/paper/background.tsx` (`PrintBackground`), at the top of every Print page.

- **What:** the homepage's own skyline (Hoover Tower, Memorial Church and its arcades, the palms, the Dish small on the foothills), rendered once from the hero's field shader at night and stored as ink density, `public/print/skyline.png` (1024 × 182, 31 KB; how to regenerate it: `scripts/print/README.md`). Building ink follows the night scene's light, so lit stone, glass and the mosaic get more ink and arches and doors less; palms and the Dish print as soft silhouettes; the sky is empty: no stars, moon, sun, sign, plane or beam.
- **Where:** printed once across the first screen of the page (`100lvh`), framed like the hero: the church centred, its foot 95.5% down, Hoover's lantern no higher than 52% down. It scrolls away with the page, so nothing you read further down sits on it. Narrow screens crop around the church: the facade alone on phones, all of Hoover from about tablet width, never a cut through Hoover's shaft.
- **How it's drawn:** a 2D canvas behind the content (`-z-10`, `aria-hidden`, `pointer-events: none`), drawn on load and again when the size changes, never animated, no WebGL. Dots sit on a 6px grid rounded to whole device pixels; each dot takes the mean ink under its footprint, its radius is density × half the pitch, and dots under 0.16 are dropped, as on the hero. The mosaic keeps the hero's tessera speckle. Ink is `print`. It fades in from nothing at 45% of the screen's height to full at 72%, and the paving under the church fades out by the bottom edge.
- **Rules:** content never relies on it; anything you read sits on paper or a sheet. Without JavaScript, or if the canvas fails, it's plain paper.

---

## 5. Space, shape, depth, motion

- **Grid:** 4px. Scale 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96.
- **Page:** content max 1152px (`max-w-6xl`), gutters 20px phone, 32px from 640px, 48px from 1024px. Dossier sheet max 880px. Forms max 640px. Prose max 66ch.
- **Radii by material, not one for all:** paper is 2px (sheets, folder panels, tiles, labels, logo frames); controls are 6px (buttons, inputs, menus, toggles); only dots are round (status dots, the stats dot). Folder tabs have cut, angled shoulders, not radii.
- **Lines:** 1px. Folders and the dossier's record are ink line drawings; dividers are `rule`; frames that must be found are `rule-strong`.
- **Depth:** paper lifts with shadow only when it's laid on top of something.
  - `shadow-sheet` (the dossier, dialogs): `0 1px 2px rgb(28 27 25 / 0.06), 0 24px 56px -24px rgb(28 27 25 / 0.35)`
  - `shadow-menu` (menus, popovers): `0 1px 2px rgb(28 27 25 / 0.08), 0 12px 28px -12px rgb(28 27 25 / 0.30)`
  - `shadow-scene` (a sheet card on the Scene): `0 24px 64px -24px rgb(0 0 0 / 0.6)`
  - Folders, tiles, inputs and buttons have no shadow.
- **Motion** answers an action; nothing moves on its own on the Print.
  - Colour and border changes: 120ms `ease-out`.
  - Folder hover or focus: the sheet inside rises 5px, 200ms, `--ease-out` (`cubic-bezier(0.2, 0.7, 0.2, 1)`).
  - Dossier open: the backdrop fades in over 240ms; the sheet rises 24px while it fades in, 320ms `--ease-out`. Close: 180ms fade and 12px down, `--ease-in` (`cubic-bezier(0.4, 0, 1, 1)`).
  - Menus: 120ms fade and 4px.
  - `prefers-reduced-motion: reduce`: no movement; opacity changes of 150ms or less only.

---

## 6. Components

Built in `components/paper/`. Every interactive element has the focus ring: `outline: 2px solid gold-ink; outline-offset: 2px` (Scene: `#E8C062`). Touch targets are at least 44px (`pointer: coarse`).

### 6.1 Header (`SiteNav`)
- 64px tall (56 on phones), inside the page width and gutters, transparent: it sits on the paper (or the scene). Not sticky.
- Left: "Stanford Startup Central", Schibsted 17/24 650 ink, −0.01em, links to `/`.
- Right, from 640px: "Browse startups" (UI 15, 500, `ink-2`, hover `ink`), then signed out "Sign in" (secondary button, small) or signed in "Dashboard" (a nav link) and the account button (36px, 6px radius, 1px `rule-strong` border, a 18px user icon; opens the account menu: Dashboard, Settings, Sign out).
- The current page's link is `ink` with a 2px `gold-ink` underline 6px under the text (`aria-current="page"`).
- Phones: the name and a 44px menu button; the menu is a full-screen `paper` sheet (focus-trapped, Esc closes) with 56px rows: Browse startups, Sign in or Dashboard/Settings/Sign out, About. The sun/moon switch is there only on Scene pages.
- Scene variant: the same layout in `#F3F1EC`; the sun/moon toggle (36px, 1px border at 30%) comes before "Browse startups"; "Sign in" is the Scene secondary button.

### 6.2 Buttons (`Button`)
- Height 40 (`md`), 36 (`sm`) or 32 (`xs`, for compact controls inside a record or a list row: Edit, Delete, Clear filters, Change logo), always 44 on touch. Padding 16 (`md`) / 14 (`sm`) / 10 (`xs`). Schibsted 15 (`sm` and `xs` 14), 600. 6px radius. Icons 16px, gap 8. Every icon is a lucide line icon at stroke 1.5 (checks at 14px use 2). No arrows appended.
- **Primary:** `ink` fill, `paper-board` text; hover `#33312D`. At most one per view.
- **Secondary:** 1px `ink` border, `ink` text, transparent; hover `ink` at 5%.
- **Quiet:** no border, `ink-2` text; hover `ink` text on `paper-wash`.
- **Danger:** 1px `danger` border, `danger` text; hover `danger` at 6%.
- Disabled: 45% opacity, no pointer events. Busy: the label changes ("Saving…"), the width doesn't jump.
- Scene: primary is a `paper-sheet` fill with `ink` text; secondary is a 1px `#F3F1EC`/70% border with `#F3F1EC` text.
- Icon-only buttons are 40px square (Quiet style) with a 20px glyph, and carry an `sr-only` label.

### 6.3 Links
Inline: `ink`, a 1px underline in `rule-strong` 3px below, `gold-ink` underline on hover. External links (a startup's website) get a 14px `ArrowUpRight` icon, `rel="noopener noreferrer nofollow ugc"`.

### 6.4 Inputs and forms (`Field`, `Input`, `Textarea`)
- Label above: Plex Mono 12/16, 500, `ink-2`, sentence case, 6px gap.
- Input: `paper-sheet`, 1px `field` border, 6px radius, 40px tall (44 touch), 12px padding, UI 15 `ink`, placeholder `ink-3`. Hover: border `ink-2`. Focus: border `ink` plus the ring. Invalid: border `danger`.
- Textarea: same, 12px padding, min 144px, resizes vertically.
- Hint under the field: mono 12 `ink-3`, linked with `aria-describedby`. Error: Small 14 `danger`, linked and announced (`aria-live="polite"`). Counter: mono 12 `ink-3`, right-aligned, in `aria-describedby`, `danger` past the limit.
- Choice chips (sectors, up to 3): 36px, 1px `field` border, 6px radius, Small 14 600; chosen: `ink` fill, `paper-board` text, a 14px check. They're real checkboxes.
- Forms stack fields 20px apart, one column, max 640px. The main action ends the form, left-aligned; destructive actions sit apart on the right.

### 6.5 Menus (`Menu`, Radix dropdown)
- Trigger (a menu button): an input-like button (40px, 1px `field` border, 6px radius, `paper-sheet`), label then value ("Sector: All" reads as `Sector` in `ink-2` and `All` in `ink` 600), a 14px chevron.
- Content: `paper-sheet`, 1px `rule-strong` border, 6px radius, `shadow-menu`, 4px padding, min 200px. Items 36px, 10px padding, Small 14 `ink`, 4px radius; hover/focus `paper-wash`; the chosen item has a 14px check at the right. Separators are 1px `rule`.

### 6.6 The catalogue's filter row
One quiet row, left to right: the search field (flexes, max 420px: a 16px search icon inside, placeholder "Search startups", filters as you type after 250ms, Esc or the clear button empties it, no Search button), the **Sector** menu, the **Stage** menu and the **Raising** toggle. Under it, the results line: mono 12 `ink-3` "6 startups" (or "2 of 6 match", then a Quiet "Clear filters" when anything narrows the list) on the left, and the **sort** on the right as a Quiet menu button ("Sort: Newest" / "Recently updated"). Phones: the search on its own row, then the menus and the toggle in one row that scrolls sideways if it must.

### 6.7 Toggles
- **Raising filter:** a 40px toggle button (`aria-pressed`). Off: 1px `field` border, `ink-2` "Raising". On: it becomes the Raising label, large: `gold` fill, `ink` text, a 14px check.
- **Switch** (Listed in the editor): a 36 × 20 track (round, it's a switch), `field` off (3:1 on every surface), `ink` on, a `paper-sheet` knob; the state is spelled out beside it ("Listed" / "Hidden").

### 6.8 Tabs (`Tabs`)
A row of 40px tabs over a 1px `rule` line. Tab: UI 15 500 `ink-2`; hover `ink`; current: `ink` 600 with a 2px `ink` bar covering the line. Used for Following / Feed and the founder's Record / Updates.

### 6.9 Folder (`StartupFolder`): the memorable thing
A real letter folder lying closed, drawn in ink lines on folder stock.
- **Proportions:** overall width : height = 1.24 (11¾ × 9½ in). The tab is 24px tall; the back panel's body starts under it; the sheet's top edge is 6px lower; the front cover starts 16px below the back's top edge, so about 10px of sheet shows.
- **Back panel and tab:** `paper-back`, 1px `ink` outline. A cut tab with 10px angled shoulders, sized to the name (at least 46% of the width, at most 82%) and placed at one of five offsets along the free space by grid position, so a grid reads like a drawer of files. The name is printed on the tab: Schibsted 14/20 600 `ink`, one line, truncated only past 82%.
- **Sheet:** `paper-sheet`, inset 12px each side, 1px `ink` at 40% outline. A fixed tiny tilt (±0.6°) per position.
- **Front cover:** `paper-board`, 1px `ink` outline, 2px radius, 20px padding. Top: the mark (72px, §6.13) left, the Raising label right. Bottom: the one-liner (UI 15/22 `ink-2`, two lines, clamped), then the stage track with its bold name and the sectors (mono 12 `ink-3`, "Climate, Hardware").
- **Hover and focus:** the sheet rises 5px (reduced motion: its outline turns solid `ink` instead). Focus ring around the whole folder, 4px offset. The whole folder is one link.
- **Grid:** 3 columns from 1024px, 2 from 640px, 1 below; 32px between columns, 40px between rows (the tabs rise into the gap).
- **Skeleton:** the same frame with `rule` bars in place of text. No shimmer.

### 6.10 Dossier (`Dossier`)
A white record laid over the blurred page.
- **Overlay:** a native modal `<dialog>`. The backdrop blurs the page 8px under a `paper` wash at 60%. The sheet: `paper-sheet`, max 880px, 2px radius, `shadow-sheet`, 40px (or 7vh) from the top, 48px padding (24 on phones). Phones: the sheet fills the screen, no radius. Esc, the close button, a click outside and Back all close it, back to the catalogue, and focus returns to the folder.
- **Close:** a 40px Quiet icon button, top right (sticky on phones).
- **Head:** the mark (88px) beside the name (H1) and the one-liner (Lede, `ink-2`, max 60ch). Then the actions: Follow (primary, small; "Following" with a check as secondary), Copy link (Quiet), and the website link.
- **Record:** label/value rows divided by 1px `rule`; label column 120px, mono 12 `ink-3`; values UI 15 `ink`. Rows: Stage (the large stage track), Raising (the label, or "Not raising" in `ink-2`; left out when the founders don't say), Sectors, Location, Founded (mono 13), Team (mono 13, "5 people"), then Founders across the full width, one per line ("Maya Okafor" in 600, ", MS Civil Engineering '25" in `ink-2`). The website is a link in the head, not a row. Empty fields are left out. Two columns of rows from 768px.
- **Updates:** H2 "Updates", newest first, each row divided by `rule`: the date (mono 12 `ink-3`, its own 120px column from 640px; "Edited" after it if edited), the title (H3), the body (Body 16/26 `ink`, plain text, max 66ch). None yet: "No updates yet." in `ink-2`.
- **Foot:** "Added Dec 6, 2026", mono 12 `ink-3`.
- **Full page** (`/startups/[slug]`): the same sheet in the page flow, centred, under a Quiet "All startups" link with a 16px left arrow icon.

### 6.11 Dossier editor (the founder dashboard)
The founder edits their own dossier in place, laid out exactly as the public sheet:
- The name, one-liner and record values are inputs styled as the text they become (H1, Lede, UI 15, mono 13 for numbers). At rest each shows a 1px dashed `rule-strong` underline so it reads as editable; hover darkens it to `field`; focus turns it solid `ink` plus the ring. The one-liner wraps and grows like the text it becomes; Enter adds no line break. Its counter sits under it.
- Stage and Raising ("Raising", "Not raising", "Not saying") are Quiet menu buttons in the value column; sectors are the chips (up to 3); founders are rows of name and program you can add (up to 8) and remove. The mark has a Quiet "Change logo" button under it. Under the head: the Listed switch ("Listed" / "Hidden") and a "View public dossier" link.
- A save bar sticks to the bottom of the sheet only while there are unsaved changes: "Unsaved changes" (mono 12 `ink-2`), Discard (Quiet), Save changes (primary). After saving it says "Saved" in `ok` for 3 seconds, then goes.
- The live folder, exactly as the catalogue shows it, in a 320px column beside the sheet from 1280px, and after the sheet on smaller screens.
- Updates sit under the record on the same sheet: a composer on `paper-board` (a title with its counter, the text with its counter, Post update), then the founder's updates with Quiet Edit and Delete (`danger`) buttons.

### 6.12 Stage track (`StageTrack`)
Four segments, Idea, Pre-seed, Seed, Series A+, filled in `ink` up to the current stage, empty ones `rule`; then the stage's name in bold `ink`. Small (folders, lists): 16 × 5px segments, 3px apart, 1px radius, name 13/16 600. Large (dossier): 40 × 8px, 4px apart, name 16 600. The segments are `aria-hidden`; the name carries the meaning ("Stage: Seed" for screen readers). Unknown stage: nothing.

### 6.13 Marks: logo frame and emblem (`StartupMark`)
- **Logo frame:** a square (72px folders, 88 dossier, 40 lists): `paper-sheet`, a 1px inset `rule` border, 2px radius. Behind the logo, the same image at 160% scale, blurred 16px, 55% opacity; on top, the logo contained with 14% padding. Alt text "<name> logo".
- **Emblem** (no logo yet): the same square, `paper-sheet` with the inset `rule` border, holding an 11 × 11 mirror-symmetric halftone drawn from the startup's id: dots in `ink` at 88% with `gold` accents, quantised sizes. Decorative (`aria-hidden`); the name is always next to it.

### 6.14 Raising label (`RaisingLabel`)
Solid `gold` fill, `ink` text "Raising", Plex Mono 11/16 600, 2px 6px padding, 2px radius. No icon, never outlined. It appears once per folder, once per dossier.

### 6.15 Empty states (`EmptyState`)
One sentence (UI 16 `ink`), one action (secondary button), and one small piece of print. Catalogue: an empty folder drawn in 1px dashed `rule-strong` lines with the folder's proportions, the sentence and the action printed on its opaque `paper` cover, so they never sit on the print. Dashboards: a 5 × 3 patch of `ink-3` dots. Left-aligned with the content. No illustration beyond that, no mascots, no emoji.
- "No startups listed yet." / "Add your startup" · "No startups match." / "Clear filters" · "You're not following any startups yet." / "Browse startups" · "No updates yet." / "Post an update".

### 6.16 Dashboard tiles (`TileGrid`, `Tile`)
One frame (1px `rule-strong`, 2px radius, `paper-board`) divided into cells by 1px `rule-strong` lines, like a printed form. Each tile is a link: a 20px line icon (`ink-2`), the title (H3 17/24 600), and one mono 12 status line (`ink-2`) led by a 6px dot (`gold` when active, `rule-strong` ring when not). Hover: the cell turns `paper-sheet` and the title underlines. 3 columns from 1024px, 2 from 640px, 1 below.

### 6.17 Card on the Scene (auth forms, 404)
A `paper-sheet` card, max 400px (forms) or 480px (messages), 2px radius, 32px padding (24 on phones), `shadow-scene`, with `sky-avoid` so gulls fly clear. Inside it's all Print: H1 at 24/30, inputs, a full-width primary button, links.

### 6.18 Lists (updates feed, following)
Rows divided by 1px `rule`. A feed row: the startup's mark (40px) and name (H3 15 600) on one line with the date (mono 12 `ink-3`) at the right; then the update title (H3) and body (Body). The startup name links to its dossier.

### 6.19 Footer
On the Print: a 1px `rule` line, then mono 12 `ink-3`: the disclaimer and a "Privacy" link. On the Scene: the same in `#F3F1EC` at 60%.

---

## 7. Accessibility

- WCAG AA for all text (the ratios are in §2); non-text UI boundaries 3:1 (`field`, the focus ring).
- Visible focus everywhere (§6). Overlays (the dossier, menus, the phone menu, the About panel) trap focus, close on Esc, return focus to their trigger, and are labelled dialogs.
- Every input has a label; hints, counters and errors are linked with `aria-describedby`; errors are announced.
- Decorative art (`PrintBackground`, `Skyline`, `PageSky`, emblems, dot patches, stage segments) is `aria-hidden`.
- Tap targets 44px on touch. Text resizes to 200% without loss.

## 8. Copy

Short, plain and specific. Sentence case, active voice. Buttons say what happens ("Post update", "Save changes", "Follow"). No taglines or explanatory subtitles on Print pages: a heading stands alone, or with five plain words at most. Errors say what happened and what to do. Describe only what exists.

The disclaimer, verbatim where needed: "A student-led project of Stanford Founders Club. Not an official Stanford University website."

## 9. Never

Dark or slate backgrounds on Print pages. A second accent colour. Cream paper. Gradient blobs, glassmorphism, emoji. ALL-CAPS labels, eyebrows over headings, middle-dot meta strings, arrows appended to links and buttons. Identical rounded cards with soft grey shadows. Numbered markers on things that aren't sequences. Any style from the retired systems (graphite ASCII, Observatory, Archive, the shadcn defaults).

## 10. Files

- Tokens: `tailwind.config.ts` (`paper`, `ink`, `rule`, `field`, `gold`, `danger`, `ok`; `font-sans`, `font-mono`, `font-dots`; `shadow-sheet`, `shadow-menu`, `shadow-scene`), `app/globals.css` (the same as variables), `lib/fonts.ts`.
- Components: `components/paper/` (background, button, field, menu, tabs, toggle, folder, dossier, editor, marks, mark, empty, tiles, dialog, header).
- The Scene: `components/skyline/`, `components/page-sky/`, `components/home/` (unchanged art).
