# Roadmap: written plans

These features were scoped during the December 2026 improvement round and deliberately not built. Each plan follows the project rules in `CLAUDE.md`:

- Schema changes are additive migrations applied through the Supabase MCP.
- RLS, policies and explicit grants go in the same migration that creates a table.
- Every Server Action checks the session and ownership and validates its input.
- The account type (`profiles.role`) is never used for authorization.
- User content renders as text only.
- There are no follower counts, and founders never see who follows them.

Effort assumes one engineer who knows the codebase. S is under a day, M is 1 to 3 days, L is a week or more.

| Feature | Effort | Needs |
| --- | --- | --- |
| [Open roles board](#open-roles-board) | M | Nothing new |
| [Express interest](#express-interest) | L | Custom SMTP or Resend |
| [Weekly email digests](#weekly-email-digests) | L | Custom SMTP or Resend, Edge Function, `pg_cron` |
| [Stanford-verified badge](#stanford-verified-badge) | M | An admin role |
| [Reporting and moderation](#reporting-and-moderation) | M | An admin role |
| [Cofounder access](#cofounder-access) | L | Express interest's email path |
| [Investor pipeline notes](#investor-pipeline-notes) | S | Nothing new |
| [Postgres full-text search](#postgres-full-text-search) | S to M | Nothing new |
| [New since last visit](#new-since-last-visit) | S | Nothing new |
| [For-you suggestions](#for-you-suggestions) | M | Nothing new |
| [Update permalinks and RSS](#update-permalinks-and-rss) | S | Nothing new |
| [Real-user web-vitals monitoring](#real-user-web-vitals-monitoring) | S | Owner approval for a package |
| [Accessibility regression suite](#accessibility-regression-suite) | M | Owner approval for dev packages |

---

## Open roles board

Founders list the roles they're hiring for. The roles show on the dossier and match against student profiles.

- **Data model.** A new table `startup_roles`:
  - `id uuid pk`
  - `startup_id uuid references startups on delete cascade`
  - `title text` (up to 80 characters)
  - `kind text`, checked against `cofounder`, `founding_team`, `intern`, `part_time`, `full_time` (the student opportunity values, so matching is a plain array overlap)
  - `expertise text[]`, from the student expertise allowlist
  - `description text` (up to 600 characters)
  - `open boolean default true`, plus timestamps
  - An index on `(startup_id) where open`.
- **RLS.**
  - Select: same visibility as the startup (`exists (select 1 from startups s where s.id = startup_id)`, which inherits the startup's own policy).
  - Insert, update and delete: only the startup's owner (`exists (... s.created_by = (select auth.uid()))`).
  - Grants per column for insert and update. Never `startup_id` on update.
- **UX.**
  - A Roles tab in the founder dashboard beside Startup and Updates.
  - An "Open roles" section on the dossier, after the record and before Updates.
  - On the student dashboard, a "Roles for you" list where `kind = any(opportunities)` or `expertise && student.expertise`. Matching runs in the student's own query, so no profile data leaves their session.
  - A catalogue filter, "Hiring".
- **Dependencies.** None. This fills the room left for Jobs on the student dashboard.

## Express interest

A student or investor asks for an introduction. The founder sees the request and decides whether to reply. Nothing is shared without the requester's consent.

- **Data model.** A new table `interest_requests`:
  - `id`
  - `startup_id`
  - `requester_id` (= `auth.uid()`)
  - `kind`: `intro` or `role`, with an optional `role_id`
  - `message text` (up to 600 characters)
  - `share_linkedin boolean`, `share_resume boolean`
  - `status`: `pending`, `accepted` or `declined`
  - timestamps
  - Unique `(startup_id, requester_id)` while pending.
- **RLS.**
  - The requester reads and withdraws their own requests.
  - The startup's owner reads requests for their startup, but only the columns the requester chose to share. Use a `security_invoker` view that nulls out unshared fields, and grant no direct select on the base table to the owner path.
  - Only the owner updates `status`.
- **Resume sharing.** A founder never gets storage access. The founder's dashboard calls a Server Action that checks `share_resume` and ownership, then signs the requester's resume path for 60 seconds through a narrowly scoped `SECURITY DEFINER` function. That is the only cross-account read of the `resumes` bucket, so it needs a careful review.
- **UX.**
  - "Ask for an intro" on the dossier for signed-in students and investors.
  - A small form with a consent checklist (share LinkedIn, share resume).
  - An "Interest" tab for founders. The requester sees the status in their dashboard.
- **Dependencies.** Email notification needs custom SMTP or Resend. Without it the request is in-app only.
- **Privacy.** Update `/privacy` before launch.

## Weekly email digests

An opt-in weekly email with new updates from the startups a person follows.

- **Data model.**
  - On `profiles`: `digest_opt_in boolean default false` and `digest_last_sent_at timestamptz`.
  - A table `email_unsubscribe_tokens (user_id, token_hash, created_at)` for one-click unsubscribe.
- **RLS.** Users read and update only their own opt-in flag (column grant). Tokens get no client access; only the Edge Function reads them, with the service role.
- **Delivery.**
  - `pg_cron` calls a Supabase Edge Function weekly.
  - The function selects opted-in users and joins `follows` and `startup_updates` since `digest_last_sent_at`.
  - It renders a plain-text and simple HTML email (escaped user content), sends through Resend or SMTP, then stamps `digest_last_sent_at`.
  - The secrets live only in Edge Function secrets, never in `NEXT_PUBLIC_` variables.
- **UX.** A toggle in Settings. Every email has a one-click unsubscribe link and sends no tracking pixels.
- **Dependencies.**
  - Custom SMTP or Resend.
  - The `pg_cron` extension.
  - An Edge Function deploy.
  - A privacy page update.

## Stanford-verified badge

A quiet mark on dossiers and profiles whose owner has confirmed a stanford.edu address.

- **Data model.** A table `verifications (user_id pk, method text check (method in ('stanford_email')), verified_at)`, written only by a `SECURITY DEFINER` function after confirming a code sent to the stanford.edu address. A view exposes a boolean per startup for public reads, never the email address.
- **RLS.** Users read their own row. Public reads go through the view, which exposes only `startup_id` and `verified`.
- **UX.**
  - A "Verify with Stanford email" flow in Settings.
  - A small ink check beside the dossier name (gold stays reserved for Raising).
  - The badge is never a filter that hides unverified startups.
- **Effort and dependencies.** M. It needs an email path (custom SMTP) and a short privacy update.

## Reporting and moderation

Anyone signed in can report a startup or an update. A small admin team reviews the reports.

- **Data model.**
  - A table `reports`:
    - `id`
    - `reporter_id`
    - `target_kind`: `startup` or `update`
    - `target_id`
    - `reason`: an allowlist of spam, misleading, offensive and other
    - `note` (up to 500 characters)
    - `status`, `created_at`
  - A table `admins (user_id pk)`, managed only by the owner through migrations or SQL.
- **RLS.**
  - Reporters insert, and read their own reports.
  - Admins read all reports and update `status` (`exists (select 1 from admins where user_id = (select auth.uid()))`).
  - An admin "hide" sets `startups.listed = false` through a `SECURITY DEFINER` function that logs the action.
- **UX.**
  - "Report" in the dossier's overflow menu.
  - An `/admin/reports` page, gated by membership in `admins` (checked on the server), that lists open reports with hide and dismiss.
- **Dependencies.** The admin table needs the owner's sign-off. No new services.

## Cofounder access

Let a startup have more than one editor.

- **Data model.** A table `startup_members (startup_id, user_id, role text check (role in ('owner','editor')), invited_by, created_at)`, pk `(startup_id, user_id)`. A migration backfills the owner rows from `startups.created_by`, and `created_by` stays the owner.
- **RLS.** This is the biggest change.
  - Replace the owner checks on `startups`, `startup_updates` and the logo storage policies with `exists (select 1 from startup_members m where m.startup_id = ... and m.user_id = (select auth.uid()))`.
  - Deleting the startup and managing members stay owner-only.
  - The "one startup per account" uniqueness stays on `created_by` only.
- **Invites.** An `invites` table holds hashed tokens, sent by email and accepted while signed in.
- **UX.** A Team section in the founder editor that lists members, invites by email and removes members. Updates show no author (`author_id` stays private).
- **Effort and dependencies.** L. It needs an email path. Every Server Action under `app/dashboard/startup/**` changes from `created_by` to membership checks, so plan a full RLS review.

## Investor pipeline notes

Private notes and a simple stage on each follow, for investors (and students who want them).

- **Data model.** Add to `follows`:
  - `note text` (up to 1000 characters)
  - `pipeline_stage text`, checked against `watching`, `contacted`, `meeting`, `passed`, `invested`
  - `updated_at`
- **RLS.** Already right: only the follower reads and writes their own follows. Add column grants for update on `note` and `pipeline_stage`.
- **UX.**
  - An optional note and stage under each folder on Following (inline, saved on blur through a Server Action).
  - A stage filter on the Following tab.
  - Never shown to founders.
- **Dependencies.** None.

## Postgres full-text search

Replace the catalogue's `ilike` matching with ranked full-text search.

- **Data model.** A generated column on `startups`:
  - `search tsvector generated always as (setweight(to_tsvector('english', coalesce(name,'')), 'A') || setweight(to_tsvector('english', coalesce(one_liner,'')), 'B') || setweight(to_tsvector('english', coalesce(description,'')), 'C')) stored`
  - A GIN index on it.
- **RLS.** No change: the column inherits the table's policies. Add select grants for `anon` and `authenticated` only if clients query it directly.
- **Query.** Use `websearch_to_tsquery('english', q)` through `.textSearch('search', q, { type: 'websearch' })`, ordered by `ts_rank`. Prefix matching for short queries can use an `ilike` fallback on the name.
- **Dependencies.** None. Adjust `lib/catalogue.ts` and keep the query-length limits.

## New since last visit

Mark updates and startups that are new since the viewer last opened their feed.

- **Data model.** `profiles.feed_seen_at timestamptz`, owner-only through the existing policy, with a column grant for update.
- **UX.**
  - On the feed, a hairline "New since your last visit" divider above the first older item.
  - On Following, a small "New update" meta line on folders whose `updated_at` is after `feed_seen_at`.
  - Mark the feed as seen when it's opened. Do it in a Server Action after render, not in a GET, to avoid prefetch side effects.
- **Notes.** Comparing timestamps reads no clock on the server. If a "now" is ever needed, call `io()` first.
- **Dependencies.** None.

## For-you suggestions

Suggest startups to follow, based on a student's preferred industries or an investor's industry focus.

- **Data model.** No new table. Run the query in the viewer's session: listed startups where `sectors && <viewer's industries>`, excluding ones already followed, ordered by recent activity and limited to 3.
- **RLS.** Existing policies. The viewer's profile never leaves their own session.
- **UX.** A "Suggested for you" row of three compact folders at the end of Following, with "Follow" on each. It's hidden when the profile has no industries, with a link to add them.
- **Dependencies.** None.

## Update permalinks and RSS

Give each update its own page and each startup a feed reader URL.

- **Routes.**
  - `/startups/[slug]/updates/[id]`, a masthead page showing one update with its startup header. It's public and needs adding to `isPublic()`.
  - `/startups/[slug]/rss.xml`, a Route Handler that returns RSS 2.0 for the newest 20 updates, with escaped XML, `"use cache"` and `cacheLife('hours')`, from the public client and for listed startups only.
- **RLS.** Existing policies, through `createPublicClient()`.
- **UX.** "Copy link" on each update in the dossier, and an RSS link in the dossier footer. Dossier anchors (`#update-<id>`) keep working.
- **Dependencies.** None. Add the new route to the sitemap if the pages should be indexed.

## Real-user web-vitals monitoring

Measure LCP, INP and CLS from real visits.

- **Option A** (no package): the `useReportWebVitals` hook from `next/web-vitals` posts to a small Route Handler that logs aggregated numbers. Keep it rate-limited and anonymous, with no IP address and no user id.
- **Option B**: `@vercel/speed-insights`. It needs the owner's approval for a new package and a privacy page update.
- **Dependencies.** Owner approval for B. A privacy update for either.

## Accessibility regression suite

Catch accessibility and layout regressions automatically.

- **Tooling.** Playwright with `@axe-core/playwright` as dev dependencies (needs the owner's approval), run against `next start`.
  - Pages: home, catalogue, dossier, overlay, auth pages, onboarding, every dashboard tab, profile, settings and privacy.
  - Sizes: 1440 and 390 wide.
  - Checks: no serious axe violations, no horizontal overflow, the skip link reaches `#main`, a visible focus ring, and reduced motion.
- **Accounts.** Signed-in pages need seeded test accounts on a Supabase branch database, never the live project.
- **CI.** A GitHub Action on pull requests.
- **Effort and dependencies.** M. It needs new dev packages and a Supabase branch.
