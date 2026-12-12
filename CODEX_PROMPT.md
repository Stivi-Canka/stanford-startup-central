# Prompt for Codex: elite design pass on Stanford Startup Central

You are the lead product designer and a senior front-end engineer taking over a live, working website. Your job is a comprehensive review of the design language and its implementation, followed by the edits that turn it into a professional-grade, elite product: the kind of site a top studio would ship. You may restructure components, layouts and the design system, but you keep the site's identity and you never break what works.

Read this whole prompt before doing anything. Then read, in this order: `CLAUDE.md` (the full project rules and architecture; it's written for another agent but every rule applies to you), `AGENTS.md`, `DESIGN.md` (the design source of truth you're reviewing and will rewrite), `README.md`.

---

## 1. The project

**Stanford Startup Central** is a year-round home for startups from the Stanford Founders Club community, a student-led project (not an official Stanford site).

- **Founders** list their startup (one per account) and post progress updates.
- **Students** and **investors** browse the catalogue, follow startups, read a feed of their updates, and keep a private profile (students can upload a private PDF resume).
- Anyone can browse the catalogue and read dossiers without an account.

The product loop decides every screen: list, post, browse, follow, read, complete your profile. Anything that doesn't serve that loop doesn't belong on screen.

**Repo:** `/Users/stivi/Developer/sfc-startup-central`, GitHub `Stivi-Canka/stanford-startup-central` (public). **Live:** https://stanford-startup-central.vercel.app. Vercel deploys every push to `main`. Check a deploy with `curl -s https://api.github.com/repos/Stivi-Canka/stanford-startup-central/commits/<sha>/status` (context "Vercel") until it's `success` or `failure`. The `gh` CLI isn't installed.

### Stack
- **Next.js 16.5** App Router with `cacheComponents` and `partialPrefetching`, React 19.3, TypeScript. `proxy.ts` replaces `middleware.ts`. Next 16 differs from what you remember: check `node_modules/next/dist/docs/` before using an API.
- **Supabase** (Postgres + RLS, Auth with email and password, Storage) via `@supabase/ssr`. The linked project is **the live production database**.
- **Tailwind CSS v3** + `tailwindcss-animate`. No shadcn/ui: the site has its own primitives in `components/paper/`. Icons: `lucide-react` at `strokeWidth={1.5}` only.
- Fonts via `next/font`: **Doto** (dot-matrix, `ROND` 100; page titles and big numbers only), **Schibsted Grotesk** (headings, body, UI), **IBM Plex Mono** (labels, metadata, counts).

### Commands
```bash
npm run dev       # http://localhost:3000 (one may already be running: reuse it, don't kill a server you didn't start)
npm run build     # also catches cacheComponents / prerender errors
npm run lint
npx tsc --noEmit
```
No test framework. "Blocking Route" clock errors appear only in `next dev` while signed in.

---

## 2. Where things stand (all live on `main`, commit a2fb3c6)

Three milestones just shipped:

1. **M1, design language and layouts.** One world, two surfaces, three scene forms (below). One fixed WebGL halftone sky canvas behind every page (`components/backdrop/`), page shells `MastheadPage` and `CardPage`, a full paper component set, View Transitions between page forms.
2. **M2, account types and profiles.** A third account type (Student), one private profile table per type (`student_profiles`, `founder_profiles`, `investor_profiles`), sign-up "I'm joining as" Student / Founder / Investor, 2–3 step onboarding wizards, `/dashboard/profile`, account-type switching in Settings that keeps each type's answers, a private `resumes` bucket (browser uploads directly, then the server verifies it's a real PDF), a student dashboard with a profile-completeness meter, and new startup fields (description ≤200 words, demo link, "looking for", structured founders with role/affiliation/LinkedIn).
3. **M3, end-to-end QA.** Every flow was exercised with test accounts for each type in headless Playwright, the bugs found were fixed, and all test data was deleted.

Functionally the site works. **Your job is design quality.** It's consistent and decent, but not yet elite.

---

## 3. The design language today (summary of DESIGN.md; read the real file)

**Two surfaces.**
- **Scene:** the Stanford campus sky drawn as halftone dots (palms, skyline). Day/night follows real sunrise/sunset at Stanford (`lib/sky-time.ts`), with a sun/moon toggle in the header and `?time=day|night` for testing. It holds only the header, the homepage hero, and masthead titles.
- **Paper:** all content, in warm off-white stocks with crisp ink and hairline rules. Gold is the **only** accent. Content never sits directly on the sky. Paper never floats as a full-page box.

**Three scene forms** (`<PageForm form>` in `lib/page-form.ts`):
- `home`: `/` only. The full interactive WebGL scene (Memorial Church, Hoover Tower, the Dish, palms, moon or golden-hour sun, an About sign on the plaza) with the hero copy at the lower left.
- `masthead`: every browse/work page (catalogue, dossier, dashboards, profile, settings, privacy, 404, errors). A sky band at the top (`--mh` 176/240/280px) holds the Doto title and one mono context line. Palms sit at the edges and a skyline silhouette on the horizon. Full-width paper starts below it.
- `card`: short single-task pages (auth, onboarding). A muted full sky with one compact centered paper card (440/520/640px).

**Tokens** (`tailwind.config.ts`, `app/globals.css`):
- Paper surfaces: `paper`, `paper-board`, `paper-back`, `paper-sheet`, `paper-wash`. They use RGB-channel CSS vars with a night tint on `html[data-sky]`.
- Ink: `ink`, `ink-2`, `ink-3`. Rules and borders: `field`, `rule-strong`, `rule`.
- Accent and status: `gold` (fills only), `gold-ink` (gold as text or stroke), `danger`, `ok`.
- Radii: `rounded-paper` 2px, `rounded-control` 6px. Shadows: `shadow-card`, `shadow-sheet`, `shadow-menu`, `shadow-scene`.

**Grid and type.** The grid is 12/8/4 columns, max 1200px, on a 4/8px spacing scale. The type scale is in DESIGN.md §4.1.

**Identity elements to keep:**
- halftone dot scene
- Doto readouts
- paper and ink
- letter **folders** in the catalogue and white **dossier** records
- the four-segment **stage track**
- the solid gold **Raising** label
- gold as the only accent

**Key files:**
- shells and layout: `components/masthead-page.tsx`, `components/card-page.tsx`, `lib/layout.ts`, `lib/page-form.ts`
- component set and tokens: `components/paper/*`, `components/paper/tokens.ts`
- header: `components/site-nav.tsx`, `components/nav/*`
- catalogue and dossier: `components/catalogue/*`, `app/startups/**`
- dashboards: `components/dashboard/**`, `app/dashboard/**`
- onboarding and auth: `components/onboarding/*`, `components/auth/*`, the auth forms in `components/*-form.tsx`
- transitions: `app/globals.css`, keyed on `html[data-vt="<from>-<to>"]`

---

## 4. What you are asked to do

### Phase A: audit (no edits yet)
1. Run the site locally and screenshot every page in both states that matter: signed out and signed in as each account type, empty and full, at **1440×900 (night)** and **390×844 (day)**, plus a few at 768. Keep the matrix lean; don't shoot every combination.
2. Review it like a design director at a top studio:
   - hierarchy, typographic rhythm and scale
   - spacing consistency, grid alignment, density
   - component consistency, every interaction state
   - empty, loading and error states
   - mobile ergonomics
   - contrast (WCAG AA), motion quality
   - whether each page feels considered or merely assembled
3. Also review the **structure**: is the component set coherent? Are there duplicate patterns, one-off styles, or class soup that should become tokens or primitives? Is `DESIGN.md` precise enough to keep the site consistent?
4. Write the audit and a prioritized plan in a scratch file outside the repo (or a `docs/` note if you want it kept). For each change, say what's wrong, why it matters, and what you'll do.

### Phase B: implement, in passes
Make the edits that raise the whole site to professional grade. You have latitude to:
- refine the type scale, spacing rhythm, colour tokens and surfaces
- redesign page layouts (catalogue, dossier, dashboards, profile, settings, onboarding, auth, privacy, 404)
- unify and upgrade the components, consolidate duplicate patterns, improve states and micro-interactions
- rewrite copy to be shorter and plainer
- tune the masthead and card forms of the backdrop

Work in coherent passes, for example: (1) system/tokens, (2) primitives, (3) page shells, (4) pages, (5) polish and motion. Verify after each pass.

**Already flagged by the last design review and still open** (verify them and fix what's right to fix):
- **Inconsistent controls:**
  - the account-type cards use a radio circle in the first-visit picker but a top-right check in Sign up and Settings
  - the password field in Settings uses a mono "Show" text toggle while Sign in/up use a Lucide eye icon
  - Settings uses outline buttons for every save while Profile uses a filled primary
- **Single-column pages leave the grid empty:** Settings and the role picker sit in a 640px column, leaving 5 grid columns empty on desktop. Rethink single-column work pages on the 12-column grid.
- **Duplicate feedback:** success and error are shown both inline and as a toast (resume upload, profile saves). Pick one rule and apply it everywhere.
- **Native validation bubbles:** sign-up shows the browser's "Please fill out this field" bubble instead of the designed inline error.
- **Catalogue no-results state:** about 150px of dashed blank folder with text pushed to the bottom, in 1 of 3 columns, and "Clear filters" appears twice.
- **Dossier alignment:** the action row starts at the name column (x≈280) while prose and records start at the logo edge (x≈168), so there are two left edges. The 880px sheet sits left in the 1200px container, leaving a ~320px blank strip.
- **Founder editor:** the sticky save bar overlaps the form between fields, runs to the sheet edges and breaks the hairline rhythm.
- **Profile alignment:** the first form heading doesn't line up with the top of the aside ProfileCard, and section headings differ by role ("Background" vs "Founder profile").
- **Onboarding step track:** it repeats the step name (step heading plus the same label under the bar).
- **Homepage at 390px:** the About link falls alone at the very bottom of the viewport.
- **Night masthead:** palms and skyline are barely visible (day is fine). Improve legibility of the identity without hurting the title's contrast.
- **Header while the session streams:** the signed-in items (Dashboard, account icon) pop in after an invisible placeholder, so "Browse startups" shifts. Hold the exact width.

### Phase C: verify and ship
- Run `npx tsc --noEmit`, `npm run lint` and `npm run build`, all clean.
- Re-shoot the same lean screenshot set and compare before and after **side by side** for every changed page. Check:
  - no horizontal overflow at 390
  - no console errors
  - focus states visible
  - `prefers-reduced-motion` respected
- Update `DESIGN.md` so it describes the final system as enforceable rules (tokens, scale, components, states, layout, motion), and update `CLAUDE.md`/`README.md` where structure changed.
- Commit to `main` in logical commits (the project commits directly to `main`), push, and confirm the Vercel deploy succeeds.
- Final message to the owner:
  - what changed, page by page
  - every judgment call
  - anything you skipped and why
  - anything they need to do

---

## 5. Hard rules (non-negotiable)

**Design**
- **Keep the identity** listed in §3. Gold stays the only accent. Doto stays limited to page titles and big numbers.
- **Don't touch the homepage scene art or animation** (`components/skyline/*`: shaders, palms, buildings, flyovers, the About sign). You may refine the hero's text layout and the header.
- The user has said before: when refining an approved look, avoid **tone drift**. Big changes are welcome this time, but show before/after side by side, and don't change the overall mood (light warm paper, crisp ink, halftone sky) without a clear reason you can state.
- Icons: Lucide only, stroke 1.5. Copy: sentence case, no ALL-CAPS eyebrows, no middle-dot meta strings, plain verbs.

**Engineering**
- **Don't break behaviour.** All flows work today: sign up/in, onboarding, profile edits, type switching, resume upload/download/remove, logo upload, updates, follows, catalogue filters, the dossier overlay (intercepted route), View Transitions. Keep server actions, validation and data flow intact unless a design change truly needs them changed.
- Follow `CLAUDE.md`'s `cacheComponents` rules. Any component using `lib/supabase/server.ts` or `lib/auth.ts` needs a `<Suspense>` boundary. Keep the `await io()` calls.
- View Transitions: page shells render a Fragment of top-level `<ViewTransition>`s with **no wrapping DOM element above them**, or enter/exit won't fire. Keep route layouts thin pass-throughs. Keep `prefers-reduced-motion` support.
- **No new npm packages** unless truly necessary and widely used, and ask the owner first.
- Combine classes with `cn()` (tailwind-merge 3 drops bare `outline`; focus rings use `[outline-style:solid]`).

**Data and security** (the database is production)
- This is design work: **no schema changes** unless unavoidable. If one is, it must be an additive migration with RLS, policies and grants, applied deliberately and documented. Never edit the schema in a dashboard.
- Never put secrets in `NEXT_PUBLIC_` vars or commit `.env.local`. Never authorize on `profiles.role` or `user_metadata`.
- User content renders as text only. User links are http/https only with `rel="noopener noreferrer nofollow ugc"`.
- **Ask before deleting any real data.** There are 2 real accounts and 1 real startup. Don't modify them.

**Browser**
- Use **headless Playwright Chromium only.** **Never open the owner's Google Chrome**, and don't install other browsers. A Chromium headless shell is already at `~/Library/Caches/ms-playwright/chromium_headless_shell-1148/chrome-mac/headless_shell`. Pair it with `playwright-core@1.49.1` installed **outside the repo** (e.g. `npm install --offline playwright-core@1.49.1` in a temp folder; it's in the npm cache). Launch it with `executablePath` pointing at that shell.

**Signed-in screenshots**
- You need accounts. Supabase's built-in email can't send to test addresses, so if you have database access, create confirmed test users (`qa-<random>-student@example.com` etc.) directly in `auth.users` + `auth.identities` with a bcrypt password via `extensions.crypt`.
- **Delete every test account and all its data when done.** Remove storage files first through the Storage API while signed in as each owner (SQL deletes on `storage.objects` are blocked), then delete the users; the cascade removes the rest. Verify nothing is left.
- If you have no database access, ask the owner to create the test accounts instead of inventing workarounds.

---

## 6. What "elite" means here

- **Calm, confident hierarchy.** Each page has one clear primary action and an obvious reading order. Nothing competes with the title or the content.
- **A rhythm you can feel.** One spacing scale applied with discipline, consistent vertical rhythm between sections, aligned edges (one left edge per column), deliberate density.
- **Typography carries the personality.** A tight, intentional scale. Mono used for real metadata, not decoration. Doto as a rare, striking moment.
- **One component language.** Identical controls look and behave identically everywhere, and every state (hover, focus, active, disabled, loading, error, success) is designed.
- **Empty, loading and error states feel designed.** They invite the next action and never look broken or blank.
- **Mobile is first-class.** Thumb-reachable actions, no cramped rows, no orphaned buttons.
- **Motion is short and purposeful** (120–500ms, ease-out, consistent direction). No flashes, no layout shift.
- **Accessible:** WCAG AA contrast, visible focus, semantic structure, labels and live regions intact.
- **Restraint.** Remove anything that doesn't earn its place. Distinctive, not decorated; specific to Stanford and this community, never a generic SaaS template.
