# Review of Milestones 1 and 2

Reviewed on the `landing-story` branch, December 14, 2026. The two commits under review are on local `main` and were never pushed:

- **M1**, `7bf19a8`: "fixes, polish, validation, dates, skeletons, and enforcing CSP". 62 files, about 5,200 lines added.
- **M2**, `e409ae6`: "landing-page introduction below the hero". 11 files.

## Where the milestones are defined

**Milestones 1 to 7 aren't written down anywhere I could find.** I searched:

- every tracked file and every branch;
- the git history;
- `CODEX_PROMPT.md` and `docs/roadmap.md`;
- the local Claude Code, Codex and Gemini session logs on this machine.

The only "milestones" anywhere are older:

- `CODEX_PROMPT.md` describes the previous round's M1 to M3 (design language, account types, QA). That round is already on `origin/main`.
- `docs/roadmap.md` lists unbuilt features, unnumbered.

The plan that defined this round's M1 to M7 was presumably a prompt given to the previous agent, and it was never committed. So I reviewed each commit against three things:

- its own commit message;
- the DESIGN.md rules it rewrote;
- the project rules in CLAUDE.md.

**Worth doing:** commit the M1 to M7 plan to `docs/`, so the next session can check work against it.

## What's solid

### M1

- **Server Actions kept their guards.** `app/dashboard/startup/actions.ts` shrank by 180 lines, but only duplicated validation was removed. Every action still:
  - runs `getViewer()`;
  - filters on `.eq("created_by", viewer.id)`;
  - checks that a row came back.
  
  Validation now lives once, in `components/dashboard/founder/startup-model.ts`, which the server and the editor share.
- **`/api/search` is safe.** It's public, cookie-free (anon client), limited to listed startups and to folder columns (never `created_by`). Queries are capped at 80 characters and 6 allowlisted terms.
- **`lib/urls.ts` normalises only plain web addresses.** It never rewrites `javascript:`, `data:`, `mailto:` or `//` input, and its output fits the database checks.
- **`RelativeTime` is hydration-safe.** It renders an absolute UTC date on the server and switches to relative time after mount.
- **The enforced CSP holds.** The production server, with the M1 headers, logged no CSP violations on `/`, `/startups`, a dossier, `/privacy`, `/auth/login` or `/auth/sign-up`. On `/` that held while scrolling the page end to end.
- **Conventions hold.** No new dependencies. Lucide icons stay at stroke 1.5. `tsc` and `lint` pass.

### M2

- The hero's WebGL loop pauses off screen with an `IntersectionObserver`, not a scroll listener.
- The dark ground below the hero matches the scene's bottom edge exactly (`--hero-ground`), with no seam.
- About on `/` (plaza sign, fallback button, phone menu) scrolls to the introduction and moves focus to its heading. Reduced motion is respected.
- The `$2.7T` readout rendered complete on the server, so it worked without JavaScript.

## Bugs and sloppiness

### Fixed on this branch (landing page and shared layout)

1. **The landing page had two alignment systems.** The hero copy was padded from the viewport edge (`px-5 / px-10 / px-14`), so at 2560px it started at x=56. Every section below sat on the 1296px `CONTAINER`. Now the hero copy, every section, the Founders Club block and the footer all use `CONTAINER`. Their left edges measure identical at 375, 768, 1280, 1440, 1920 and 2560.
2. **"More below" sat on the viewport's right edge.** It was a `justify-between` child of the full-width row. The vertical dotted line beside it is the right-hand edge palm's trunk in the approved scene art, not a scroll indicator. The cue now holds the container's right edge and has its own dotted track with a gold dot running down it.
3. **The introduction was cramped.** The plaque lead, the 3×2 grid, the "next one" headline and a 46px-tall `$2.7T` were packed into one band with 16–28px gaps. That band is now three sections with their own rhythm (§6.17).
4. **The `$` read as a sparkle.** It was a 5×7 dollar sign in gold at 46px. It is now a 7×9 glyph whose bar runs above and below the S, in the same ink as the digits.
5. **Two facts were wrong, though DESIGN.md called them "verified".**
   - *"Alumni and faculty".* The `$2.7T` caption credited "Stanford alumni and faculty". The Eesley & Miller report counts only firms founded by alumni.
   - *The plaques.* The lead said bronze plaques had been set "in front of Memorial Church" since 1896. In 1896 the church was still only planned (Stanford Facts), and Stanford's own sources disagree on brass or bronze.
   - *The citation link.* It pointed to a news story headlined "nearly $3 trillion". It now points to the report itself.
6. **The scroll cue's accessible name didn't match its label.** Its `aria-label`, "Scroll to Stanford Founders Club introduction", differed from the visible "More below" (WCAG 2.5.3, label in name). The visible text is now the name.
7. **The landing footer duplicated `SiteFooter`.** `SiteFooter`'s comment also still said the homepage has no footer. The landing page now uses `SiteFooter`.
8. **`overflow: hidden` on the plaque band would break a sticky child.** It is now `overflow: clip`.
9. **The `$2.7T` readout re-rendered its whole SVG through React state to light up.** It now toggles one `data-state` attribute on the element.
10. **The blank "20__" plaque repeated the Browse startups link right above the real one,** with the label "20__, unfinished plaque — Browse startups". The plaque is now decorative, with screen-reader text, and the Browse startups button follows it.
11. **Docs drifted.**
    - CLAUDE.md still described the landing page as "the full-screen scene only… no sections, no footer".
    - CLAUDE.md still described the homepage header as fixed; M2 made it absolute.
    - DESIGN.md §6.17 capped the page at "~2 screens", which the new brief replaces.
    
    All three are updated.

### The 2560px centering bug

**I couldn't reproduce it.** The shared container (`CONTAINER` and `HEADER_ROW` in `lib/layout.ts`) is already `mx-auto w-full max-w-[1296px]`.

At 2560×1440 in headless Chromium, content runs from x=680 to x=1880, centered on 1280. That holds:
- at device pixel ratios 1, 1.5 and 2;
- after resizing from 1280 or 1920 to 2560;
- on every page I could reach signed out: the catalogue, a dossier (direct and in the overlay), privacy, the auth pages, 404 and the landing page;
- on the folder-study page in `out/`.

Signed-in pages (dashboards, the founder editor's folder preview) couldn't be loaded without a test account, and creating one would touch the live Supabase project. Their shell, `MastheadFrame`, uses the same `CONTAINER`.

**Possible causes:**
- The hero copy pinned at x=56 (fixed here) made the landing page look off-center.
- An offset of exactly 320px at a 2560px width also matches viewing a 1920px-wide layout at 133% zoom.

If you still see it, the URL, browser zoom and screen scale would pin it down.

### For later (not landing page or shared layout)

#### From M1

- **Command palette: Enter can open the wrong startup.** `components/paper/command-palette.tsx`: typing resets the highlight to row 0, but results lag behind by the 140ms debounce plus the fetch. Typing "acme" and pressing Enter quickly opens the first recent startup instead.
- **Command palette: stale rows after a failed search.** After a failed search the list is hidden, but the old results stay navigable. Arrow keys and Enter move through invisible rows, and `aria-activedescendant` points at a missing id.
- **Printed dossiers carry relative dates.** The print layout (DESIGN.md §6.15) keeps `RelativeTime`, so a forwarded PDF says "3 weeks ago" forever.
- **Older startups can become unsaveable.** `maxFoundedYear` in `startup-model.ts` dropped from next year to this year. A startup saved earlier with next year's date can't save any edit until the year changes.
- **Profile forms overwrite edits typed during a save.** All fields reset to the saved values when the save returns. The founder editor already guards against this.
- **The 8-character password minimum is browser-only.** Raise Supabase Auth's minimum password length to 8 to enforce it on the server (dashboard setting).
- **Toasts contradict CLAUDE.md.** M1 added toasts on every in-place save, on top of the inline `SaveRow`, so each outcome shows twice. CLAUDE.md reserves toasts for outcomes that close the form. M1 rewrote DESIGN.md §6.4 to allow it, so the two docs now disagree.
- **The founder editor rebuilds `SaveRow` by hand,** although DESIGN.md asks for `SaveRow`.
- **Saves refresh twice.** `router.refresh()` follows actions that already call `revalidatePath`, and every profile or name save runs `revalidatePath("/", "layout")`, which invalidates every page.
- **Dead code:**
  - `formatDate` and `formatAdded` in `lib/startups.ts`;
  - `DEMO_URL_MAX` and `WEBSITE_MAX`;
  - the `looking_for_present` field the server no longer reads.
- **Duplication:**
  - `lib/urls.ts` re-implements helpers from `lib/profiles.ts`;
  - `/api/search` copies the catalogue's search loop;
  - the three profile forms share about 250 near-identical lines;
  - the palette is 616 lines.
- **CLAUDE.md doesn't mention `/api/search` or the command palette.**

#### Shared and older (noticed, not fixed)

- **Chromium warns about the Permissions-Policy header on every page:** "Unrecognized feature: 'browsing-topics'". It's harmless, but it's console noise.
- **Without JavaScript, the header never shows Sign in or Dashboard.** The account slot streams inside `<Suspense>`, and streamed content needs JavaScript to swap in. Also, the hero's fallback About button stays `invisible` until it is measured. This predates M1.
- **The Founders Club figures (53 startups, 150+ firms) need the club's confirmation.** They come from M2 and I couldn't check them against a public source.
