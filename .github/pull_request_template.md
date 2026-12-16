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

- [ ] Migration applied to the **dev** project only, saved in `supabase/migrations/` (one migration per PR).
- [ ] New tables enable RLS, add policies and explicit grants in the same migration.
- [ ] `lib/supabase/database.types.ts` regenerated after rebasing on `main`.
- [ ] `get_advisors` (security and performance) run on dev, nothing new.
- [ ] Schema section of `CLAUDE.md` updated.

The schema owner applies the migration to the live project when this merges.
