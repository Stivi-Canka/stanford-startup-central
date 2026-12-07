# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project state

This repo is the official Next.js + Supabase starter (`create-next-app --example with-supabase`), not yet customized. The installed Next.js is **16.x** (App Router). `next`, `@supabase/ssr` and `@supabase/supabase-js` are set to `latest` in `package.json`, so `package-lock.json` decides the real versions. Check `node_modules/next/dist/docs/` before relying on Next.js APIs you remember.

The linked Supabase project is set in `.mcp.json` (Supabase MCP server). Migrations are applied with the MCP. Each one is also saved in `supabase/migrations/<version>_<name>.sql`, using the version the MCP's `list_migrations` reports, so the repo keeps a record. Current tables: `public.profiles` (one per account: `role` general, founder or investor, chosen at sign-up and created by a trigger from the sign-up metadata; `lib/profiles.ts`), `public.milestones` (a startup's dated journey, to the month; owners edit; `lib/milestones.ts`), and `public.startups` (name and one-liner required; optional stage, sectors, location, founded year, team size, founders as JSON and raising), used by `/startups` and `/startups/[id]`. Its rules and labels are mirrored in `lib/startups.ts`.

Generated database types are in `lib/supabase/database.types.ts`, and both Supabase clients are typed with them. Regenerate the file with the MCP's `generate_typescript_types` after every migration.

## Rules

- **Database changes:** make every schema change as a migration through the Supabase MCP (`apply_migration`), then save the exact SQL to `supabase/migrations/` with its recorded version. Don't run DDL through `execute_sql`, and don't change the schema in the dashboard.
- **New tables:** the migration that creates a table must also enable RLS on it, add its policies and grant explicit access to `anon` and/or `authenticated`. Never leave a table unprotected or without grants between migrations.
- **Secrets:** never put a secret key (for example the Supabase secret or service-role key) in a `NEXT_PUBLIC_` variable, because Next.js ships those to the browser. Never commit `.env.local` (it's in `.gitignore`).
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

Env vars go in `.env.local` (copy from `.env.example`): `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (a legacy anon key also works). `hasEnvVars` in `lib/utils.ts` is starter scaffolding. When the vars are missing, it skips the proxy auth check and shows `EnvVarWarning` instead of `AuthButton`.

## Architecture

### Supabase clients, chosen by where the code runs

- `lib/supabase/client.ts`: `createBrowserClient`, for `"use client"` components (all the auth forms use it).
- `lib/supabase/server.ts`: async `createClient()` built on `cookies()`, for Server Components, Route Handlers and Server Actions. Its `setAll` deliberately ignores errors, because Server Components can't set cookies; the proxy refreshes sessions instead.
- `lib/supabase/proxy.ts`: `updateSession()`, called only from the root `proxy.ts`.
- `lib/supabase/public.ts`: `createPublicClient()`, a cookie-free `anon` client for public reads on the server (used by `/startups/[id]` for the page and its title).

Create a new client in each request or function. Never store one in a module-level variable (this matters on Fluid compute).

Auth checks use `supabase.auth.getClaims()`, which verifies the JWT, rather than `getUser()`.

### Session refresh and route protection (`proxy.ts`)

`proxy.ts` is Next 16's rename of `middleware.ts`, and it exports `proxy`, not `middleware`. It runs on every non-static path and calls `updateSession`, which:

1. Refreshes the session through `getClaims()`. Don't put any code between `createServerClient` and `getClaims()`, or users can get logged out at random.
2. Redirects unauthenticated users to `/auth/login` unless the path is `/`, `/startups`, `/startups/<id>` (not `/startups/<id>/edit`) or `/founders`, or starts with `/login` or `/auth`. **Every new route is therefore auth-protected by default.** To make a route public, add it to that allowlist in `lib/supabase/proxy.ts`.
3. Must return `supabaseResponse` itself. If you build a different response, copy its cookies onto it, or the browser and server sessions fall out of sync.

### Auth flow

Login uses email and password. The pages live in `app/auth/*`, and each one renders a client form from `components/*-form.tsx` that calls the browser client directly. No Server Actions are involved.

Links in Supabase emails point to `app/auth/confirm/route.ts`. That route calls `verifyOtp({ token_hash, type })` (or exchanges a `?code=`), then redirects to the `next` query param if it's on this site (default `/`) or to `/auth/error?error=...`.

After login, users go to the `?next=` path when it points within this site (for example `/auth/login?next=/startups`), and otherwise to the landing page for the chosen account type (see Account types below). Sign-up's `emailRedirectTo` goes through `/auth/confirm?next=` to the same landing. `app/protected/` is the sample authenticated area, and its page runs its own server-side `getClaims()` check as well.

### `cacheComponents` and `partialPrefetching` (next.config.ts)

With `cacheComponents`, any server component that calls `cookies()` or `headers()`, or awaits uncached data, needs a parent `<Suspense>` boundary. The alternative is to cache the data with `"use cache"`. The server Supabase client reads cookies, so **every component that uses `lib/supabase/server.ts` needs a `<Suspense>` boundary**. For examples, see `AuthButton` in `app/page.tsx` and `UserDetails` in `app/protected/page.tsx`.

With `partialPrefetching`, `cookies()` can return during a runtime prerender. Supabase then reads the clock: `getClaims()` checks the token's expiry with `Date.now()`, and Next.js reports that as a "Blocking Route" error even inside `<Suspense>`. To prevent it, `createClient()` in `lib/supabase/server.ts` calls `await io()`. Keep that call, and add `await io()` before any other `Date.now()`, `new Date()` or `Math.random()` in server components that run after `cookies()`.

`next build` doesn't catch this error, and neither do signed-out page loads. To check for it, run `next dev` while signed in and open the pages.

### UI

- shadcn/ui uses the "new-york" style with a neutral base color. Theme colors are CSS variables in `app/globals.css`, mapped in `tailwind.config.ts` (Tailwind **v3**, with `tailwindcss-animate`). Add primitives with `npx shadcn@latest add <name>`, which puts them in `components/ui/`.
- Combine class names with `cn()` from `lib/utils.ts`. Icons come from `lucide-react`. Dark mode uses `next-themes` with `attribute="class"` (set in `app/layout.tsx`).
- The `@/*` import alias points to the repo root.
- Day and night follow the time at Stanford, not the visitor's clock (`lib/sky-time.ts`): golden hour from sunrise to sunset at Stanford (computed in the browser for 37.43° N, 122.17° W, no API), night otherwise, blending over about 30 minutes at each. The sun/moon button (`components/sky-mode-toggle.tsx`, in the headers left of Sign in) shows the current mode and switches between day and night for the rest of the visit (sessionStorage `sky-override`); the next visit follows Stanford time again. `?time=day` or `?time=night` overrides both for testing.
  - The UI stays dark in both modes, because golden hour is a dark scene. `/protected` and other starter pages still follow the visitor's system theme through `next-themes`.
- The homepage hero's art (`app/page.tsx`) is `components/skyline/`, an original Stanford scene drawn as halftone dots with WebGL. It's a close view with Memorial Church centred, Hoover Tower to its left, the Dish small on the foothills, and palms at several depths; a full moon at night, the sun low on the right by day.
  - Night: a restrained palette of warm white and pale gold on deep navy, soft blue in the shadows. Colour appears only on the mosaic, Hoover's lit belfry, the roofs and the palms.
  - Golden hour: a deep blue sky to warm amber at the horizon, amber-gold light on the sunlit sides, long soft shadows (the church's covers the left arcade), shadows lifted just enough to stay readable, Hoover's lights off, no stars or Dish beam. The mosaic is a brighter, yellower gold than the stone, with an occasional glinting tessera; the Dish is a small dark silhouette beside the sun's glow.
  - Rendering takes two passes. `fieldFrag()` in `shaders.ts` paints the scene from 2D shapes, one texel per dot (four samples per dot, or one in light mode). `DRAW_FRAG` draws each dot, sized by brightness. The field's alpha scales a dot's size: the mosaic uses it so every tessera keeps its own size.
  - `uDay` (0 night, 1 golden hour) blends the two scenes: every material has a night and a golden-hour look, passed through `pick()`. At `uDay` 0 the night is exactly the original night scene, so keep night expressions unchanged when editing.
  - `renderer.ts` handles the framing for wide and tall screens, the sun's position and where flyovers go.
  - `skyline.tsx` runs the loop at 30fps (20 on touch devices, which also render in light mode: one sample per dot and at most 2.6 MP of canvas): palms sway (frond tips travel 3–4 dots on each palm's own 4–6 s cycle, and a gust crosses from the left every 20–30 s), and the mosaic has a slow shimmer sweep every 14 s. At night stars twinkle, a shooting star appears every 10–20 s and the Dish sends up its beam. By day a red banner plane crosses every 60–90 s (no gulls on the homepage). It always flies right to left with the banner trailing to its right, so the words read in order as it enters, in a lane just under the header with at least 6 dots of sky above Hoover: on short, wide screens `layoutFor` shrinks the scene just enough to keep that lane clear (`PLANE_CLEAR`). The banner's messages and its 5 x 7 dot font are in `banner.ts`; the flight paths in `flyers.ts`. The loop pauses when the tab is hidden or the sections cover the hero. With reduced motion it shows one still frame and no events, and re-checks Stanford time every minute.
  - The dot grid never moves, and animation only changes dots' size and colour; anything that slides by fractions of a dot makes the image shimmer. Flyovers light dots as they pass, with soft edges. That's why there is no parallax.
- The halftone scenes are never blank (`components/skyline/still.ts`, `scene-mode.ts`).
  - Chrome with graphics acceleration off has no WebGL at all (it no longer falls back to software WebGL). Then, or if WebGL setup, drawing or a lost context fails, a 2D canvas shows a still drawn in plain JavaScript: the sky, stars, moon or sun, and for the hero the foothills and ground, in the same dots (no buildings or palms; those exist only as shaders). If even that fails, a CSS gradient in the scene's colours.
  - A context with a major performance caveat (software rendering) draws one real still frame and doesn't animate.
  - Canvas backing stores are capped (`cappedDpr`): at most 2x, 8.3 MP on desktop, 2.6 MP on touch devices, and the GPU's max size. Draw passes use `drawingBufferWidth/Height`.
  - The wrappers carry `data-scene` (`loading`, `live`, `still`, `backdrop`), handy for checking which path ran. On a phone without developer tools, open any page with `?debug=sky` for an on-screen readout (`components/skyline/debug.ts`): WebGL and GPU, reduced motion, frames drawn per second, mode and last error.
- The homepage hero is pinned (`components/home/hero-scroll.tsx`) while the sections below slide over it.
  - A fixed header (`components/home/site-header.tsx`) keeps the sun/moon button, Sign in and Sign up reachable. It turns solid and shows the site name once the hero is covered (not on phones, where there's no room).
  - If frames keep coming in slowly, the hero loop steps down: standard resolution, then light mode, then a still frame on desktop. Phones and tablets never go still for being slow; they drop to 12fps instead.
  - It sets `--hero-p` and `--hero-drift` CSS variables. The scene dims through opacity, the heading drifts and fades, and the stars fade through the shader's `uStars` uniform. The canvas is never moved or scaled on scroll.
  - Sections fade in with `components/home/reveal.tsx`.
- Pages other than the homepage use `components/page-shell.tsx` (`<PageShell background? palms?>`): a background, the site header (`components/site-nav.tsx`) and the footer (`components/site-footer.tsx`, on every page, including `/protected`). `background` is `"sky"` (default, the page sky below; `palms` adds palms) or `"dots"`: `components/dot-background.tsx`, a static near-black (`#060607`) CSS grid of faint 1px dots every 7px, fading toward the sides and bottom, fixed behind the content, with no canvas, JS or day/night, and the header without the sun/moon button (`showSkyToggle={false}`). All the `/startups*` pages use `background="dots"`, so the startups themselves are the focus.
  - The header has Startups and Founders (`components/nav-links.tsx`), the sun/moon button (hidden on pages without the sky: `showSkyToggle`) and Sign in / Sign up (`HeaderActions`, also used by the homepage's fixed header). Below `sm` it's one 64px row with a hamburger (`components/nav/mobile-menu.tsx`) holding the links and the auth buttons (`AuthButton variant="menu"`). `NavLinks` reads `usePathname()` inside its own `<Suspense>`, which dynamic routes need under `cacheComponents`. There is no investors page; account types (general, founder, investor) are chosen at sign-up.
  - Shared styles in `components/page-sky/styles.ts`: `SKY_CARD`, `SKY_PAGE`, `SKY_AVOID`, `SKY_LINK`, and `SKY_LABEL` (the small gold section labels, with a dark halo for the golden-hour sky).
- Startups: `/startups` is a grid of `components/startups/startup-card.tsx` (select `STARTUP_CARD_COLUMNS`); the homepage shows the newest three. `/startups/[id]` is the detail page (with Edit for the owner), `/startups/new` adds and `/startups/[id]/edit` edits through `components/startup-form.tsx` and the Server Actions in `app/startups/actions.ts`. Monogram tiles and stage, sector and Raising chips are in `components/startups/`.
- Milestones: the startup's page shows its journey as a timeline (`components/startups/milestones/journey-timeline.tsx`); the owner manages milestones in the Journey section of `/startups/[id]/edit#journey` (Server Actions in `app/startups/[id]/milestones/actions.ts`). Cards show the latest one: fetch it with `latestMilestones(supabase, ids)` from `lib/milestones-server.ts` (one query) and pass `latestMilestone` to `StartupCard`. Months only, and none in the future.
- Account types: sign-up asks General / Founder / Investor and passes it as `options.data.role` (the profiles trigger saves it); sign-in has the same three tabs, which set the landing page after sign-in (a safe `?next=` wins; founder: their startup or `/startups/new`; investor: `/startups`; general: `/`). `?role=` preselects a type. Helpers are in `components/auth/`; the account type can be changed on `/protected`. `app/auth/confirm/route.ts` only redirects to same-site `next` values and also accepts `?code=` links.
- `/founders` is a static page on `<PageShell palms>`. Its FAQ answers are placeholders, marked "Placeholder:" on the page.
- The auth pages (`app/auth/layout.tsx`), `/founders` and the site 404 (`app/not-found.tsx`) sit on `components/page-sky/` (the `/startups*` pages don't; they use the dot background): the hero's sky without the buildings or the moon, at a low frame rate (8fps, 15 with palms), by night (slow stars; the first shooting star within 2 s of opening the page, then one every 10–20 s) or golden hour (the sun low near the bottom right, a gull every 35–60 s). The frame rate rises only while something crosses.
  - `<PageSky palms>` (the auth pages) adds the hero's swaying palms, with gusts, at the edges: two each side on wide screens, one in each bottom corner on phones, so the middle behind the form card stays calm (`palmsFor`). The palm shader is shared as `PALM_GLSL` in `components/skyline/shaders.ts`.
  - Gulls only fly at heights clear of the header and of every element with the `sky-avoid` class. `SKY_CARD` includes it; add `SKY_AVOID` to other content they shouldn't pass behind.
  - They use the shared `SKY_PAGE` and `SKY_CARD` classes from `components/page-sky/styles.ts`.
  - The page wrapper carries `dark`, so shadcn inputs and buttons match the hero's header buttons.
