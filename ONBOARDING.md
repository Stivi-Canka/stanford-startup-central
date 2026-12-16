# Working on Stanford Startup Central

Welcome. This is how we work on the site as a team without breaking the live one. Read it once before your first branch.

## The three things to know

1. **`main` is production.** Every merge to `main` deploys to the live site on Vercel. Nobody pushes to `main` directly; everything goes through a pull request.
2. **You develop against the dev database, never the live one.** The live Supabase project holds real users. You get access to a separate dev project with the same schema.
3. **Read before you build.** `CLAUDE.md` (project rules and architecture), `DESIGN.md` (the design source of truth) and `README.md`. If you use Claude Code, it reads `CLAUDE.md` for you, but you should know the rules it's following.

## First-time setup

1. **Clone and install**

   ```bash
   git clone https://github.com/Stivi-Canka/stanford-startup-central.git
   cd stanford-startup-central
   npm install
   cp .env.example .env.local
   ```

2. **Point `.env.local` at the dev project.** Ask the owner for an invite to the dev Supabase project, then copy its Project URL and publishable key (Project Settings > API) into `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Leave the email variables unset.

3. **Point Claude Code's Supabase tools at dev.** The checked-in `.mcp.json` names the live project, which you don't have access to. Override it for your machine only:

   ```bash
   claude mcp add --scope local --transport http supabase "https://mcp.supabase.com/mcp?project_ref=<dev-project-ref>"
   ```

   A local server with the same name takes precedence over the project one. Check with `claude mcp list` that `supabase` shows the dev ref.

4. **Run it**

   ```bash
   npm run dev   # http://localhost:3000
   ```

   Sign up with your own email. The dev project uses Supabase's built-in email, which only delivers to members of the dev project's Supabase team, so use the address you were invited with.

## Day-to-day workflow

1. **Pick a feature.** Take one from "Ideas for later" in `docs/roadmap.md` (or what the team agreed on) and say in the team chat that you're on it, so two people don't build the same thing.
2. **Branch from up-to-date `main`**

   ```bash
   git switch main && git pull
   git switch -c <your-name>/<feature>   # e.g. alex/full-text-search
   ```

3. **Keep PRs small and focused.** One feature per PR. Rebase on `main` often (`git pull --rebase origin main`), at least daily.
4. **Before opening the PR**, run what CI runs:

   ```bash
   npm run lint && npx tsc --noEmit && npm run build
   ```

   Then open the pages you changed in `npm run dev` **while signed in**. Some errors (clock reads after `cookies()`) only show up there, not in the build.
5. **Open a pull request** to `main` and fill in the template. CI checks lint, types and build; Vercel posts a preview link. Check your change on the preview.
6. **Review.** Any teammate can approve most PRs. Changes to the design system, the database, auth, the proxy, dependencies or project rules also need the owner's review (`.github/CODEOWNERS` requests it automatically).
7. **Merge** with "Squash and merge" once approved and green. That deploys.

## Database changes

The schema is defined only by the migrations in `supabase/migrations/`. The rules:

- Make schema changes as migrations through the Supabase MCP (`apply_migration`) **on the dev project**, then save the exact SQL as `supabase/migrations/<version>_<name>.sql` with the version `list_migrations` reports.
- **One migration per PR**, additive where possible. Never drop or rename something another teammate's code uses without talking first.
- A migration that creates a table also enables RLS, adds its policies and grants access to `anon`/`authenticated`.
- After rebasing on `main`, regenerate `lib/supabase/database.types.ts` with `generate_typescript_types`. Don't hand-merge conflicts in that file; regenerate it.
- Run `get_advisors` (security and performance) on dev and fix anything new.
- Update the schema section of `CLAUDE.md` so the next person (and their agent) knows the table exists.
- **The owner applies your migration to the live project** when the PR merges. You never need live-database access.

If someone else's migration landed on `main` after you branched, apply it to dev too (dev should always be `main` plus your one pending migration).

## Files everyone touches

These cause most merge conflicts. Keep edits to them small and rebase before you merge:

| File | Tip |
| --- | --- |
| `lib/supabase/database.types.ts` | Always regenerate, never hand-merge. |
| `lib/supabase/proxy.ts` (`isPublic()`) | New routes are signed-in only by default; add a route here only if it should be public. |
| `CLAUDE.md` schema and routes sections | Add your own bullet; don't reflow other people's. |
| `components/site-nav.tsx`, `components/nav/*` | Talk to the owner before adding header items. |
| `app/globals.css`, `components/paper/*`, `DESIGN.md` | Design system: owner review. Prefer composing existing primitives. |

## Rules that are easy to miss

- Roles are dashboard preferences, never authorization. Every Server Action and Route Handler checks the session (`getViewer`/`requireViewer`) and ownership on the server, validates input, and checks that a write touched a row.
- User content renders as text only. Links from user data are http/https only.
- Public queries never select `created_by`, `author_id` or follower ids.
- Any component that uses `lib/supabase/server.ts` or `lib/auth.ts` needs a `<Suspense>` boundary above it.
- Never put a secret in a `NEXT_PUBLIC_` variable. Never commit `.env.local`.
- Ask the owner before adding an npm package.
- Next.js here is 16.x and differs from what you (or your AI) may remember. Check `node_modules/next/dist/docs/`.

## Setting up the dev project (owner, once)

1. Create a new Supabase project ("startup-central-dev"). If the creation form offers automatic RLS for new tables, turn it on.
2. In its SQL editor, run `supabase/dev/bootstrap.sql` (safe either way; it adds the `ensure_rls` event trigger the migrations expect).
3. Replay the migrations with their original versions:

   ```bash
   npx supabase login
   npx supabase link --project-ref <dev-project-ref>   # run `npx supabase init` first if it asks for a config
   npx supabase db push
   ```

4. Authentication settings on dev: Site URL `http://localhost:3000`, redirect URLs `http://localhost:3000/**` and the Vercel preview pattern, minimum password length 8.
5. To test admin pages, add yourself in the dev SQL editor: `insert into public.admins (user_id) values ('<your auth user id>');`
6. Invite teammates to the dev project's Supabase organization only (not the live one).
7. In GitHub, set repository Actions **variables** `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the dev project's values (CI builds with them). In Vercel, point Preview deployments at the dev project too, so previews never write to live data.
8. Protect `main` in GitHub (Settings > Rules): require a pull request with one approval, require review from Code Owners, require the "Lint, type-check and build" check, block force pushes.
