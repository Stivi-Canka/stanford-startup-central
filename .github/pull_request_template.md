## What and why

<!-- One or two sentences. Link the roadmap item or issue. -->

## How I checked it

<!-- Pages you opened (signed in and out), on the Vercel preview or locally. Screenshots for UI changes. -->

## Checklist

- [ ] CI is green (lint, type-check, build).
- [ ] Opened the changed pages in `npm run dev` **while signed in** (clock-read errors only show there).
- [ ] UI follows `DESIGN.md` and uses `components/paper/` primitives.
- [ ] Every new Server Action / Route Handler checks the session and ownership on the server and validates its input.
- [ ] New routes are added to `isPublic()` in `lib/supabase/proxy.ts` only if they should be public.

### If this PR changes the database

- [ ] Applied on the **dev** project only (MCP `apply_migration`), saved in `supabase/migrations/` with the version `list_migrations` reported.
- [ ] Additive and backward compatible; nothing dropped, renamed or deleted (or the owner agreed: say where).
- [ ] New tables enable RLS, add policies and explicit grants in the same migration.
- [ ] `lib/supabase/database.types.ts` regenerated from dev after rebasing on `main`, with only this PR's changes.
- [ ] `get_advisors` (security and performance) run on dev, nothing new.
- [ ] Schema section of `CLAUDE.md` (and the README data model for a new table) updated.

The owner applies the migration to the live project with the Supabase CLI, then merges. Don't merge this PR yourself.
