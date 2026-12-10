# DESIGN.md

Stanford Startup Central is **one world**: the campus drawn in round dots, under a sky that follows the time at Stanford, with paper laid on it wherever people read or work.

- **The scene** is the homepage: Memorial Church, Hoover Tower, the Dish and the palms in lit dots, at night or in golden hour, filling the screen. It's for arriving.
- **The sheet** is every other page: the same sky, muted to a distant atmosphere, with the page's content on one paper sheet laid over it, and dim palms framing it in the side gutters. The catalogue, the dossiers, the dashboards, Settings, privacy, sign-in and the 404.

Moving between them never changes the place: the sky stays, only the foreground changes (§10). Everything a person touches is paper and ink. Gold, the colour of the church mosaic, is the only colour.

The product loop sets the hierarchy on every screen: founders post, investors follow and read. If an element doesn't help someone browse, follow, post or read, it goes.

---

## 1. One world

| Layer | Where | What |
| --- | --- | --- |
| The scene | `/` | `Skyline` (WebGL, unchanged): the full picture, fixed under the header. |
| The backdrop | everywhere (root layout) | `Backdrop` (§4): the same sky, muted, fixed behind every page. Mounted once in `app/layout.tsx`, so it never remounts or cuts between pages. Under the homepage's scene it waits, paused (`BackdropHome`). |
| The sheet | every page but `/` | `PageShell`: the header on the sky, then one paper sheet holding the page (§5). `app/error.tsx` brings its own header row and sheet; `global-error` (which replaces the root layout) has a still CSS sky. |

Day and night follow Stanford time on every page (lib/sky-time.ts), and the sun/moon button in the header switches them for the rest of the visit. The paper stays light at all times; it only takes a tint (§2.1).

---

## 2. Colour## 2. Colour

Tailwind colours (`tailwind.config.ts`) and CSS variables (`app/globals.css`, `--paper` and so on). Contrast ratios are WCAG 2.x against the surface named.

### 2.1 Paper and ink

The paper surfaces take a slight tint by time of day (html[data-sky], set before the first paint by `lib/paper-tint.ts` and kept in step by `PaperTint`, following the same Stanford time and sun/moon switch as the sky): brighter by day, warmer and dimmer at night, always clearly light, so the sheet never glares against the night sky. Ink and accents don't change. Ratios below are for the night paper, the darker of the two.

| Token | Day | Night | Use |
| --- | --- | --- | --- |
| `paper` | `#ECEBE7` | `#E2DED6` | The page: a light warm grey. Never cream. |
| `paper-board` | `#F6F5F2` | `#EDE9E2` | Folder covers, dashboard tiles, the composer box: the folder stock, a step lighter than the page. |
| `paper-back` | `#E8E4DC` | `#DCD7CE` | A folder's back panel and tab: the same stock in shadow behind the cover. |
| `paper-sheet` | `#FFFFFF` | `#FBF9F5` | White sheets: the dossier record, the sheet peeking out of a folder, inputs, menus, dialogs. (The page's own sheet is `paper`.) |
| `paper-wash` | `#F3F2EE` | `#F0ECE5` | Hover and selected rows on white (menus, lists). |

| Token | Hex | Use |
| --- | --- | --- |
| `rule` | `#D3CFC7` | Decorative hairlines: record rows, list dividers, empty stage segments. |
| `rule-strong` | `#B7B2A9` | Frames that have to be seen: tile grids, menu borders, the empty-state folder. |
| `field` | `#7A756C` | Input, menu-button and choice borders, the switch's off track. 3.41 on night paper, 4.35 on sheet (3:1 needed). |
| `ink` | `#1C1B19` | Text and the folder's ink lines. 13.9 on paper, 17.2 on sheet. |
| `ink-2` | `#56524B` | Secondary text: one-liners on folders, ledes, nav links. 6.3 on paper. |
| `ink-3` | `#625D55` | Meta in mono: dates, counts, hints, placeholders, the stats line. 4.87 on night paper. 12px minimum. |

### 2.2 The accent

One hue, gold, in two values, and only in these places: Raising (the label, the Raising filter when on, the stats line's dot), the focus ring, and the accent dots of emblems. Nothing else is gold.

| Token | Hex | Use |
| --- | --- | --- |
| `gold` | `#D6AF4D` | Fills: the Raising label, the Raising filter when on, the emblem's accent dots, the stats line's dot. Ink on gold: 8.3. Never text on paper. |
| `gold-ink` | `#7A5A12` | Gold as text or line on paper: the focus ring, a rare emphasised link. 5.2 on paper, 6.4 on sheet. |

### 2.3 Status

| Token | Hex | Use |
| --- | --- | --- |
| `danger` | `#A3301E` | Errors, destructive actions. 5.7 on paper, 7.0 on sheet. |
| `ok` | `#3D6B3A` | A saved/confirmed state, sparingly. 5.1 on paper. |

### 2.4 The sky

The scene's palette lives in the shaders (`components/skyline/`) and doesn't change. The backdrop is the same sky with its colour turned down (§4); its CSS stand-in (`--sky-base`, `--sky-gradient` in `app/globals.css`, by day and night) is what shows before it draws and if it can't.

UI on the sky (the header, the homepage): text `#F3F1EC` (`paper-board`); secondary links `#F3F1EC` at 62%; the focus ring `#E8C062` (the mosaic). Against the backdrop under the header (the average of the top 80px, measured at 390 to 1920px wide): 16.3–16.7:1 for the full text and 6.8–6.9:1 for the links, by day and at night (the lightest row in the band still gives 16.1 and 6.7). Everything else is paper and ink on the sheet.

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

## 4. The backdrop

`components/backdrop/` (`Backdrop`, `BackdropHome`), mounted once in the root layout: `fixed`, the large viewport's height (so phone toolbars don't resize it), behind everything (`-z-10`), `aria-hidden`, no pointer events.

- **What:** the homepage's sky without its foreground: no buildings, moon, Dish, sign, plane, gulls or shooting stars. Night: deep navy, darkest at the top, with stars as still dots (the same dots as the homepage's, so they don't jump in the transition). Golden hour: deep blue at the top to a warm amber band low down, the sun low in the right-hand gutter. It blends at dawn and dusk like the scene.
- **Muted:** much lower saturation and contrast than the scene, so it reads as distant atmosphere and never competes with the sheet. In the dot pass: 45% of the colour kept; tone = (lum + 0.002) / (1 + 1.6 × lum), so the brightest dots are pulled well down; dot ink from 45% to 74% bright (the scene goes to 100%); the sun's glow and warmth at half; the paper between the dots lifted from the scene's `#04060B` to `#0A0D17` at night and `#0B0D1A` by day. Values in `components/backdrop/palette.ts` (`MUTE`); `?mute=` and `?paper=` override them for tuning.
- **Same grid:** the dots sit on exactly the homepage's grid (5 CSS px apart, 4 on phones, in whole device pixels, from the top left), so the homepage's sky and the backdrop line up dot for dot.
- **Palms:** dim silhouettes (the homepage's palm, shared GLSL, drawn at 93% in the gutters and the far ones at 72%) standing in the side gutters only: one each side when the gutter is 150 to 270px wide, two (the second smaller and farther) when it's wider; none when it's narrower, on tablets and on phones. Safe zone: every frond, at the far end of its sway, stays at least 28px clear of the sheet's edge and below 120px from the top (clear of the header); the outer side may run off the screen. They sway gently and slowly (the homepage's sway at 0.7× speed, no gusts). Nothing else moves.
- **Cheap:** the sky is drawn once (and again on resize or a day/night change); only the palms animate, at 15 frames a second (about 0.3ms of main-thread work a frame). It draws nothing while the tab is hidden, while a dialog or menu covers the page, under the homepage's scene, with reduced motion (one still frame, no sway) or when there are no palms to move. Frames that keep arriving late step it down (lower resolution, then a still frame). It never listens to scroll.
- **Never blank:** without WebGL, if it fails, or if the context is lost for 2s, a 2D canvas draws a still of the same muted sky and palms in the same dots (a JavaScript copy of the palm shader; `?backdrop=still` forces it), and failing that the CSS gradient on `html` shows. That gradient is also what shows before the first frame.
- **Rules:** nothing you read sits on it except the header. `?debug=sky` shows what's running.

## 5. Layout, space, shape, depth, motion

### 5.1 The grid

| | Phone (< 640) | Tablet (640–1023) | Desktop (≥ 1024) |
| --- | --- | --- | --- |
| Sheet width | the full width | the width less 16px each side | at most 1120px, at least 24px of sky each side |
| Sheet top | 8px under the 64px header | the same | the same |
| Sheet bottom | to the foot of the page | 32px of sky under it | 32px of sky under it |
| Inner padding (the content edge) | 20px | 32px | 48px |
| Corners | square | 2px | 2px |
| Palms | none | none | in the side gutters, when they're 150px or wider (§4) |

- The sheet is always at least as tall as the window (less the header and the bottom margin), so its frame is the same on every page: a short page doesn't make it jump. Its content area is at most 1024px wide; inside it pages use their own measure (forms 400px, messages 480px, the dossier 880px, prose 66ch) and stay left-aligned with the content edge, except sign-in forms and page messages, which are centred single columns. The footer sits at the sheet's foot.
- The header row uses the same frame and padding, so its name and links line up with the sheet's content edges, on every page including the homepage. Numbers in `lib/sheet.ts` (for code) and `FRAME` / `SHEET_PAD` (`components/paper/tokens.ts`).
- **Spacing:** a 4px grid. Scale 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96. Inside the sheet: 32 / 40 / 48px above the first line (phone / tablet / desktop), 32px from a page title to what it introduces, 48px between sections, 64px above the footer.

### 5.2 Layers, bottom to top

1. The backdrop's sky (`-z-10`, fixed).
2. Its palms (drawn in the same canvas, in the gutters only).
3. The sheet (in the page's flow, scrolling over the sky).
4. The header (in the flow above the sheet on every page but the homepage, where it's fixed over the scene; it never overlaps the sheet).
5. Overlays: menus (portals) and modal dialogs (the dossier, the phone menu, About, confirmations) in the browser's top layer, over everything, the header included.

During a page transition the header is drawn above every moving layer, so it never flickers (§10).

### 5.3 Shape and depth

- **Radii by material, not one for all:** paper is 2px (the sheet, folder panels, tiles, labels, logo frames); controls are 6px (buttons, inputs, menus, toggles); only dots are round (status dots, the stats dot). Folder tabs have cut, angled shoulders, not radii.
- **Lines:** 1px. Folders and the dossier's record are ink line drawings; dividers are `rule`; frames that must be found are `rule-strong`.
- **Depth:** paper lifts with shadow only when it's laid on top of something.
  - `shadow-page` (the sheet on the sky): a soft contact edge and a long, low falloff, `0 1px 1px rgb(2 3 8 / 0.28), 0 2px 6px -2px rgb(2 3 8 / 0.3), 0 24px 56px -24px rgb(2 3 8 / 0.7)`. On the night sky it's barely there; what reads is the light paper against the dark.
  - `shadow-sheet` (the dossier record, dialogs on the sheet): `0 1px 2px rgb(28 27 25 / 0.06), 0 24px 56px -24px rgb(28 27 25 / 0.35)`
  - `shadow-menu` (menus, popovers): `0 1px 2px rgb(28 27 25 / 0.08), 0 12px 28px -12px rgb(28 27 25 / 0.30)`
  - `shadow-scene` (paper on the homepage's scene: the About panel, the sign's caption): `0 24px 64px -24px rgb(0 0 0 / 0.6)`
  - Folders, tiles, inputs and buttons have no shadow.

### 5.4 Motion

Motion answers an action; on the sheet nothing moves on its own except the palms in the gutters.

- Colour and border changes: 120ms `ease-out`.
- Folder hover or focus: the sheet inside rises 5px, 200ms, `--ease-out` (`cubic-bezier(0.2, 0.7, 0.2, 1)`).
- Dossier open: the dim fades in over 180ms; the record rises 12px while it fades in, 220ms `--ease-out`. Close: 160ms fade and 8px down, `--ease-in` (`cubic-bezier(0.4, 0, 1, 1)`).
- Menus: 120ms fade and 4px.
- Page transitions: §10.
- `prefers-reduced-motion: reduce`: no movement; opacity changes of 150ms or less only; page changes are instant; the backdrop is one still frame.

---

## 6. Components

Built in `components/paper/`. Every interactive element has the focus ring: `outline: 2px solid gold-ink; outline-offset: 2px` (on the sky: `#E8C062`). Touch targets are at least 44px (`pointer: coarse`).

### 6.1 Header (`SiteNav`)
- One component on every page (`components/site-nav.tsx`), 64px tall, in the sheet's frame (§5.1), on the sky, in one tone: light on the sky. The same box, fonts and colours on every page, the homepage included, so it never changes when you navigate (it's the named view transition `site-header`, §10). Fixed over the homepage's scene, in the flow above the sheet elsewhere. Not sticky: it scrolls away with the page, so the sheet never slides under it.
- Left: "Stanford Startup Central", Schibsted 17/24 650 `#F3F1EC`, −0.01em, links home. One line; it never wraps.
- Right, from 768px: the sun/moon button (36px, 1px border at 30%), "Browse startups" (UI 15, 500, `#F3F1EC` at 62%, hover full), then signed out "Sign in" (the sky's secondary button, small) or signed in "Dashboard" (a nav link) and the account button (36px, 6px radius, 1px border at 30%, a 18px user icon; opens the paper account menu: Dashboard, Settings, Sign out).
- The current page is marked by colour only (`aria-current="page"`): its link is full `#F3F1EC` while the others are at 62%. No underline, no bar, the same in the phone menu (`ink` against `ink-3` there).
- Below 768px (the links collapse before the name could wrap): the name and a 44px menu button; the menu is a full-screen `paper` sheet (focus-trapped, Esc closes) with 56px rows: Browse startups, Sign in or Dashboard/Settings/Sign out, About, and the sun/moon switch.

### 6.2 Buttons (`Button`)
- Height 40 (`md`), 36 (`sm`) or 32 (`xs`, for compact controls inside a record or a list row: Edit, Delete, Clear filters, Change logo), always 44 on touch. Padding 16 (`md`) / 14 (`sm`) / 10 (`xs`). Schibsted 15 (`sm` and `xs` 14), 600. 6px radius. Icons 16px, gap 8. Every icon is a lucide line icon at stroke 1.5 (checks at 14px use 2). No arrows appended.
- **Primary:** `ink` fill, `paper-board` text; hover `#33312D`. At most one per view.
- **Secondary:** 1px `ink` border, `ink` text, transparent; hover `ink` at 5%.
- **Quiet:** no border, `ink-2` text; hover `ink` text on `paper-wash`.
- **Danger:** 1px `danger` border, `danger` text; hover `danger` at 6%.
- Disabled looks clearly off, never like a faded primary: no fill, a 1px dashed `rule-strong` border, `ink-3` text, no pointer events. Forms don't disable their main action while empty; they validate on submit. Busy: the label changes ("Saving…"), the width doesn't jump.
- On the sky (the header, the homepage): primary is a `paper-sheet` fill with `ink` text; secondary is a 1px `#F3F1EC`/70% border with `#F3F1EC` text.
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
A row of 40px tabs over a 1px `rule` line. Tab: UI 15 500 `ink-3`; hover `ink`; current: `ink`, marked by colour only (no bar). Used for Following / Feed and the founder's Record / Updates.

### 6.9 Folder (`StartupFolder`): the memorable thing
A real letter folder lying closed, in paper stock: it reads as paper, not as a line drawing.
- **Proportions:** no fixed aspect: the folder is as tall as its cover's content, and the folders in a row share the tallest one's height. The empty state keeps the letter-folder ratio (1.24). The tab is at least 24px tall (more if the name wraps); the back panel's body starts under it; the sheet's top edge is 6px lower; the front cover starts 16px below the back's top edge, so about 10px of sheet shows.
- **Edges and shadow:** every edge is a 1px hairline in `rule-strong` (the sheet's in `rule`); the whole silhouette casts one soft paper shadow (`drop-shadow` 0 1px 1px and 0 10px 14px of ink at 7% and 9%). Ink lines appear only on hover and keyboard focus. Prints keep the fills (`print-color-adjust: exact`).
- **Back panel and tab:** `paper-back`. A cut tab with 10px angled shoulders, sized to the name (at least 46% of the width, up to the full width) and placed at one of five offsets along the free space by grid position, so a grid reads like a drawer of files. The full name is printed on the tab: Schibsted 14/18 600 `ink`, balanced, wrapping to a second line rather than being cut off.
- **Sheet:** `paper-sheet`, inset 12px each side. A fixed tiny tilt (±0.6°) per position.
- **Front cover:** `paper-board`, 2px radius, 20px padding. The content flows from the top, with no gap in the middle: the mark (72px, §6.13) left and the Raising label right, then 16px below it the one-liner in full (UI 15/22 `ink-2`, `text-wrap: pretty`, never an ellipsis), then the stage track with its bold name and the sectors (mono 12 `ink-3`, "Climate, Hardware").
- **Hover and focus:** the edges turn `ink` and the sheet rises 5px (reduced motion: no movement). Focus ring around the whole folder, 4px offset. The whole folder is one link.
- **Grid:** 3 columns from 1024px, 2 from 640px, 1 below; 32px between columns, 40px between rows (the tabs rise into the gap).
- **Skeleton:** the same frame with `rule` bars in place of text. No shimmer.

### 6.10 Dossier (`Dossier`)
A white record laid over the page.
- **Overlay:** a native modal `<dialog>`. Behind it the page and the sky are softly blurred (6px) and dimmed (`rgb(10 12 20 / 0.42)`). The record: `paper-sheet`, max 880px, 2px radius, `shadow-sheet`, 40px (or 7vh) from the top, 48px padding (24 on phones). Phones: the record fills the screen, no radius. Opening and closing are quick (§5.4). Esc, the close button, a click outside and Back all close it, back to the catalogue, and focus returns to the folder.
- **Close:** a 40px Quiet icon button, top right (sticky on phones).
- **Head:** the mark (88px) beside the name (H1) and the one-liner (Lede, `ink-2`, max 60ch). Then the actions: Follow (primary, small; "Following" with a check as secondary), Copy link (Quiet), and the website link.
- **Record:** each fact in its own cell: label/value rows divided by 1px `rule`, label and value on one baseline; label column 112px (96 on phones), mono 12 `ink-3`; values UI 15 `ink`. Rows: Stage (the large stage track), Raising (the label, or "Not raising" in `ink-2`; left out when the founders don't say), Sectors, Location, Founded (mono 13), Team (mono 13, "5 people"), then Founders across the full width, one per line ("Maya Okafor" in 600, ", MS Civil Engineering '25" in `ink-2`). The website is a link in the head, not a row. Empty fields are left out. Two columns of rows from 1024px; values wrap inside their own cell and never run into the next.
- **Updates:** H2 "Updates", newest first, each row divided by `rule`: the date (mono 12 `ink-3`, its own 120px column from 640px; "Edited" after it if edited), the title (H3), the body (Body 16/26 `ink`, plain text, max 66ch). None yet: "No updates yet." in `ink-2`.
- **Foot:** "Added Dec 6, 2026", mono 12 `ink-3`.
- **Full page** (`/startups/[slug]`): the same white record on the page's sheet, at the content edge, under a Quiet "All startups" link with a 16px left arrow icon.

### 6.11 Dossier editor (the founder dashboard)
The founder edits their own dossier in place, laid out exactly as the public sheet:
- The name, one-liner and record values are inputs styled as the text they become (H1, Lede, UI 15, mono 13 for numbers). At rest each shows a 1px dashed `rule-strong` underline so it reads as editable; hover darkens it to `field`; focus turns it solid `ink` plus the ring. The one-liner wraps and grows like the text it becomes; Enter adds no line break. Its counter sits under it.
- Stage and Raising ("Raising", "Not raising", "Not saying") are Quiet menu buttons in the value column; sectors are the chips (up to 3); founders are rows of name and program you can add (up to 8) and remove. The mark has a Quiet "Change logo" button under it. Under the head: the Listed switch ("Listed" / "Hidden") and a "View public dossier" link.
- A save bar sticks to the bottom of the sheet only while there are unsaved changes: "Unsaved changes" (mono 12 `ink-2`), Discard (Quiet), Save changes (primary). After saving it says "Saved" in `ok` for 3 seconds, then goes.
- Two columns from 1024px: the sheet (up to 880px) and a 300 to 340px side column with the live folder, exactly as the catalogue shows it, and links to the catalogue and Settings. One full-width column below 1024px, the folder after the sheet. Delete startup sits under the sheet, behind a typed-name confirm.
- Updates sit under the record on the same sheet: a composer on `paper-board` (a title with its counter, the text with its counter, Post update), then the founder's updates with Quiet Edit and Delete (`danger`) buttons.

### 6.12 Stage track (`StageTrack`)
Four segments, Idea, Pre-seed, Seed, Series A+, filled in `ink` up to the current stage, empty ones `rule`; then the stage's name in bold `ink`. Small (folders, lists): 16 × 5px segments, 3px apart, 1px radius, name 13/16 600. Large (dossier): 36 × 8px (28 on phones), 4px apart, name 16 600. Empty segments are `rule-strong` at 60%, so the track always reads; the track wraps under its name rather than overflowing. The segments are `aria-hidden`; the name carries the meaning ("Stage: Seed" for screen readers). Unknown stage: nothing.

### 6.13 Marks: logo frame and emblem (`StartupMark`)
- **Logo frame:** a square (72px folders, 88 dossier, 40 lists): `paper-sheet`, a 1px inset `rule` border, 2px radius. Behind the logo, the same image at 160% scale, blurred 16px, 55% opacity; on top, the logo contained with 14% padding. Alt text "<name> logo".
- **Emblem** (no logo yet): the same square, `paper-sheet` with the inset `rule` border, holding an 11 × 11 mirror-symmetric halftone drawn from the startup's id: dots in `ink` at 88% with `gold` accents, quantised sizes. Decorative (`aria-hidden`); the name is always next to it.

### 6.14 Raising label (`RaisingLabel`)
Solid `gold` fill, `ink` text "Raising", Plex Mono 11/16 600, 2px 6px padding, 2px radius. No icon, never outlined. It appears once per folder, once per dossier.

### 6.15 Empty states (`EmptyState`)
One sentence (UI 16 `ink`), one action (secondary button), and one small piece of print. Catalogue: an empty folder drawn in 1px dashed `rule-strong` lines with the folder's proportions, the sentence and the action printed on its cover. Dashboards: a 5 × 3 patch of `ink-3` dots, left-aligned with the content. Page messages (`Notice`: not found, didn't load): the dot patch, an H1, one sentence and the actions, in a centred 480px column. No illustration beyond that, no mascots, no emoji.
- "No startups listed yet." / "Add your startup" · "No startups match." / "Clear filters" · "You're not following any startups yet." / "Browse startups" · "No updates yet." / "Post an update".

### 6.16 Dashboard tiles (`TileGrid`, `Tile`)
One frame (1px `rule-strong`, 2px radius, `paper-board`) divided into cells by 1px `rule-strong` lines, like a printed form. Each tile is a link: a 20px line icon (`ink-2`), the title (H3 17/24 600), and one mono 12 status line (`ink-2`) led by a 6px dot (`gold` when active, `rule-strong` ring when not). Hover: the cell turns `paper-sheet` and the title underlines. 3 columns from 1024px, 2 from 640px, 1 below.

### 6.17 Sign-in pages (`AuthCard`)
On the sheet like every page: one centred column, 400px for forms and 480px for messages, 6vh below the sheet's top padding from 640px. The heading (30/34, 32/38 from 640px, 700), an optional line of context, the form with a full-width primary button, then a hairline and the links (Create an account, Forgot password?). No card: the sheet is the paper.

### 6.18 Lists (updates feed, following)
Rows divided by 1px `rule`. A feed row: the startup's mark (40px) and name (H3 15 600) on one line with the date (mono 12 `ink-3`) at the right; then the update title (H3) and body (Body). The startup name links to its dossier.

### 6.19 Footer
At the foot of the sheet, 64px under the content: a 1px `rule` line, then mono 12 `ink-3`: the disclaimer and a "Privacy" link. The homepage has none (the disclaimer is in its About panel).

---

## 7. Accessibility

- WCAG AA for all text (the ratios are in §2); non-text UI boundaries 3:1 (`field`, the focus ring).
- Visible focus everywhere (§6). Overlays (the dossier, menus, the phone menu, the About panel) trap focus, close on Esc, return focus to their trigger, and are labelled dialogs.
- Every input has a label; hints, counters and errors are linked with `aria-describedby`; errors are announced.
- Decorative art (`Skyline`, `Backdrop`, emblems, dot patches, stage segments) is `aria-hidden`.
- The header's text on the sky meets AA by day and at night (§2.4 has the measured ratios); everything else sits on paper.
- Tap targets 44px on touch. Text resizes to 200% without loss.

## 8. Copy

Short, plain and specific. Sentence case, active voice. Buttons say what happens ("Post update", "Save changes", "Follow"). No taglines or explanatory subtitles on the sheet: a heading stands alone, or with five plain words at most. Errors say what happened and what to do. Describe only what exists.

The disclaimer, verbatim where needed: "A student-led project of Stanford Founders Club. Not an official Stanford University website."

## 9. Never

Dark or slate backgrounds on the sheet; content placed on the sky (only the header sits there); anything moving in the backdrop but the palms. A second accent colour. Cream paper. Gradient blobs, glassmorphism, emoji. ALL-CAPS labels, eyebrows over headings, middle-dot meta strings, arrows appended to links and buttons. Identical rounded cards with soft grey shadows. Numbered markers on things that aren't sequences. Any style from the retired systems (graphite ASCII, Observatory, Archive, the shadcn defaults).

## 10. Transitions: one continuous place

The principle: the sky never moves or cuts during navigation. Only the foreground changes. The backdrop is a single element in the root layout, so it isn't captured, faded or remounted by any transition; the header is the named view transition `site-header`, drawn above everything that moves and never animated. Built on React's `<ViewTransition>` (the browser's View Transitions API, built into Next 16 and React 19.3) with `<Link transitionTypes>`; CSS in `app/globals.css`.

- **Homepage → any page** (type `to-sheet`, on every link of the homepage's header and hero). About 560ms:
  - 0–200ms: the hero's text eases down 12px and fades out.
  - 0–400ms: the scene sinks away: a soft edge sweeps down the picture from the top, so the sky, then the towers, then the church and the ground give way to the muted sky beneath (a mask, so no dot slides and the stars stay put), fading as it goes. The sky is thereby muted to the backdrop's level in place.
  - 0–480ms: the backdrop's palms settle into the side gutters: each starts exactly where the scene's big edge palm stood and glides and shrinks into its gutter place (the far palms fade in).
  - 200–560ms: the sheet (its paper and its content, together) rises 24px and fades in (fully opaque by 420ms), `--ease-out`.
- **Back to the homepage** (type `to-home`, on the site name and "Go home"): the reverse. The sheet sinks 16px and fades (0–220ms, `--ease-in`); the palms glide back out to the scene's edge palms (0–480ms); the scene rises in from the ground up (a sweep up the picture, 120–540ms) and the text rises 12px and fades in (280–560ms).
- **Between two sheet pages** (no type): the backdrop, the header and the sheet's paper stay exactly where they are; only the sheet's content cross-fades: out in 120ms, in over 160ms from 40ms. Pages in the same layout cross-fade too (route `template.tsx` files, and a content layer in the catalogue and the full-page dossier).
- **The dossier overlay:** a paper record over the sheet, with a soft blur and dim behind it, opening and closing quickly (§5.4, §6.10). It isn't a page transition: the catalogue stays put behind it.
- **Browser Back and Forward** skip view transitions (Next.js restores the page through `popstate`, and React doesn't animate those). The page changes at once over the same sky, so even then nothing cuts behind it: the palms still settle or glide out, and the homepage's scene and text still rise in (or the sheet rises in) by a plain CSS animation (`HomeArrival`, `html[data-arrive]`).
- **No support:** instant changes. **Reduced motion:** instant changes, a still backdrop, no palm sway or settle.
- No morphs, inversions or colour flashes; every move is short, eases out, and keeps one direction: things leave downward and arrive upward.

## 11. Files

- Tokens: `tailwind.config.ts` (`paper`, `ink`, `rule`, `field`, `gold`, `danger`, `ok`; `font-sans`, `font-mono`, `font-dots`; `shadow-page`, `shadow-sheet`, `shadow-menu`, `shadow-scene`), `app/globals.css` (the same as variables, the sky's CSS stand-in, the transitions), `lib/fonts.ts`, `lib/sheet.ts` (the sheet's geometry).
- The sheet: `components/page-shell.tsx`, `components/paper/sheet.tsx` (`Sheet`, `SheetContent`), route `template.tsx` files.
- Components: `components/paper/` (button, field, menu, tabs, toggle, folder, dossier, marks, mark, empty, notice, tiles, dialog, sheet, header).
- The sky: `components/backdrop/` (the muted backdrop), `components/skyline/` and `components/home/` (the homepage's scene; unchanged art).
