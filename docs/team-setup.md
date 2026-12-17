# Team setup (for the project owner)

The README's [Working on this project](../README.md#working-on-this-project) section is what teammates follow. This page is the owner's side: setting up GitHub, Supabase and Vercel so several people can build at once without anyone being able to break the live site, and the runbook for shipping a database change to the live project.

## Who has access to what

| | Owner | Teammates |
| --- | --- | --- |
| GitHub repository | admin | write (collaborator) |
| Live Supabase project (`mwwtxtutudpqququrbkd`, in the owner's organization) | owner | **none** |
| Dev Supabase project (in a separate dev organization) | owner | Developer role |
| Vercel project (Hobby) | owner | none (previews build from their pull requests without an account) |
| Live database password, Resend key, `CRON_SECRET` | owner only | never |
| Dev project URL and publishable key | yes | yes (in their `.env.local`) |

The dev project lives in its **own organization** on purpose. On Supabase's Free and Pro plans a member's role applies to every project in the organization (per-project roles need the Team plan), so inviting a teammate to the live project's organization would give them the live database.

## 1. GitHub

1. **Collaborators**: Settings → Collaborators → add each teammate (write access).
2. **Merging**: Settings → General → Pull Requests: allow **squash merging** only, and turn on **Automatically delete head branches**.
3. **Protect `main`**: Settings → Rules → Rulesets → new branch ruleset targeting the default branch:
   - Require a pull request before merging, with **1 approval**, dismissing stale approvals when new commits are pushed, and **requiring review from Code Owners**.
   - Require status checks to pass: **Lint, type-check and build** (it appears after CI has run once), with branches up to date.
   - Block force pushes and deletions.
   - Bypass list: add yourself (Repository admin role), "for pull requests only". You're the only code owner and GitHub doesn't count an author's own approval, so without a bypass your own pull requests touching code-owned paths could never merge. Use it only for your own reviewed changes.
4. **CI variables**: Settings → Secrets and variables → Actions → **Variables** (not secrets): `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` with the **dev** project's values. The build reads public data, so CI builds against dev. Until they're set, CI fails with a message saying so.

## 2. The dev Supabase project

1. **Check you have a free project slot.** Supabase allows two active Free projects across all organizations where you're an owner or administrator (paused projects don't count). If the live project and another project already use both, pause the other one, or let a teammate create the dev organization and invite you.
2. **Create the organization** "Startup Central Dev" (Free plan), then a **project** in it, in the same region as the live project. Store its database password in a password manager. If the form offers **automatic RLS for new tables**, turn it on.
3. **Run the bootstrap** once in the dev project's SQL editor: paste [`supabase/dev/bootstrap.sql`](../supabase/dev/bootstrap.sql) and run it. It adds the `ensure_rls` event trigger the live project got from the automatic-RLS option; the second migration depends on it. It's safe to run either way.
4. **Replay the migrations** with their original versions, from your checkout:

   ```bash
   npx supabase@latest login
   npx supabase@latest init                                   # only if `link` asks for a config; don't commit what it creates
   npx supabase@latest link --project-ref <dev-ref>           # asks for the dev database password
   npx supabase@latest db push --remote --dry-run             # lists the files it would run: all of supabase/migrations
   npx supabase@latest db push --remote                       # CLI v2: --linked instead of --remote
   npx supabase@latest migration list --remote                # every version appears under both Local and Remote
   ```

   Keep your CLI linked to **dev** from now on. For the live project you'll always name the target explicitly (section 5), so a bare `--remote` can never reach it.
5. **Authentication settings** (dev project → Authentication):
   - **Site URL**: `http://localhost:3000`.
   - **Redirect URLs**: `http://localhost:3000/**` and the preview pattern `https://*-stivi-cankas-projects.vercel.app/**`.
   - **Confirm email: off** (Sign In / Providers → Email). The built-in email service only delivers to members of the organization, about two emails an hour, so on dev it's simpler to skip confirmation: sign-up then signs people in straight away, which the sign-up form already handles.
   - **Minimum password length**: 8.
6. **Make yourself an admin on dev**: sign up on `http://localhost:3000` with your `.env.local` pointing at dev, then in the dev SQL editor:

   ```sql
   insert into public.admins (user_id, note)
   select id, 'Owner (dev)' from auth.users where email = '<your email>';
   ```

   Do the same for teammates who work on the admin pages.
7. **Invite teammates** to the dev organization (Organization settings → Team) with the **Developer** role: full access to project content (data, SQL, migrations) without changing project settings. Give **Administrator** to anyone who should be able to change Auth settings.
8. **Pausing**: a Free project with about a week of no database activity is paused. Anyone in the organization can restore it from the dashboard; nothing is lost.

## 3. Claude Code (the Supabase MCP server)

The checked-in `.mcp.json` names a project for everyone who opens the repository in Claude Code. Make that the dev project, and keep the live project only on your own machine, read-only:

1. In a pull request, change the `project_ref` in `.mcp.json` to the **dev** ref.
2. On your machine, add two local-scope servers (local scope overrides `.mcp.json` and is never committed):

   ```bash
   claude mcp add --transport http --scope local supabase "https://mcp.supabase.com/mcp?project_ref=<dev-ref>"
   claude mcp add --transport http --scope local supabase-live "https://mcp.supabase.com/mcp?project_ref=mwwtxtutudpqququrbkd&read_only=true"
   ```

   With `read_only=true`, the live server runs SQL as a read-only user and disables `apply_migration` and every other write tool. `CLAUDE.md` tells agents that `supabase` is dev and `supabase-live` is the live database, for reading and advisors only.
3. Teammates add only the dev server (README, first-time setup). They aren't members of the live organization, so even a misconfigured server couldn't reach it.

## 4. Vercel

1. **Environment variables** (Project → Settings → Environment Variables): give `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` separate values per environment: **Production** keeps the live project, **Preview** gets the dev project. Limit `NEXT_PUBLIC_SITE_URL` (if set) and the email variables (`EMAIL_FEATURES_ENABLED`, `RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET`) to **Production**. Redeploy the latest preview so it picks up the change; until then, existing previews still point at the live database.
2. **Deployment protection** (Settings → Deployment Protection): Vercel Authentication is **off**, so teammates and reviewers can open preview links (a Hobby team can't have other members, so with it on only you could). The trade-offs: the repository is public, so anyone who finds a preview link in a pull request can see unfinished work (on dev data); and every deployment keeps its own URL, so deployments built before previews moved to dev still reach the live database. When you first turn protection off, delete those older deployments (Deployments tab: everything except the one marked **Current**). The database's RLS still applies to any deployment, so a link can never do more than a signed-in user may.
3. **Hobby plan and collaborators**: Vercel says collaboration is free for public repositories, so the Hobby plan should build previews for teammates' pull requests and deploy their squash-merged commits. Check it on the first teammate's pull request: the Vercel bot should comment with a preview, and the merge should deploy. If Vercel reports that the commit author doesn't have access, first check the author's git email is verified on their GitHub account. If it still blocks, either merge and redeploy yourself, or move the project to a Pro team (billed per member). Pull requests from **forks** need your approval before they build; teammates should push branches to this repository instead.
4. **Crons** stay as they are: Vercel Cron runs only against production, once a day on Hobby (see the README's Email section).

## 5. Shipping a migration to the live project

Database changes reach the live project only through you, with the Supabase CLI, **before** the pull request merges. The new code may need the new schema, and an additive migration doesn't disturb the code that's currently live.

Never apply a migration to the live project with the MCP's `apply_migration` (the `supabase-live` server can't anyway). It records a new version that doesn't match the file name, and the next `db push` would try to run the file a second time.

1. **Review the SQL**: additive and backward compatible; a new table has RLS, policies and grants in the same migration; nothing destructive unless you agreed to it; the pull request says it was applied on dev and the advisors are clean there.
2. **Check out the pull request's branch**, rebased on the latest `main`:

   ```bash
   git fetch origin && git switch <branch> && git pull
   ```

3. **Dry run against the live project.** It asks for the live database password (or reads `SUPABASE_DB_PASSWORD`):

   ```bash
   npx supabase@latest db push --remote=mwwtxtutudpqququrbkd --dry-run
   ```

   It must list exactly the pull request's new migration files. If it says some would be inserted before the last migration on the live project (another pull request with a newer file merged first), check the two are independent, then add `--include-all`. If your CLI doesn't accept `--remote=<ref>`, use `--db-url` with the live project's session-pooler connection string from its **Connect** dialog instead.
4. **Apply**: the same command without `--dry-run`. If it stops with an error, nothing after the failing file runs; check what was recorded with `npx supabase@latest migration list --remote=mwwtxtutudpqququrbkd` and fix forward with a new migration.
5. **Verify**: `migration list` shows the new versions under both Local and Remote; run `get_advisors` (security and performance) through `supabase-live` and compare with the expected findings in the README.
6. **Merge** the pull request (squash). Vercel deploys the new code against the schema that's already there.

The first time you use this, run step 3 before any new migration exists: it should report that the live database is up to date (the live history matches the 27 files in `supabase/migrations/` exactly).

## 6. Keeping dev healthy

- Every migration reaches dev before review, so after a merge dev already has it. Nothing to sync.
- If dev drifts (abandoned experiments, broken test data), recreate it: a new project in the dev organization, the bootstrap, `db push`, the Auth settings, then update the Vercel Preview variables, the CI variables, `.mcp.json` and tell teammates to update `.env.local` and their local MCP server. Test data on the old project is lost.

## 7. When someone leaves

Remove them from the GitHub collaborators and from the dev Supabase organization. Nothing changes on the live project or on Vercel, because they never had access. If you ever shared the dev database password with them, reset it in the dev project's database settings.
