# Stanford Startup Central

A year-round home for startups from the Stanford Founders Club community. Founders list their startup and post progress updates; students and investors, and anyone curious, browse the startups and follow them to keep track of their progress.

A student-led project of Stanford Founders Club. Not an official Stanford University website.

## Stack

- **Next.js 16** (App Router) with `cacheComponents` and `partialPrefetching` on (`next.config.ts`). React 19, TypeScript.
- **Supabase**: Postgres with row level security, Auth (email and password) and Storage (startup logos, private student resumes), through `@supabase/ssr` and `@supabase/supabase-js`.
- **Tailwind CSS v3** with `tailwindcss-animate`, and the site's own primitives in `components/paper/` (no shadcn/ui). Icons from `lucide-react` at stroke 1.5; fonts are Schibsted Grotesk, IBM Plex Mono and Doto through `next/font`.
- Hosted on **Vercel**.

`next`, `@supabase/ssr` and `@supabase/supabase-js` are pinned to exact versions in `package.json`. Next.js 16 differs from older versions in places (for example `proxy.ts` replaces `middleware.ts`); its docs ship in `node_modules/next/dist/docs/`.

## Local setup

1. Copy the environment file and fill it in from your Supabase project's API settings:

   ```bash
   cp .env.example .env.local
   ```

   | Variable | |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | The project URL. |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The publishable key (a legacy anon key also works). |
   | `NEXT_PUBLIC_SITE_URL` | Optional. The site's public origin, used for metadata, the sitemap and robots.txt. Without it, Vercel's production or deployment URL is used, or `http://localhost:3000`. |

   Never put a secret or service-role key in a `NEXT_PUBLIC_` variable: Next.js sends those to the browser. `.env.local` is git-ignored; keep it that way.

2. Install and start:

   ```bash
   npm install
   npm run dev
   ```

   The site runs on http://localhost:3000.

## Scripts

```bash
npm run dev       # dev server on http://localhost:3000
npm run build     # production build (also catches cacheComponents and prerender errors)
npm run start     # serve the production build
npm run lint      # eslint . (next/core-web-vitals + next/typescript)
npx tsc --noEmit  # type-check
```

There's no test framework. Check changes with the type-check, lint and a build. If a `cacheComponents` error appears only during `next build`, `next build --debug-prerender` names the failing component. Clock-read errors after `cookies()` show up only in `next dev` while signed in (see Conventions).

## Project structure

```
app/
  page.tsx               landing page: the full-screen halftone hero
  startups/              the catalogue (/startups) and each startup's dossier (/startups/<slug>)
  auth/                  sign in, sign up, password reset, and confirm/ (the route every email link opens)
  onboarding/            the 2-3 step setup after sign-up, per account type
  dashboard/             the signed-in app: home (by account type), profile/, Settings (account/), founder pages (startup/), following/ and feed/
  actions/               shared Server Actions (sign out, follow, account settings and deletion, role profiles, resumes)
  privacy/               the privacy page (a draft for the site owner to review)
  not-found.tsx          the site's 404
  error.tsx              the error screen for any page; global-error.tsx if the root layout fails
  opengraph-image.tsx    the share image (twitter-image.tsx reuses it), icon.svg, apple-icon.tsx
  sitemap.ts, robots.ts
components/
  paper/                 the one component set: buttons, fields, selects, chips, file upload, tabs, folder, dossier, marks, toasts, dialogs, empty states, skeletons
  masthead-page.tsx      server header and shared masthead-frame.tsx for pages and error boundaries
  card-page.tsx          compact single-task shell for authentication and onboarding
  backdrop/              the single fixed sky canvas behind every page (home, masthead and card forms)
  dashboard/             student, founder and investor dashboard screens, profile forms
  onboarding/            the per-type onboarding wizards
  catalogue/             filters, search, folder grid, dossier overlay and loading states
  auth/                  shared role selector, password field, validation and authentication cards
  skyline/               the landing hero's WebGL halftone scene, with a 2D and CSS fallback
  home/, nav/, about/    the landing page, the header and mobile menu, the About panel
lib/
  supabase/              clients (browser, server, proxy, public) and generated database types
  auth.ts                getViewer(), requireViewer(), ownership checks (server only)
  startups.ts, updates.ts, logos.ts, profiles.ts, resumes.ts
                         rules and labels mirrored from the database's check constraints
  site.ts, seo.ts        site name and copy, absolute URLs, the share image's metadata
  sky-time.ts            day or night, by the time at Stanford
  layout.ts, page-form.ts  the grid and masthead heights; which scene form the current page uses
supabase/migrations/     every schema change, as applied
proxy.ts                 session refresh and route protection (Next 16's middleware)
DESIGN.md                the design rules
docs/roadmap.md          written plans for the larger features not built yet
```

### Routes and access

`proxy.ts` (through `lib/supabase/proxy.ts`) refreshes the session on every request and sends signed-out visitors to `/auth/login?next=<path>` unless the path is public: `/`, `/privacy`, `/auth/*`, `/startups`, `/startups/<slug>`, and the metadata routes (sitemap, robots, icons, share images). Everything else, including all of `/dashboard`, needs an account, and each dashboard page checks the session again with `requireViewer()`. To make a new route public, add it to `isPublic()` in `lib/supabase/proxy.ts`.

Redirects for retired pages are in `next.config.ts`: `/founders` to `/`, `/protected` to `/dashboard`, `/startups/new` to `/dashboard`, `/startups/<id>/edit` to `/dashboard/startup/edit`.

## Data model

All tables are in `public`, with row level security on and explicit column grants. Generated types are in `lib/supabase/database.types.ts`.

| Table | What it holds | Who can do what |
| --- | --- | --- |
| `profiles` | One row per account: `role` (student, founder, investor, or null until chosen) and an optional `display_name`. Created by a trigger from the sign-up metadata. | Each account reads and changes only its own row. The role picks the dashboard; it's never used for authorization. |
| `student_profiles`, `founder_profiles`, `investor_profiles` | One table per account type, keyed by `user_id`. Required onboarding answers are `NOT NULL`, so a row means that type's onboarding is done. Switching type in Settings keeps every table's answers. Students: affiliation, major, LinkedIn, resume metadata, opportunities, industries, expertise, connections. Founders: affiliation, `founder_role`, LinkedIn, website. Investors: type, firm, title, affiliation, industry focus, firm description, LinkedIn, firm website. | Private: each account reads and writes only its own rows. |
| `startups` | One per founder account (unique `created_by`): name, one-liner, description (up to 200 words), website, `demo_url` (https), stage, sectors, `looking_for` (investors, students), location, founded year, team size, founders (JSON: name, role, affiliation, LinkedIn), raising, `logo_path`, `listed`. The `slug` is set by a trigger when the startup is added and never changes. | Anyone reads listed startups; owners also read their own unlisted one. Owners add, edit and delete their own. |
| `startup_updates` | A startup's progress updates: title (up to 120 characters) and body (up to 2,000). Posting one bumps the startup's `updated_at`. | Readable when the startup is visible to the reader; only the startup's owner posts, edits and deletes. |
| `follows` | Which account (student or investor) follows which startup. | Private: only the follower sees, adds or removes their own follows, and only listed startups can be followed. Founders never see who follows them. |
| `milestones` | Dated milestones from the earlier journey timeline. | Same visibility as the startup; owners write. |

- **View** `startup_latest_updates`: each visible startup's newest update, with `security_invoker` so the reader's RLS applies.
- **Storage**: the public `startup-logos` bucket (PNG, JPEG or WebP, up to 1 MB). Files live at `<startup id>/logo-<16 hex>.(png|jpg|webp)`; only the startup's owner can upload, list or delete in that folder, each account can hold at most 5 files at once, and nothing is overwritten (a new logo is a new file, then the old one is removed). The Server Action checks each file's real type from its bytes; files uploaded straight through the Storage API are checked only by their declared type, and the site shows logos only through `next/image`.
- **Storage**: the private `resumes` bucket (PDF, up to 5 MB). Files live at `<user id>/resume-<16 hex>.pdf`; only the owner can upload, read or delete, at most 5 files per account, never overwritten. The browser uploads straight to the bucket (Vercel caps Function request bodies at 4.5 MB), then a Server Action reads the file back, checks its size and `%PDF-` header, saves it on `student_profiles` and deletes the account's other resume files. Downloads use 60-second signed URLs.
- **Deleting an account**: people delete their own account at the end of Settings (`/dashboard/account`), confirming in a dialog by typing their account email. The Server Action `deleteAccount` (`app/actions/account.ts`) checks the session and the typed email (case-insensitive), then, with the person's own session (the owner-only storage policies allow it), clears the database references and removes their files in `resumes/<user id>/` and, if they own a startup, `startup-logos/<startup id>/`. It then calls `public.delete_own_account()`, a `SECURITY DEFINER` function that takes no arguments, deletes only `auth.uid()` from `auth.users`, and is executable by `authenticated` only. The foreign keys cascade to the profile rows, startup, updates and follows. Finally it signs out and redirects home. Storage objects aren't covered by the cascade, which is why the files go first. To delete an account by hand (for example someone who can't sign in), do the same in that order: their files in both folders, then the user in Authentication.
- **`private` schema**: trigger helpers the Data API must not reach (slug assignment, `updated_at` touches, the update bump), with execute revoked from `anon` and `authenticated`.
- An event trigger (`public.rls_auto_enable()`) turns RLS on for every new table in `public`.

The rules in `lib/startups.ts`, `lib/updates.ts`, `lib/logos.ts` and `lib/profiles.ts` mirror the check constraints. Keep them in step with the migrations.

## Design

[DESIGN.md](DESIGN.md) defines the layout, typography, colours, controls and transitions. The homepage shows the full Stanford halftone scene. Browse and work pages use a sky masthead over full-width paper. Authentication and onboarding use a compact paper card. Day and night follow Stanford time.

Use `components/paper/tokens.ts` for shared styles and `lib/layout.ts` for the grid. Reuse `RoleChoice`, `PasswordInput`, the form helpers in `components/paper/form.ts` and `SaveRow` across account screens. Show results inline while the form stays visible. Use a toast when the action closes the form or navigates away.

## Conventions

- **Schema changes** are migrations applied through the Supabase MCP server (`apply_migration`; the linked project is set in `.mcp.json`). Save the exact SQL to `supabase/migrations/<version>_<name>.sql` with the version `list_migrations` reports, then regenerate `lib/supabase/database.types.ts` (`generate_typescript_types`). Don't run DDL through `execute_sql` or change the schema in the dashboard.
- **New tables**: the migration that creates a table also enables RLS, adds its policies and grants explicit access to `anon` and/or `authenticated`.
- **Supabase clients**: `lib/supabase/client.ts` in client components, `lib/supabase/server.ts` in Server Components, Server Actions and Route Handlers, `lib/supabase/public.ts` for public reads without cookies. Create a client per request; never keep one in a module variable. Check auth with `getClaims()` (or `getViewer()` from `lib/auth.ts`), not `getUser()`.
- **Suspense around cookie reads**: with `cacheComponents`, every component that reads cookies (anything using `lib/supabase/server.ts` or `lib/auth.ts`) needs a `<Suspense>` boundary above it. `params` and `searchParams` are promises.
- **`io()` before clock reads**: both Supabase clients await `io()` from `next/cache`, because Supabase reads the clock. Add `await io()` before any other `Date.now()`, `new Date()` or `Math.random()` in server components that run after `cookies()`.
- **Server-side validation**: every Server Action and Route Handler checks the session and ownership on the server, and validates its input (types, lengths, allowed values, UUIDs). RLS is the final guard. User content renders as text only; links from user data must be http or https.
- **Secrets** never go in `NEXT_PUBLIC_` variables or in git.

## Deployment

Pushes to `main` deploy to production on Vercel. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the Vercel project (and `NEXT_PUBLIC_SITE_URL` if the production domain differs from Vercel's production URL).

### Supabase Auth settings for the owner

Set these in the Supabase dashboard under Authentication:

- **Site URL**: the production URL, for example `https://<your-domain>`.
- **Redirect URLs**: every email link goes to `/auth/confirm` with a `next` parameter, so allow that route on each origin, for example `https://<your-domain>/**`, `http://localhost:3000/**`, and your Vercel preview pattern if you test sign-up on previews.
- **Custom SMTP**: Supabase's built-in email service is meant for testing: it sends only a few emails an hour, and only to your Supabase team's addresses. Set up a custom SMTP provider before real people sign up; confirmation and password reset emails depend on it.
- **Leaked password protection**: turn it on so sign-up and password changes reject passwords found in known breaches (a Supabase Pro plan feature).
- **Email templates** (optional): the default templates work. They only confirm in the browser that asked for the email; to make links work in any browser, point the templates at `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next={{ .RedirectTo }}` (`type=recovery` for password reset). `app/auth/confirm/route.ts` accepts both.
