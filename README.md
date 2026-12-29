# Stanford Startup Central

A year-round home for startups from the Stanford Founders Club community. Founders list their startup, run it with their team, post progress updates and hire; students and investors follow startups, reach out, apply to roles and find cofounders; the club runs its events and keeps the site safe from one admin area.

A student-led project of Stanford Founders Club. Not an official Stanford University website.

## What it does

- **Catalogue and dossiers.** Anyone can browse listed startups (`/startups`) and open each one's dossier: pitch, details, founders, team, open roles and updates. Search engines can index listed startups.
- **Members, and three roles.** Every account can follow startups and read the feed. Students and founders verify a Stanford email; investors apply and an admin approves them. An account can hold several roles, each with its own private profile; the active one only picks the dashboard. The full model is in [`docs/permissions.md`](docs/permissions.md).
- **Stanford verification.** Earned by a confirmed stanford.edu or alumni.stanford.edu sign-in email, a connected Google account on one of those domains, or a second address verified by a one-time link (needs email switched on). One mailbox verifies one account.
- **Two-factor.** Startup teams and admins enter a code from an authenticator app at each sign-in before they can change anything.
- **Google sign-in.** Shown once the Google provider is configured (see [Google sign-in](#google-sign-in)).
- **Teams.** A startup has one owner and any number of editors, who join through one-time invite links. Every member edits the dossier, posts updates and manages roles; only the owner deletes the startup or manages the team, and the owner can hand the startup to an editor.
- **Follows, feed and investor notes.** Anyone with an account follows startups and reads their updates in a feed. Investors keep a private note and pipeline stage per startup. Founders never see who follows them, only how many.
- **Intros and interest.** Investors request an intro and students say they're interested. The startup sees a profile card built by the database; emails are shared only after the team accepts, and a student's resume and LinkedIn only with consent.
- **Open roles board.** Teams post roles (`/roles` and on dossiers); students apply with consented fields, and contact emails are shared once the team marks them contacted.
- **Cofounder matching.** Stanford-verified students open to cofounding and verified founders looking for a cofounder get ranked suggestions; emails are shared only on a mutual yes.
- **Recommendations.** Roles and startups for students, startups matching an investor's focus, computed in the viewer's own session.
- **Events.** The club publishes events (`/events`) with custom questions; people apply as founders (with their dossier), students or investors. Admins review with scores and notes, set statuses and export a CSV.
- **Notifications.** In-app notifications for intros, applications, matches, event decisions, team joins and new updates, with per-kind preferences.
- **Email (off by default).** Email notifications, a weekly digest and secondary Stanford email verification, sent through Resend from a cron worker once switched on (see [Email](#email)).
- **Reports and moderation.** Anyone signed in reports a startup, an update or an intro request; admins dismiss reports or hide content. Every admin action goes to an audit log.
- **Account deletion.** Self-serve in Settings, with ownership transfer for teams (see [Account deletion](#account-deletion)).

## Stack

- **Next.js 16** (App Router) with `cacheComponents` and `partialPrefetching` on (`next.config.ts`). React 19, TypeScript.
- **Supabase**: Postgres with row level security, Auth (email and password, Google, authenticator apps) and Storage (startup logos, private student resumes), through `@supabase/ssr` and `@supabase/supabase-js`.
- **Tailwind CSS v3** with `tailwindcss-animate`, and the site's own primitives in `components/paper/` (no shadcn/ui). Icons from `lucide-react` at stroke 1.5; fonts are Schibsted Grotesk, IBM Plex Mono and Doto through `next/font`.
- **Resend** for email (only when switched on), called with `fetch` (no SDK).
- Hosted on **Vercel**, with Vercel Cron for the email worker.

`next`, `@supabase/ssr` and `@supabase/supabase-js` are pinned to exact versions in `package.json`. Next.js 16 differs from older versions in places (for example `proxy.ts` replaces `middleware.ts`); its docs ship in `node_modules/next/dist/docs/`.

## Working on this project

Several people build this site together, most of them with an AI coding agent (every agent reads [`AGENTS.md`](AGENTS.md), which holds the same rules in more detail; Claude Code reaches it through `CLAUDE.md`). This section is everything a teammate needs to get set up and to ship a change safely. The project owner's one-time setup of the shared services is in [`docs/team-setup.md`](docs/team-setup.md).

### How the pieces fit

| | Production | Development |
| --- | --- | --- |
| **Code** | the `main` branch | your feature branch |
| **Site** | Vercel production deployment (every merge to `main`) | `npm run dev` on your machine, and a Vercel **preview** for every pull request |
| **Database** | the **live** Supabase project (`mwwtxtutudpqququrbkd`): real people's accounts and data | the shared **dev** Supabase project (`yqbvnhpttrmfxikvqxpl`): test data only |
| **Who changes it** | the project owner, after review | you |

Three rules follow from this:

1. **`main` is production.** A merge to `main` deploys to the live site within a couple of minutes. Nobody pushes to `main` directly; everything arrives through a reviewed pull request.
2. **You never touch the live database.** You don't have access to it, and you don't need it. You build and test against the dev project. The owner applies your database changes to the live project when your pull request is ready to merge.
3. **Previews use dev data.** A preview deployment talks to the dev project, so anything you do on a preview link is safe. Preview links are public, so don't put anything private in a pull request's test data.

### What you need

- A **GitHub** account with write access to this repository (the owner invites you as a collaborator). Set your local `git config user.email` to an email that's verified on that GitHub account: Vercel links each commit to its author by that email.
- A **Supabase** account, invited to the **dev** organization (not the live one; you'll never be asked to join that).
- **Node.js 20.9 or newer** (an LTS release) and npm.
- **Claude Code** if you work with it (recommended).
- Nothing on **Vercel**: you don't need an account. Previews build automatically from your pull requests.
- No secret keys. The app runs on the dev project's URL and its publishable key, which are safe to have on your machine. Never ask for, copy or use the live project's keys or database password.

### First-time setup

1. **Clone and install.**

   ```bash
   git clone https://github.com/Stivi-Canka/stanford-startup-central.git
   cd stanford-startup-central
   npm install
   ```

2. **Point the app at the dev database.**

   ```bash
   cp .env.example .env.local
   ```

   That's all: `.env.example` already holds the dev project's URL (`https://yqbvnhpttrmfxikvqxpl.supabase.co`) and its publishable key, which are public by design. Leave everything else unset: `NEXT_PUBLIC_SITE_URL` defaults to `http://localhost:3000`, and email stays off. `.env.local` is git-ignored; never commit it, never put the live project's values in it, and never put a secret or service-role key in a `NEXT_PUBLIC_` variable (Next.js sends those to the browser).

3. **Connect Claude Code's Supabase tools.** The Supabase MCP server lets your agent inspect the schema, apply migrations, generate types and run the security advisor. The checked-in `.mcp.json` already points it at the dev project. Start `claude` in the repository, approve the `supabase` server when asked, then run `/mcp` and sign in to Supabase with the account invited to the dev organization. Check with `claude mcp list` that `supabase` shows `yqbvnhpttrmfxikvqxpl`. If it ever shows `mwwtxtutudpqququrbkd`, that's the live project: stop and fix the configuration before doing anything else.

4. **Run the site.**

   ```bash
   npm run dev
   ```

   Open http://localhost:3000 and sign up. The dev project doesn't send confirmation emails, so you're signed in straight away. Create as many test accounts as you like (for example one per role); this is test data. To try the admin pages, ask the owner to add your dev account to `public.admins` on the dev project.

### Day-to-day workflow

1. **Pick something to build.** Take an item from [`docs/roadmap.md`](docs/roadmap.md) or from what the team agreed, and say in the team chat that you're on it, so two people don't build the same thing. Big features are worth a short written plan the owner looks at first.
2. **Branch from an up-to-date `main`.**

   ```bash
   git switch main && git pull
   git switch -c <your-name>/<short-feature-name>     # e.g. alex/full-text-search
   ```

3. **Keep the pull request to one thing.** Small, focused pull requests get reviewed and merged faster and conflict less. Rebase on `main` at least daily: `git fetch origin && git rebase origin/main`.
4. **Check your work before you push.** CI runs the same three commands, and a pull request can't merge while any of them fails:

   ```bash
   npm run lint && npx tsc --noEmit && npm run build
   ```

   Then open every page you changed in `npm run dev`, **signed in**, at desktop and phone widths, by day and at night (`?time=day`, `?time=night`). Some errors only show up there (see [Conventions](#conventions)).
5. **Open a pull request** against `main` from a branch in this repository (not a fork, which needs the owner's approval before a preview builds). Fill in the template, add screenshots for anything visible, and say what you tested. Vercel builds a preview and its bot comments on the pull request with the link; check your change there too.
6. **Review.** Any teammate can approve most changes. Changes to the design system, the database, authentication, the proxy, dependencies, CI or project rules also need the owner's review: [`.github/CODEOWNERS`](.github/CODEOWNERS) requests it automatically.
7. **Merge** with **Squash and merge** once it's approved and CI is green. A pull request with a database change is merged by the owner, right after they apply the migration to the live project. The branch is deleted after merging.

### Database changes

The schema lives only in `supabase/migrations/`, one SQL file per change, applied in order. Each file name starts with the version the database recorded when it was applied (`<14-digit version>_<name>.sql`).

1. **Write the migration for the dev project.** Your agent applies it with the Supabase MCP's `apply_migration` on **dev**, then saves the exact SQL as `supabase/migrations/<version>_<name>.sql`, using the version `list_migrations` reports on dev. Never change the schema in the dashboard or with ad-hoc SQL.
2. **Follow the rules for every migration:** additive and backward compatible (the live site keeps running the old code until your pull request merges); a new table enables RLS, adds its policies and grants explicit access to `anon` and/or `authenticated` in the same migration; nothing destructive (dropping or renaming a column or table, deleting rows) without the owner's agreement first.
3. **Regenerate the types** (`lib/supabase/database.types.ts`) with the MCP's `generate_typescript_types` against dev, and check the diff shows only your change. If it also shows a teammate's unmerged change (dev is shared), leave those lines out and mention it in the pull request.
4. **Run the security and performance advisors** (`get_advisors`) on dev and fix anything new your migration caused.
5. **Update the docs**: the schema section of `AGENTS.md`, and the data model table here if you added a table.
6. **Don't edit a migration after it ran on dev.** If it needs a change, add a follow-up migration in the same pull request. If you abandon the work, undo it on dev (a migration named `dev_revert_<name>` applied on dev only, never committed) so dev doesn't keep stray tables.
7. **The owner ships it.** When your pull request is approved, the owner applies your migration files to the live project with the Supabase CLI (so the live database records the same versions as the files), checks the advisors there, and then merges. You never apply anything to the live project.

The dev project is shared, so announce schema changes in the team chat, and never drop, rename or rewrite objects another open pull request depends on.

### Testing

There's no automated test framework. Every change is checked with lint, the type-check and a production build (CI enforces all three), then by hand in the browser. For flows that need several accounts (a founder and a student, an admin), create test accounts on dev. Never create test accounts, startups or any other test data on the live site, and never use real people's data on dev.

### Files that conflict often

| File | How to handle it |
| --- | --- |
| `lib/supabase/database.types.ts` | Never resolve conflicts by hand: take `main`'s version, then regenerate from dev. |
| `lib/supabase/proxy.ts` (`isPublic()`) | Every route needs sign-in unless it's listed here. Add a route only if it must be public. |
| `AGENTS.md` (schema and routes) | Add your own bullet; don't reformat other people's. |
| `components/site-nav.tsx`, `components/nav/*` | Ask the owner before adding anything to the header. |
| `app/globals.css`, `components/paper/*`, `DESIGN.md` | The design system: owner review. Prefer composing existing primitives over adding new ones. |
| `package.json`, `package-lock.json` | Ask the owner before adding a dependency. |

### Using a personal database instead (optional)

For heavy schema work you can use your own free Supabase project so your experiments don't touch the shared dev project. Create the project (with **automatic RLS for new tables** turned on if offered), run `supabase/dev/bootstrap.sql` in its SQL editor, then replay the migrations with their original versions:

```bash
npx supabase@latest login
npx supabase@latest init      # once, if `link` asks for a config; don't commit the files it creates
npx supabase@latest link --project-ref <your-project-ref>
npx supabase@latest db push --remote      # CLI v2: --linked
```

Point `.env.local` at that project, override the MCP server for your machine only (`claude mcp add --transport http --scope local supabase "https://mcp.supabase.com/mcp?project_ref=<your-project-ref>"`), and turn off **Confirm email** in its Authentication settings. Previews still use the shared dev project, so apply your final migration there before opening the pull request.

## Scripts

```bash
npm run dev       # dev server on http://localhost:3000
npm run build     # production build (also catches cacheComponents and prerender errors)
npm run start     # serve the production build
npm run lint      # eslint . (next/core-web-vitals + next/typescript)
npx tsc --noEmit  # type-check
```

The app has no test framework. Check changes with the type-check, lint and a build. If a `cacheComponents` error appears only during `next build`, `next build --debug-prerender` names the failing component. Clock-read errors after `cookies()` show up only in `next dev` while signed in (see Conventions).

## Project structure

```
app/
  page.tsx               landing page: the full-screen halftone hero
  startups/              the catalogue (/startups) and each startup's dossier (/startups/<slug>)
  roles/                 the public Open roles board
  events/                public events and applying (/events, /events/<id>)
  auth/                  sign in, sign up, password reset, and confirm/ (the route every auth email link opens)
  onboarding/            the 2-3 step setup after sign-up, per role
  dashboard/             the signed-in app: home (by active role), profile/, Settings (account/, account/digest/), notifications/,
                         founder tabs (startup/: dossier, updates, team, roles, inbox), student tabs (following/, feed/,
                         opportunities/, matches/), investor tabs (following/, feed/, discover/)
  join/[token]           accept a team invite
  claim/[token]          claim a draft dossier made by an admin
  admin/                 admin-only: overview, investor approvals, events and applications (reviews, CSV export), drafts, moderation, accounts, audit log
  email/                 email links: verify a secondary address, unsubscribe
  api/                   search (command palette), cron/ (email worker), email/unsubscribe (one-click POST)
  actions/               shared Server Actions (account, follows, notes, intros, applications, matching, roles, team,
                         reports, notifications, email settings, admin)
  privacy/               the privacy page (a draft for the site owner to review)
  not-found.tsx          the site's 404
  error.tsx              the error screen for any page; global-error.tsx if the root layout fails
  opengraph-image.tsx    the share image (twitter-image.tsx reuses it), icon.svg, apple-icon.tsx
  sitemap.ts, robots.ts
components/
  paper/                 the one component set: buttons, fields, selects, chips, file upload, tabs, folder, dossier, marks, toasts, dialogs, empty states, skeletons
  masthead-page.tsx      server header and shared masthead-frame.tsx for pages and error boundaries
  card-page.tsx          compact single-task shell for authentication, onboarding, invites and claims
  backdrop/              the single fixed sky canvas behind every page (home, masthead and card forms)
  dashboard/             student, founder and investor dashboard screens, profile forms
  intro/, roles/, opportunities/, matching/, recommendations/, team/, events/, admin/, claim/, email/
                         the screens for each feature
  onboarding/            the student and founder wizards, the investor application, the verify step
  catalogue/             filters, search, folder grid, dossier overlay and loading states
  auth/                  shared role selector, password field, Google button, two-factor forms, authentication cards
  access/                what a role is waiting on: verify options, banners, locked tabs
  skyline/               the landing hero's WebGL halftone scene, with a 2D and CSS fallback
  home/, nav/, about/    the landing page, the header and mobile menu, the About panel
lib/
  supabase/              clients (browser, server, proxy, public) and generated database types
  auth.ts, admin.ts      getViewer(), requireViewer(), team membership checks; requireAdmin() (server only)
  email/                 config (on/off), send (Resend), templates, worker (drain the outbox)
  startups.ts, updates.ts, logos.ts, profiles.ts, resumes.ts, intros.ts, roles.ts, events.ts, matching.ts
                         rules and labels mirrored from the database's check constraints
  recommendations.ts     suggestions computed in the viewer's own session
  site.ts, seo.ts        site name and copy, absolute URLs, the share image's metadata
  sky-time.ts            day or night, by the time at Stanford
  layout.ts, page-form.ts  the grid and masthead heights; which scene form the current page uses
supabase/migrations/     every schema change, as applied, named by the version the database recorded
supabase/tests/          permission tests and feature suites, run against dev and rolled back (run.sh)
supabase/dev/            bootstrap.sql: one-time setup for a new dev or personal Supabase project
.github/                 CI (lint, type-check, build), CODEOWNERS, the pull request template
vercel.json              the cron schedule for the email worker
proxy.ts                 session refresh and route protection (Next 16's middleware)
AGENTS.md                project rules and architecture for AI agents (and a good reference for people)
CLAUDE.md                imports AGENTS.md for Claude Code
DESIGN.md                the design rules
docs/permissions.md      who can do what, and where it's enforced
docs/roadmap.md          what's built, and ideas for later
docs/team-setup.md       the owner's setup of GitHub, Supabase and Vercel for the team; shipping a migration live
```

### Routes and access

`proxy.ts` (through `lib/supabase/proxy.ts`) refreshes the session on every request and sends signed-out visitors to `/auth/login?next=<path>` unless the path is public: `/`, `/privacy`, `/auth/*`, `/startups`, `/startups/<slug>`, `/roles`, `/events`, `/events/<id>`, `/email/*` (verification and unsubscribe links work signed out), `/api/search`, `/api/email/unsubscribe`, `/api/cron/*` (which check `CRON_SECRET` themselves), and the metadata routes (sitemap, robots, icons, share images). Everything else, including all of `/dashboard`, needs an account, and each dashboard page checks the session again with `requireViewer()`. To make a new route public, add it to `isPublic()` in `lib/supabase/proxy.ts`.

`/admin` and everything under it is hidden: the proxy rewrites anyone who isn't an admin (signed out included) to the 404 page, every admin page and action calls `requireAdmin()` (`lib/admin.ts`), and RLS checks again.

Redirects for retired pages are in `next.config.ts`: `/founders` to `/`, `/protected` to `/dashboard`, `/startups/new` to `/dashboard`, `/startups/<id>/edit` to `/dashboard/startup/edit`. `/dashboard/intros` redirects to Opportunities or Discover.

## Data model

All app tables are in `public`, with row level security on and explicit column grants. Generated types are in `lib/supabase/database.types.ts`. `AGENTS.md` has the detailed rules for each table.

| Table | What it holds | Who can do what |
| --- | --- | --- |
| `profiles` | One row per account: `roles` (every role chosen), `role` (the active dashboard, or null until chosen) and an optional `display_name`. Created by a trigger from the sign-up metadata. | Each account reads and changes only its own row. Roles pick the dashboard; they're never used for authorization ([`docs/permissions.md`](docs/permissions.md)). |
| `investor_applications` | Applications to be an investor: firm, title, type, links, `status` (pending, approved, declined), the admin's reason and the attempt (at most two). | People send and read their own; admins read all and decide through `admin_decide_investor()`. |
| `student_profiles`, `founder_profiles`, `investor_profiles` | One table per role, keyed by `user_id`. Required onboarding answers are `NOT NULL`, so a row means that role's onboarding is done. Matching fields: students' headline, skills, availability, work authorization, cofounding preferences and `visibility`; founders' `looking_for_cofounder`; investors' stage focus, check size and geography. | Private: each account reads and writes only its own rows. |
| `discoverable_student_profiles` | A trigger-synced copy of students who chose to be visible to verified founders, without resume, work authorization or email. | The student and Stanford-verified founders read it. |
| `user_verifications`, `startup_verifications` | Stanford verification per account (`stanford_email`, `stanford_google` or `secondary_stanford_email`) with the mailbox behind it (unique), and a public `owner_verified` per startup. | Own row only; the per-startup flag follows the startup's visibility. |
| `secondary_emails` | One secondary Stanford address per account and when it was verified. Tokens live in `private`. | Own row, read only; writes go through `request_secondary_email`, `verify_secondary_email` and `remove_secondary_email`. |
| `startups` | The dossier (name, one-liner, description, links, stage, sectors, founders JSON, raising, logo, `listed`), `hiring` (kept by a trigger) and `moderation_hidden`. The `slug` is set by a trigger and never changes. | Anyone reads listed startups; team members also read their unlisted one and edit it. One startup per account; only the owner deletes it. |
| `startup_members`, `startup_invites` | The team (one owner, editors; one team per account) and one-time invite links (hashed, 7 days, at most 10 open). | Members see their team; the owner removes editors and manages invites; editors can leave. |
| `startup_updates` | Progress updates (title up to 120 characters, body up to 2,000). `author_id` is never readable and is set null when the author leaves. | Readable when the startup is visible (hidden updates only to the team); any team member writes. |
| `startup_roles` | A team's roles: title, type, area, location, commitment, pay and equity ranges, description, `is_open`. | Anyone reads open roles of listed startups; the team manages its own. |
| `follows` | Which account follows which startup, plus an investor's private `note` and `pipeline_stage`. | Only the follower. The team gets a count from `startup_follower_count()`, never who. |
| `intro_requests`, `startup_blocks` | Intro requests and interest, with a server-built requester snapshot and consent flags; a team's blocks. | Requester and the startup's team read; only the team answers. Emails come from `intro_contacts()` after acceptance. |
| `role_applications` | Applications to roles, with consent flags, a server-built snapshot and a status. | Applicant and the startup's team read; only the team changes status. Emails come from `application_contacts()` once contacted. |
| `cofounder_decisions` | Yes or no answers in cofounder matching. | Own rows, read only; writes through `cofounder_decide()`. Suggestions and matches come from `cofounder_suggestions()` and `cofounder_matches()`. |
| `notifications`, `notification_preferences` | Notifications written by triggers (`in_app` says whether the bell shows them), and per-kind in-app and email choices (email off by default). | Own rows only; only `in_app` notifications are readable. |
| `reports` | Reports on startups, updates and intro requests, with reason, note and status. | Reporters insert and read their own; admins work them through `admin_report_queue()` and `admin_moderate()`. |
| `admins` | The admin allowlist. | Managed only in the SQL editor or migrations; an account can read only its own row. |
| `admin_audit_logs` | Every admin write (by trigger) and recorded reads and exports, with `actor_id` (no foreign key, so it outlives the account). | Admins read; no client writes. |
| `events`, `event_applications`, `event_application_reviews` | Events with custom questions; applications with answers and a snapshot; per-admin scores and notes. | Published events are public. Applicants read their own applications (teammates see their startup's statuses through `startup_event_applications()`); admins read and review all. |
| `startup_drafts` | Draft dossiers made by admins, with a hashed one-time claim link. | Admins only; `claim_startup_draft()` turns one into a real, unlisted startup. |
| `milestones` | Dated milestones from the earlier journey timeline, no longer used. | Same visibility as the startup. |

- **View** `startup_latest_updates`: each visible startup's newest update, with `security_invoker` so the reader's RLS applies.
- **Storage**: the public `startup-logos` bucket (PNG, JPEG or WebP, up to 1 MB). Files live at `<startup id>/logo-<16 hex>.(png|jpg|webp)`; team members can upload, list or delete in their startup's folder, each account can hold at most 5 files at once, and nothing is overwritten (a new logo is a new file, then the old one is removed). The Server Action checks each file's real type from its bytes; the site shows logos only through `next/image`.
- **Storage**: the private `resumes` bucket (PDF, up to 5 MB). Files live at `<user id>/resume-<16 hex>.pdf`; only the owner can upload, read or delete, at most 5 files per account, never overwritten. The browser uploads straight to the bucket (Vercel caps Function request bodies at 4.5 MB), then a Server Action reads the file back, checks its size and `%PDF-` header, saves it on `student_profiles` and deletes the account's other resume files. A startup's team can read a resume only when the student shared it with an intro or an application (`private.can_read_shared_resume`). Downloads use 60-second signed URLs.
- **`private` schema**: trigger helpers and tables the Data API must not reach: the email outbox, the worker secret's hash, unsubscribe tokens and secondary-email tokens (all hashed where they're secrets), with execute revoked from `anon` and `authenticated` except the few helpers policies and check constraints need (listed in `AGENTS.md`).
- An event trigger (`public.rls_auto_enable()`) turns RLS on for every new table in `public`.

The rules in `lib/startups.ts`, `lib/updates.ts`, `lib/logos.ts`, `lib/profiles.ts`, `lib/intros.ts`, `lib/roles.ts`, `lib/events.ts` and `lib/matching.ts` mirror the check constraints. Keep them in step with the migrations.

### Security advisor notes

`get_advisors` (security) reports some findings on purpose. They're expected, and each one is guarded:

- **`SECURITY DEFINER` functions callable by `authenticated`**: `accept_startup_invite`, `account_deletion_blocker`, `application_contacts`, `application_shared_resume`, `claim_startup_draft`, `cofounder_decide`, `cofounder_matches`, `cofounder_suggestions`, `delete_own_account`, `email_sending_ready`, `intro_contacts`, `intro_shared_resume`, `my_access` (what the caller holds), `my_digest_preview`, `remove_secondary_email`, `request_secondary_email`, `startup_event_applications`, `startup_follower_count`, `startup_team`, `transfer_startup_ownership`. Each checks the caller itself (`auth.uid()`, team membership, request ownership or the mutual yes) and returns or changes only what that caller may see.
- **Admin-only functions**: `admin_record`, `admin_event_applications`, `admin_report_queue`, `admin_moderate`, `admin_investor_queue`, `admin_decide_investor`, `admin_find_account`, `admin_reset_two_factor`. Each refuses anyone who isn't an admin with a two-factor session (`private.is_admin_aal2()`), and records itself in the audit log.
- **Also callable by `anon`**: `startup_team` (names, roles and verification for listed startups only; account ids only to the team); the email worker's `email_outbox_take`, `email_outbox_done`, `email_outbox_release`, `email_enqueue_digests` and `email_outbox_purge`, which refuse any call without the worker secret (compared by SHA-256 against `private.email_worker`); and `email_unsubscribe` and `verify_secondary_email`, which act only on a valid single-use token (stored hashed; verification links expire after 24 hours).
- **INFO "RLS enabled, no policy"** on `private.email_outbox`, `private.email_unsubscribe_tokens`, `private.email_worker`, `private.secondary_email_tokens` and `private.secondary_email_attempts`: no client access by design. The `private` schema isn't exposed, all grants are revoked, and only the `SECURITY DEFINER` functions above touch these tables.
- **Leaked password protection**: a dashboard setting (see [Supabase Auth settings for the owner](#supabase-auth-settings-for-the-owner)).

## Admins

Admins approve investors, run events, draft dossiers and moderation, and reset lost authenticators from `/admin`, and can read the audit log. They set up two-factor the first time they open it. Admin rights are never granted through the app: add an admin in the Supabase SQL editor, with the account's user id from `auth.users`:

```sql
-- Find the account.
select id, email from auth.users where email = 'person@example.com';

-- Make it an admin (the note is optional, up to 200 characters).
insert into public.admins (user_id, note) values ('<user id>', 'Events lead, 2026-27');

-- Remove an admin.
delete from public.admins where user_id = '<user id>';
```

The person sees the Admin link the next time a page loads. Everything an admin changes, exports or opens in the report queue is recorded in `admin_audit_logs` with their account id, which stays after their account is deleted.

## Email

Email is **off by default**, and nothing looks broken while it is: Settings explains that email isn't switched on for this site yet, the email toggles are kept for later, and secondary Stanford email verification says it needs email. Settings offers email only once the flag is on **and** the worker secret is registered in the database (`email_sending_ready()`), so nobody is offered email that can't be sent. Team news ("Your team") is in-app only. Supabase Auth's own emails (confirmation, password reset) are separate and go through the SMTP settings below.

When it's on, three kinds of email go out through Resend, each with a plain-text version, links only to this site, no tracking pixels and (except verification) a one-click unsubscribe link with `List-Unsubscribe` headers:

- **Notifications** for people who turn them on in Settings: intros, applications, matches and event decisions (`intros_email`), and the first update of the day from a followed startup (`updates_email`).
- **A weekly digest** (`digest_email`): the week's updates from followed startups, and for investors, newly listed startups matching their focus. `/dashboard/account/digest` previews it.
- **Secondary Stanford email verification** links (24 hours, three requests a day).

How it works: database triggers queue emails in `private.email_outbox`, only for people who opted in and have a confirmed address, and only once the worker secret is registered. The cron routes drain the queue with the publishable key and the worker secret: `/api/cron/email` sends what's queued, and `/api/cron/digest` queues the weekly digests. Server Actions that create notifications also start a drain right after responding (`after()`), so the cron is a backstop. Each run sends verification links first, then notifications, then digests, and hands back rows it claimed but didn't get to (`email_outbox_release`). Sent rows lose their content at once and are deleted after 30 days; unsent rows expire after 7 days (verification emails after 24 hours).

### Turning email on

1. In Resend, verify the domain you'll send from and create an API key.
2. In the Vercel project (Production), set these server-only variables (never with a `NEXT_PUBLIC_` prefix), then redeploy:

   | Variable | Value |
   | --- | --- |
   | `EMAIL_FEATURES_ENABLED` | `true` |
   | `RESEND_API_KEY` | The Resend API key. |
   | `EMAIL_FROM` | A sender on the verified domain, for example `Stanford Startup Central <updates@your-domain>`. |
   | `CRON_SECRET` | A random string of at least 32 characters, for example from `openssl rand -base64 32`. Vercel Cron sends it as a bearer token, and the database checks it. |

   Set `NEXT_PUBLIC_SITE_URL` too if the production domain isn't Vercel's production URL, since email links use it.

3. Register the worker secret once, in the Supabase SQL editor (only its SHA-256 is stored; run it again whenever you rotate `CRON_SECRET`):

   ```sql
   select private.set_email_worker_secret('<CRON_SECRET>');
   ```

   Nothing is queued until this is done.

4. The crons are in `vercel.json`: `/api/cron/email` once a day at 15:30 UTC (`30 15 * * *`) and `/api/cron/digest` on Mondays at 16:00 UTC (`0 16 * * 1`, morning in California). The email drain runs daily by default because Vercel's Hobby plan allows only daily crons; the drain after each action still sends most emails right away. On a Pro plan you can make it hourly (`30 * * * *`).

### Turning email off

1. Unset `EMAIL_FEATURES_ENABLED` (or set it to anything but `true`) in Vercel and redeploy. Nothing is sent from then on.
2. In the SQL editor, clear the queued data together with the worker secret, in one step:

   ```sql
   delete from private.email_outbox;
   delete from private.email_unsubscribe_tokens;
   delete from private.secondary_email_tokens;
   delete from private.secondary_email_attempts;
   delete from private.email_worker;
   ```

   This stops queuing too. Clear the tables along with the secret rather than deleting only the secret: old rows are purged only inside the worker's calls, which need the secret, so without it nothing purges, and queued emails and tokens would stay past the retention periods above.

## Account deletion

People delete their own account at the end of Settings (`/dashboard/account`), confirming in a dialog by typing their account email. The Server Action `deleteAccount` (`app/actions/account.ts`):

1. Checks the session and the typed email (case-insensitive).
2. Calls `account_deletion_blocker()`. An owner whose startup has other members gets `transfer_required` and must first hand the startup to an editor on the Team tab (`transfer_startup_ownership`, after which they're an editor) or delete the startup. This runs before any file is touched.
3. Revokes the open invite links of a startup they own (so nobody can join between the check and the deletion), then, with the person's own session (the owner-only storage policies allow it), clears the database references and removes their files in `resumes/<user id>/` and, for a startup they own alone, `startup-logos/<startup id>/`.
4. Calls `public.delete_own_account()`, a `SECURITY DEFINER` function that takes no arguments, refuses with hint `transfer_required` in the same case (holding a lock so nobody joins in between), and deletes only `auth.uid()` from `auth.users`.
5. Signs out and redirects home.

What's removed: the account, its profiles and verification, secondary email, follows and notes, intro requests, role and event applications sent as themselves, cofounder decisions, notifications and preferences, reports they filed, queued emails and tokens, their team membership, and a startup they were the only member of (with its updates, roles and the requests and applications sent to it). Admin reviews they wrote go too.

What stays with a team's startup: updates they posted (`author_id` becomes null; no author is ever shown), the startup's founder event applications (handed to a teammate, the owner first, without the leaver's name), and contact emails for accepted intros and contacted applicants, which fall back to the startup's owner. Their `admin_audit_logs` entries stay, with the actor id.

Storage objects aren't covered by the database cascade, which is why the files go first. To delete an account by hand (for example someone who can't sign in), do the same in that order: if they own a startup with teammates, move ownership first (the same three updates `transfer_startup_ownership` makes, on `startup_members` and `startups.created_by`), because deleting the owner deletes the startup; then remove their files in both folders; then delete the user in Authentication.

## Design

[DESIGN.md](DESIGN.md) defines the layout, typography, colours, controls and transitions. The homepage shows the full Stanford halftone scene. Browse and work pages use a sky masthead over full-width paper. Authentication, onboarding, invites and claims use a compact paper card. Day and night follow Stanford time.

Use `components/paper/tokens.ts` for shared styles and `lib/layout.ts` for the grid. Reuse `RoleChoice`, `PasswordInput`, the form helpers in `components/paper/form.ts` and `SaveRow` across account screens. Show results inline while the form stays visible. Use a toast when the action closes the form or navigates away.

## Conventions

- **Schema changes** are migrations: applied to the **dev** project through the Supabase MCP server (`apply_migration`), saved to `supabase/migrations/<version>_<name>.sql` with the version `list_migrations` reports, followed by `generate_typescript_types` and `get_advisors`. The owner applies them to the live project with the Supabase CLI (`db push`), never through the MCP, so the live history keeps the files' versions. Don't run DDL through `execute_sql` or change the schema in the dashboard. See [Database changes](#database-changes).
- **New tables**: the migration that creates a table also enables RLS, adds its policies and grants explicit access to `anon` and/or `authenticated`.
- **Supabase clients**: `lib/supabase/client.ts` in client components, `lib/supabase/server.ts` in Server Components, Server Actions and Route Handlers, `lib/supabase/public.ts` for public reads and the email worker (no cookies). Create a client per request; never keep one in a module variable. Check auth with `getClaims()` (or `getViewer()` from `lib/auth.ts`), not `getUser()`.
- **Suspense around cookie reads**: with `cacheComponents`, every component that reads cookies (anything using `lib/supabase/server.ts` or `lib/auth.ts`) needs a `<Suspense>` boundary above it. `params` and `searchParams` are promises.
- **`io()` before clock reads**: both Supabase clients await `io()` from `next/cache`, because Supabase reads the clock. Add `await io()` before any other `Date.now()`, `new Date()` or `Math.random()` in server components that run after `cookies()`.
- **Server-side validation**: every Server Action and Route Handler checks the session and team membership or admin rights on the server, validates its input (types, lengths, allowed values, UUIDs) and checks that a write touched a row. RLS is the final guard. User content renders as text only; links from user data must be http or https.
- **Secrets** never go in `NEXT_PUBLIC_` variables, logs or git, and are compared in constant time.

## Deployment

Vercel builds every push. A push to any branch other than `main` (in practice, every pull request) gets a **preview** deployment that uses the **dev** Supabase project; a merge to `main` deploys **production**, which uses the live project. Vercel's environment variables are set per environment:

| Variable | Production | Preview |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the live project | the dev project |
| `NEXT_PUBLIC_SITE_URL` | the production domain, if it isn't Vercel's production URL | unset (previews use their own URL) |
| `EMAIL_FEATURES_ENABLED`, `RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET` | only when email is on (see [Email](#email)) | unset |

`NEXT_PUBLIC_` values are built into the JavaScript, so a change takes effect only after a redeploy. Vercel Cron runs against production only. The owner's setup of Vercel, Supabase and GitHub for the team, and the runbook for shipping a migration to the live project, are in [`docs/team-setup.md`](docs/team-setup.md).

### Supabase Auth settings for the owner

Set these in the **live** project's Supabase dashboard under Authentication (the dev project's settings are in [`docs/team-setup.md`](docs/team-setup.md)):

- **Site URL**: the production URL, for example `https://<your-domain>`.
- **Redirect URLs**: every auth email link goes to `/auth/confirm` with a `next` parameter, so allow that route on each origin, for example `https://<your-domain>/**`, `http://localhost:3000/**`, and your Vercel preview pattern if you test sign-up on previews.
- **Two-factor**: under Multi-Factor, keep TOTP (app authenticator) enrolment and verification on. Teams and admins can't work without it.
- **Custom SMTP**: Supabase's built-in email service is meant for testing: it sends only a few emails an hour, and only to your Supabase team's addresses. Set up a custom SMTP provider before real people sign up; confirmation and password reset emails depend on it. (Resend offers SMTP too, so the same verified domain can serve both.)
- **Minimum password length**: 8 characters, matching the sign-up and password forms.
- **Leaked password protection**: turn it on so sign-up and password changes reject passwords found in known breaches (a Supabase Pro plan feature). The security advisor warns until it's on.
- **Email templates** (optional): the default templates work. They only confirm in the browser that asked for the email; to make links work in any browser, point the templates at `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next={{ .RedirectTo }}` (`type=recovery` for password reset). `app/auth/confirm/route.ts` accepts both.

### Google sign-in

The "Continue with Google" button stays hidden until the provider is configured, then appears within a few minutes. Do this once per Supabase project:

1. In the Google Cloud console, open **Google Auth Platform** and set up the consent screen: audience **External**, and under **Data Access** only the scopes `openid`, `userinfo.email` and `userinfo.profile`.
2. Under **Clients**, create an OAuth client of type **Web application**. Add the site's origin (and `http://localhost:3000` for dev) as an authorized JavaScript origin, and `https://<project ref>.supabase.co/auth/v1/callback` as an authorized redirect URI.
3. In the Supabase dashboard, open **Authentication → Sign In / Providers → Google**, turn it on and paste the client ID and secret.
4. In the same Auth settings, turn on **Allow manual linking**, so Settings → Connected accounts can connect Google to an existing account.
5. In Google Auth Platform, publish the app so people outside the test list can sign in.
