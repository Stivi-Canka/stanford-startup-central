# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project state

Stanford Startup Central v1: a year-round home for startups from the Stanford Founders Club community. Founders list their startup and post progress updates; investors (and anyone curious) browse startups, follow them and read their updates. Built on Next.js **16.x** (App Router) and Supabase. `next`, `@supabase/ssr` and `@supabase/supabase-js` are pinned to exact versions in `package.json`; upgrade them deliberately. Check `node_modules/next/dist/docs/` before relying on Next.js APIs you remember.

**DESIGN.md is the design source of truth.** One world built from two surfaces — the Scene (Stanford halftone dot sky, palms, skyline) and Paper (warm off-white stock, crisp ink, hairline rules, gold as the only accent) — in three page forms (`home`, `masthead`, `card`). Content never sits directly on the sky; paper never floats as a full-page box. Read it before any UI work.

The linked Supabase project is set in `.mcp.json` (Supabase MCP server). It is also the live site's database. Migrations are applied with the MCP and each one is saved in `supabase/migrations/<version>_<name>.sql`, using the version `list_migrations` reports. Apply migrations one at a time: two sent in parallel can get the same second-resolution version and the second fails.

### Schema (public, RLS on every table)

- `profiles`: one per account. `role` founder, investor or null (null until chosen; older accounts pick one on their first dashboard visit), `display_name`. Created by a trigger from the sign-up metadata (only founder/investor kept). Own row only. **The role is a dashboard preference, never authorization.** Rules in `lib/profiles.ts`.
- `startups`: `created_by` (owner, unique: one startup per account), `name`, `slug` (unique; assigned by a BEFORE INSERT trigger from the name, never sent by clients, stable across renames; "new", "edit" and UUID-shaped slugs get a suffix), `one_liner`, `website` (http/https), `stage`, `sectors` (≤3), `location`, `founded_year`, `team_size`, `founders` jsonb `[{name, program}]`, `raising`, `logo_path`, `listed` (default true), `created_at`, `updated_at` (touched on every change and when an update is posted). anon and authenticated read listed rows; owners also read their own unlisted one; owners insert/update/delete their own. Inserts and updates are granted per column (never id, slug, created_by, timestamps). The generated `Insert` type requires `slug`, so inserts cast `as TablesInsert<"startups">`. Rules mirrored in `lib/startups.ts`.
- `startup_updates`: `startup_id`, `author_id` (auth.uid()), `title` ≤120, `body` ≤2000, timestamps. Readable when the startup is visible to the caller (every column except `author_id`, which isn't granted to anon or authenticated); only the startup's owner posts, edits and deletes. View `startup_latest_updates` (security_invoker) gives each visible startup's newest update. Rules in `lib/updates.ts`.
- `follows`: `(follower_id, startup_id)` PK. Only the follower can see, add (listed startups only) or remove their own. Founders never see followers; there are no follower counts.
- `milestones`: from before v1, no longer used by the app (0 rows). Reads follow the startup's visibility; `created_by` isn't readable through the API. Kept because dropping a table needs the owner's approval.
- Storage: public bucket `startup-logos` (1 MB, PNG/JPEG/WebP). Uploads must be named exactly `<startup id>/logo-<16 hex>.(png|jpg|webp)` (`newLogoPath`); only the owner may insert/select/delete in their folder, at most 5 files per account at once (`private.own_logo_file_count()`); no overwrites (upload a new file, point `logo_path` at it, remove the old one). In storage policies always write `objects.name`: an unqualified `name` inside a subquery on `startups` resolves to `startups.name` (the bug fixed in `*_v1_security_fixes.sql`). `lib/logos.ts`.
- Schema `private` (not exposed to the Data API): trigger functions `slugify`, `startups_assign_slug`, `touch_updated_at`, `startup_updates_bump_startup`, and `own_logo_file_count` (the only one `authenticated` may execute, for the storage policy).
- Database checks mirror the app's limits: startup names ≤80 and websites ≤2048 characters, no control characters in names, one-liners or locations.

Generated database types are in `lib/supabase/database.types.ts`, and both Supabase clients are typed with them. Regenerate the file with the MCP's `generate_typescript_types` after every migration.

## Rules

- **Database changes:** make every schema change as a migration through the Supabase MCP (`apply_migration`), then save the exact SQL to `supabase/migrations/` with its recorded version. Don't run DDL through `execute_sql`, and don't change the schema in the dashboard. Run `get_advisors` (security and performance) afterwards.
- **New tables:** the migration that creates a table must also enable RLS on it, add its policies and grant explicit access to `anon` and/or `authenticated`. Never leave a table unprotected or without grants between migrations.
- **Authorization:** every Server Action and Route Handler checks the session on the server (`getViewer`/`requireViewer` in `lib/auth.ts`) and ownership (`.eq("created_by", viewer.id)` or `ownsStartup`), validates all input, and checks that a write touched a row (RLS refusals can match 0 rows silently). RLS is the final guard. Never authorize on `user_metadata` or on `profiles.role`.
- **User content** renders as text only (no `dangerouslySetInnerHTML`, no markdown). Links from user data are http/https only with `rel="noopener noreferrer nofollow ugc"`. Redirect targets are same-site paths only (`safeNextPath` in `components/auth/landing.ts`). Public queries never select `created_by`, `author_id` or follower ids (`STARTUP_PUBLIC_COLUMNS`, `UPDATE_PUBLIC_COLUMNS`).
- **Secrets:** never put a secret key (for example the Supabase secret or service-role key) in a `NEXT_PUBLIC_` variable, because Next.js ships those to the browser. Never commit `.env.local` (it's in `.gitignore`). The app uses only the publishable key.
- **Destructive operations:** ask the user before deleting data or dropping tables, even inside a migration.
- **Git:** commit directly to `main`. Create a branch only when the user asks for one.

## Commands

```bash
npm run dev      # dev server on http://localhost:3000
npm run build    # production build (also surfaces cacheComponents / prerender errors)
npm run start    # serve the production build
npm run lint     # eslint . (next/core-web-vitals + next/typescript)
npx tsc --noEmit # type-check
```

No test framework is configured.

If `cacheComponents` errors appear only during `next build`, run `next build --debug-prerender` to get stack traces that name the failing component.

Env vars go in `.env.local` (copy from `.env.example`): `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (a legacy anon key also works), and optionally `NEXT_PUBLIC_SITE_URL` (otherwise `siteUrl()` in `lib/site.ts` uses Vercel's production or deployment URL, else localhost).

## Architecture

### Routes

- `/`: the landing page, the full-screen scene only (`components/home/hero.tsx`).
- `/startups`: the catalogue (folders, filters, search, sort, "Show more"). `/startups/[slug]`: the full-page dossier. Opened from the catalogue, the same URL is intercepted into an overlay (`app/startups/@modal/(.)[slug]`, with `@modal/default.tsx` and `@modal/page.tsx` returning null). Legacy `/startups/<uuid>` links get a 308 to the slug in the proxy (and `loadDossier` redirects as a fallback). Data loading in `app/startups/_lib/dossier.ts` and `lib/catalogue.ts`.
- `/auth/*`: sign in, sign up, check your email, confirm (route handler), forgot and update password, error.
- `/dashboard`: routes by account type (`app/dashboard/page.tsx`): `FounderHome` (`components/dashboard/founder/`), `InvestorHome` (`components/dashboard/investor/`), or `RolePicker` for accounts without a type. Founder pages under `/dashboard/startup/*` (new, edit, updates, updates/new, updates/[id], logo, visibility); investor pages `/dashboard/following` and `/dashboard/feed`; `/dashboard/account` is Settings for both.
- `/privacy` (a draft for the owner to review; date in `PRIVACY_LAST_UPDATED`, `lib/seo.ts`), `app/sitemap.ts` (listed startups, `"use cache"`, hourly), `app/robots.ts`, `app/opengraph-image.tsx` (reused by `twitter-image.tsx`), `app/icon.svg`, `app/apple-icon.tsx`, `app/not-found.tsx`, `app/error.tsx`, `app/global-error.tsx`.
- Redirects in `next.config.ts`: `/founders` → `/`, `/protected` → `/dashboard`, `/startups/new` → `/dashboard`, `/startups/:id/edit` → `/dashboard/startup/edit`.

### Supabase clients, chosen by where the code runs

- `lib/supabase/client.ts`: `createBrowserClient`, for `"use client"` components (the auth forms use it).
- `lib/supabase/server.ts`: async `createClient()` built on `cookies()`, for Server Components, Route Handlers and Server Actions. Its `setAll` deliberately ignores errors, because Server Components can't set cookies; the proxy refreshes sessions instead.
- `lib/supabase/proxy.ts`: `updateSession()`, called only from the root `proxy.ts`.
- `lib/supabase/public.ts`: `createPublicClient()`, a cookie-free `anon` client for public reads on the server (catalogue, dossiers, sitemap, metadata).
- `lib/auth.ts` (server-only): `getViewer()` (session + profile, cached per request), `requireViewer(next)`, `getOwnStartupId`, `ownsStartup`.

Create a new client in each request or function. Never store one in a module-level variable (this matters on Fluid compute).

Auth checks use `supabase.auth.getClaims()`, which verifies the JWT, rather than `getUser()`.

### Session refresh and route protection (`proxy.ts`)

`proxy.ts` is Next 16's rename of `middleware.ts`, and it exports `proxy`, not `middleware`. It runs on every non-static path and calls `updateSession`, which:

1. Refreshes the session through `getClaims()`. Don't put any code between `createServerClient` and `getClaims()`, or users can get logged out at random.
2. Redirects signed-out visitors to `/auth/login?next=<path>` unless the path is public (`isPublic()`): `/`, `/privacy`, `/auth/*`, `/startups`, `/startups/<one segment>`, and the metadata routes (sitemap, robots, icons, OG images). **Every new route is therefore auth-protected by default.** To make a route public, add it to `isPublic()`.
3. 308s legacy `/startups/<uuid>` links to the slug.
4. Must return `supabaseResponse` itself. If you build a different response, copy its cookies onto it, or the browser and server sessions fall out of sync.

### Auth flow and account types

- Login uses email and password (browser client in `components/login-form.tsx`). After sign-in, users go to a safe same-site `?next=` (`safeNextPath`) or `/dashboard`, which routes by account type.
- Sign-up asks "I'm signing up as" Founder or Investor (required; `?role=` preselects) and passes it as `options.data.role`; the profiles trigger stores it. `emailRedirectTo` is `/auth/confirm?next=<safe next or /dashboard>`. Email confirmation is on.
- `app/auth/confirm/route.ts` runs `verifyOtp({ token_hash, type })` or exchanges a `?code=`, redirects only to same-site `next` values (default `/dashboard`), and sends failures to `/auth/error?error=<reason>`.
- Forgot password sends the link through `/auth/confirm?next=/auth/update-password`.
- The pending sign-up email is kept in sessionStorage (`components/auth/pending-sign-up.ts`) for "Check your email" and its Resend button.
- Server Actions in `app/actions/`: `account.ts` (`setRole`, `updateAccountType`, `updateDisplayName`, `changePassword`, `setNewPassword`), `auth.ts` (`signOut`, used as a form action), `follows.ts` (`setFollowing`, investors only). Founder actions live next to their pages in `app/dashboard/startup/**/actions.ts`.
- Supabase's built-in email service only delivers to the project team's addresses and is rate-limited; real users need custom SMTP (see README).

### `cacheComponents` and `partialPrefetching` (next.config.ts)

With `cacheComponents`, any server component that calls `cookies()` or `headers()`, or awaits uncached data, needs a parent `<Suspense>` boundary. The alternative is to cache the data with `"use cache"`. The server Supabase client reads cookies, so **every component that uses `lib/supabase/server.ts` or `lib/auth.ts` needs a `<Suspense>` boundary** (for example the header's account area, `FollowControl`, and every dashboard page body).

With `partialPrefetching`, `cookies()` can return during a runtime prerender. Supabase then reads the clock: `getClaims()` checks the token's expiry with `Date.now()`, and Next.js reports that as a "Blocking Route" error even inside `<Suspense>`. To prevent it, `createClient()` in `lib/supabase/server.ts` and `createPublicClient()` call `await io()`. Keep those calls, and add `await io()` before any other `Date.now()`, `new Date()` or `Math.random()` in server components that run after `cookies()`.

`next build` doesn't catch this error, and neither do signed-out page loads. To check for it, run `next dev` while signed in and open the pages.

`next.config.ts` also allows Server Action bodies up to 1.2 MB (logo uploads), `next/image` for the `startup-logos` bucket on this project's Supabase host only, and sends security headers on every response (nosniff, Referrer-Policy, no framing via X-Frame-Options and CSP `frame-ancestors 'none'`, `base-uri`/`object-src`/`form-action` limits, Permissions-Policy). The proxy forwards the no-store headers `@supabase/ssr` asks for whenever it refreshes session cookies, including on its redirects.

### UI

- One system (DESIGN.md). Tokens are Tailwind colours `paper.*` (`DEFAULT`, `board`, `back`, `sheet`, `wash`), `ink.*`, `rule.*`, `field`, `gold.*`, `danger`, `ok`, radii `rounded-paper` (`2px`) / `rounded-control` (`6px`), and shadows `shadow-card`/`shadow-sheet`/`shadow-menu`/`shadow-scene` (`tailwind.config.ts`), plus CSS variables in `app/globals.css` (paper surfaces use RGB channels with a day/night tint on `html[data-sky]`, set before paint by `lib/paper-tint.ts` and synced by `components/paper/tint.tsx`; `--mh` sets responsive masthead height `176 / 240 / 280px`). Fonts (`lib/fonts.ts`, on `<html>`): Schibsted Grotesk (`font-sans`), IBM Plex Mono (`font-mono`), Doto with ROND 100 (`font-dots`, page titles and big numbers only).
- Tailwind **v3** with `tailwindcss-animate`. There is no shadcn/ui. Use the shared primitives in `components/paper/` (`button`, `field`, `select`, `menu` (Radix dropdown), `chips`, `choice-list`, `file-upload`, `toggle`, `tabs`, `marks`, `mark`, `folder`, `dossier`, `monogram`, `profile-card`, `step-track`, `meter`, `toast` (`ToastProvider` mounted once in `app/layout.tsx`, `useToast`), `dialog`, `empty`, `notice`, `tiles`, `skeleton`, `tokens`); combine class names with `cn()` from `lib/utils.ts`. Note: tailwind-merge 3 drops Tailwind 3's bare `outline`, so focus rings set `[outline-style:solid]` (`tokens.ts`). Icons come exclusively from `lucide-react` at `strokeWidth={1.5}`.
- The `@/*` import alias points to the repo root.
- The sky behind every page is a single `Backdrop` canvas (`components/backdrop/`), mounted once in `app/layout.tsx` (`fixed h-lvh -z-10`) so it never remounts between routes. It subscribes to `lib/page-form.ts` (`getPageForm`, `subscribePageForm`) and `lib/layout.ts` (`mastheadHeight`) to draw all three forms: `home` (hero edge palms, paused under the homepage scene), `masthead` (sky compressed into `[0, H]` with right-aligned Stanford skyline silhouette and edge palms resting on `H`; scissored to `[0, H]` and sway paused via `IntersectionObserver` when scrolled out, never a scroll listener), and `card` (horizon at viewport bottom, larger skyline, brighter lush side palms). Between forms it glides smoothly (~460ms) only while `:active-view-transition` is active (else snaps). Falls back to a matching 3-form 2D still (`still.ts`, `?backdrop=still`) and CSS gradient (`--sky-gradient`). `?debug=sky` shows live renderer state.
- Page shells and grid (`lib/layout.ts`, `lib/page-form.ts`, `components/masthead-page.tsx`, `components/card-page.tsx`):
  - `lib/layout.ts` exports `MASTHEAD_HEIGHT`, `mastheadHeight(w)`, `CONTENT_MAX_WIDTH` (`1200`), `CONTAINER` (`1200px` inner content + `20 / 32 / 48px` padding), `HEADER_ROW`, `GRID_12` (`4 / 8 / 12` cols, `16 / 24 / 32px` gaps), and `SECTION_RHYTHM`.
  - `<MastheadPage title context? titleAs? actions? footer?>` renders browse/work pages: top masthead band (`--mh`) with Doto light-dot title (`36 / 52 / 64px`) and Plex Mono context line, full-width `paper` from `top: var(--mh)` to page bottom (`body` is `relative min-h-lvh`), and `<main>` + optional `SiteFooter` on `CONTAINER`.
  - `<CardPage maxWidth? footer?>` renders short single-task pages (auth, onboarding): a compact centered `bg-paper-board` `rounded-paper` `shadow-card` card (`sm` 440 / `md` 520 / `lg` 640px) on the full muted sky.
  - Route layouts (`app/startups/layout.tsx`, `app/dashboard/layout.tsx`, `app/auth/layout.tsx`) stay thin pass-throughs (no wrapping DOM element) so each page renders top-level `<ViewTransition>`s.
- Dashboards share `DashboardWorkspace` (`components/dashboard/workspace.tsx`: `GRID_12` with 8-col main tabs + 4-col sticky aside holding `ProfileCard`) and `DashboardContext` (`components/dashboard/context.tsx`, streaming inside `<Suspense>`). Founders edit their dossier in place (`components/dashboard/founder/editor.tsx`) with live `StartupFolder` preview and `FileUpload` logo control; investors get Following and Feed tabs (`components/dashboard/investor/`).
- Header (`components/site-nav.tsx`, `components/nav/*`): one `64px` light-on-sky bar on every page aligned to `HEADER_ROW`; fixed over the homepage (`home`), relative in-flow elsewhere. Site name, sun/moon toggle, Browse startups, and Sign in or Dashboard + account menu (`getViewer()` in `<Suspense>`). Below `md`, full-screen paper menu. Named view transition `site-header` (`share="auto" default="none"`).
- Transitions (DESIGN.md §8): `:root { view-transition-name: none }` keeps the live `Backdrop` rendering beneath the overlay while its horizon, skyline, and palms glide in sync; `site-header` holds steady at `z-index: 10`. Each page shell renders a Fragment of top-level named `<ViewTransition>`s (`site-header`, `masthead-text`, `paper`, `page-content`, `card`, `scene`, `home-copy`) with no wrapping DOM element above them. `<PageForm form>` (`lib/page-form.ts`) runs in `useLayoutEffect` (inside React 19.3's `startViewTransition` update callback), setting `html[data-form]` and — only when `:active-view-transition` is active — `html[data-vt-from]` and `html[data-vt]="<from>-<to>"` (cleared after ~900ms, or cleared immediately on non-VT navigations). All 8 pair animations (`home-masthead`, `masthead-home`, `masthead-masthead`, `masthead-card`, `card-masthead`, `home-card`, `card-home`, `card-card`) live in `app/globals.css` (no `transitionTypes` props or route `template.tsx` files). Browser Back/Forward snaps cleanly over the persistent live sky; `prefers-reduced-motion: reduce` disables all animations.
- Startups everywhere: `StartupMark` (`components/paper/mark.tsx`: the logo in a white frame over a blurred copy of itself, or the halftone emblem from `emblem-dots.ts`), `StartupFolder` (`components/paper/folder.tsx`, also the editor's live preview with `href={null}`), `Dossier` (`components/paper/dossier.tsx`), `FollowButton`/`FollowControl` (`components/follow-*.tsx`).
- Day and night follow the time at Stanford, not the visitor's clock (`lib/sky-time.ts`): golden hour from sunrise to sunset at Stanford (computed in the browser for 37.43° N, 122.17° W, no API), night otherwise, blending over about 30 minutes at each. The sun/moon button (`components/sky-mode-toggle.tsx`) shows the current mode and switches between day and night for the rest of the visit (sessionStorage `sky-override`); the next visit follows Stanford time again. `?time=day` or `?time=night` overrides both for testing. The homepage and the backdrop show night or golden hour; the paper stays light and only takes a tint (warmer and dimmer at night).
- The landing page (`app/page.tsx`, `components/home/hero.tsx`) is the full-screen scene only: `<PageForm form="home" />`, the heading (Doto readout), the tagline (`SITE_TAGLINE`), Browse startups and Add your startup (`/dashboard` when signed in, else `/auth/sign-up?role=founder`), the student-led line, and the shared header (fixed). No sections, no footer, no scroll effect, no background of its own (the backdrop shows through until the scene draws).
- The About sign (`components/skyline/sign.ts`, `aboutSign()` in `shaders.ts`) stands on the paving in front of the right arcade, drawn in dots with night and golden-hour looks. Its "i" glints for 1.2 s every 8-14 s (`SkylineEffects.glint`, off with reduced motion). `aboutSignRect(w, h, cell, avoid)` in `renderer.ts` gives its CSS-px box, or null when the framing leaves it out (tall/small screens, or no room clear of the hero text, which the hero measures and passes as `Skyline`'s `signAvoid`). The hero puts a button over it, or an About button in the text block when there is no sign. The panel is `components/about/about-panel.tsx`, shown by `about-dialog.tsx` (a native modal dialog unfolding from its trigger); the phone menu reuses it. The 2D still omits the sign, so the button draws it as SVG (`sign-mark.tsx`).
- The homepage art (`components/skyline/`) is an original Stanford scene drawn as halftone dots with WebGL. It's a close view with Memorial Church centred, Hoover Tower to its left, the Dish small on the foothills, and palms at several depths; a full moon at night, the sun low on the right by day.
  - Night: a restrained palette of warm white and pale gold on deep navy, soft blue in the shadows. Colour appears only on the mosaic, Hoover's lit belfry, the roofs and the palms.
  - Golden hour: a deep blue sky to warm amber at the horizon, amber-gold light on the sunlit sides, long soft shadows (the church's covers the left arcade), shadows lifted just enough to stay readable, Hoover's lights off, no stars or Dish beam. The mosaic is a brighter, yellower gold than the stone, with an occasional glinting tessera; the Dish is a small dark silhouette beside the sun's glow.
  - Rendering takes two passes. `fieldFrag()` in `shaders.ts` paints the scene from 2D shapes, one texel per dot (four samples per dot, or one in light mode). `DRAW_FRAG` draws each dot, sized by brightness. The field's alpha scales a dot's size: the mosaic uses it so every tessera keeps its own size.
  - `uDay` (0 night, 1 golden hour) blends the two scenes: every material has a night and a golden-hour look, passed through `pick()`. At `uDay` 0 the night is exactly the original night scene, so keep night expressions unchanged when editing.
  - `renderer.ts` handles the framing for wide and tall screens, the sun's position, the sign's box and where flyovers go.
  - `skyline.tsx` runs the loop at 30fps (20 on touch devices, which also render in light mode: one sample per dot and at most 2.6 MP of canvas): palms sway (frond tips travel 3–4 dots on each palm's own 4–6 s cycle, and a gust crosses from the left every 20–30 s), and the mosaic has a slow shimmer sweep every 14 s. At night stars twinkle, a shooting star appears every 10–20 s and the Dish sends up its beam. By day a red banner plane crosses every 60–90 s (no gulls on the homepage). It always flies right to left with the banner trailing to its right, so the words read in order as it enters, in a lane just under the header with at least 6 dots of sky above Hoover: on short, wide screens `layoutFor` shrinks the scene just enough to keep that lane clear (`PLANE_CLEAR`). The banner's messages and its 5 x 7 dot font are in `banner.ts`; the flight paths in `flyers.ts`. The loop pauses when the tab is hidden. With reduced motion it shows one still frame and no events, and re-checks Stanford time every minute. If frames keep coming in slowly, it steps down: standard resolution, then light mode, then a still frame on desktop. Phones and tablets never go still for being slow; they drop to 12fps instead.
  - The dot grid never moves, and animation only changes dots' size and colour; anything that slides by fractions of a dot makes the image shimmer. Flyovers light dots as they pass, with soft edges. That's why there is no parallax.
- The halftone scenes are never blank (`components/skyline/still.ts`, `scene-mode.ts`).
  - Chrome with graphics acceleration off has no WebGL at all (it no longer falls back to software WebGL). Then, or if WebGL setup, drawing or a lost context fails, a 2D canvas shows a still drawn in plain JavaScript: the sky, stars, moon or sun, and for the hero the foothills and ground, in the same dots (no buildings, palms or sign; those exist only as shaders). If even that fails, a CSS gradient in the scene's colours.
  - A context with a major performance caveat (software rendering) draws one real still frame and doesn't animate.
  - Canvas backing stores are capped (`cappedDpr`): at most 2x, 8.3 MP on desktop, 2.6 MP on touch devices, and the GPU's max size. Draw passes use `drawingBufferWidth/Height`.
  - The wrappers carry `data-scene` (`loading`, `live`, `still`, `backdrop`), handy for checking which path ran. On a phone without developer tools, open any page with `?debug=sky` for an on-screen readout (`components/skyline/debug.ts`): WebGL and GPU, reduced motion, frames drawn per second, mode and last error.
- Auth pages use `<CardPage>` (`AuthCard` inside a compact board-stock card on the full muted sky). `/privacy` and `app/not-found.tsx` use `<MastheadPage>`. Client error boundaries (`app/error.tsx`, `app/startups/error.tsx`, `app/dashboard/error.tsx`) render the same top-level Masthead shell with a client-safe `SiteName` header (since `SiteNav` reads session state via server-only helpers). `app/global-error.tsx` (which replaces the root layout) renders a still CSS night dot sky behind a compact board-stock card matching `CardPage`.
