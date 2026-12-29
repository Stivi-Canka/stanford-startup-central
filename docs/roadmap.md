# Roadmap

The plans written during the December 2026 improvement round shipped in Milestones 3 to 7. This page records what was built and where, and keeps the ideas that remain for later. Anything new follows the project rules in `AGENTS.md`:

- Schema changes are additive migrations applied through the Supabase MCP, then `get_advisors`.
- RLS, policies and explicit grants go in the same migration that creates a table.
- Every Server Action checks the session and team membership or admin rights, and validates its input.
- `profiles.roles` and `profiles.role` are never used for authorization; the rules are in `docs/permissions.md`.
- User content renders as text only.
- Founders never see who follows them (their team sees only a count).
- Contact details are shared only after an explicit yes (an accepted intro, a contacted applicant, a mutual cofounder match).

## Built

| Feature | Milestone | Where |
| --- | --- | --- |
| Multi-role accounts and matching profiles | M3 | `profiles.roles`, the three role profile tables, Settings "Your roles" |
| Stanford-verified badge (sign-in email) | M3 | `user_verifications`, `startup_verifications`, `VerifiedBadge` |
| Students visible to verified founders | M3 | `discoverable_student_profiles` |
| Team access (cofounders as editors) | M4 | `startup_members`, `startup_invites`, `/join/[token]`, Team tab |
| Express interest and intro requests | M4 | `intro_requests`, `startup_blocks`, founder Inbox, `/dashboard/opportunities`, `/dashboard/discover` |
| In-app notifications and preferences | M4 | `notifications`, `notification_preferences`, `/dashboard/notifications` |
| Investor pipeline notes | M4 | `follows.note`, `follows.pipeline_stage` on Following |
| Reports | M4 | `reports`, Report on dossiers, updates and intro requests |
| Open roles board and applications | M5 | `startup_roles`, `role_applications`, `/roles`, Roles tab, Inbox |
| Cofounder matching (double opt-in) | M5 | `cofounder_decisions`, `cofounder_suggestions()`, `/dashboard/matches` |
| For-you recommendations | M5 | `lib/recommendations.ts` (computed in the viewer's session) |
| Admins and the audit log | M6 | `admins`, `admin_audit_logs`, `/admin`, `/admin/audit` |
| Events and event applications | M6 | `events`, `event_applications`, `event_application_reviews`, `/events`, `/admin/events` (reviews, CSV export) |
| Draft dossiers with claim links | M6 | `startup_drafts`, `/admin/drafts`, `/claim/[token]` |
| Moderation | M6 | `moderation_hidden` on startups and updates, `/admin/moderation` |
| Email notifications and weekly digests, behind a flag | M7 | `private.email_outbox`, `lib/email/`, `/api/cron/email`, `/api/cron/digest`, `vercel.json` (README "Email") |
| One-click unsubscribe | M7 | `email_unsubscribe()`, `/email/unsubscribe`, `POST /api/email/unsubscribe` |
| Stanford badge through a secondary Stanford email | M7 | `secondary_emails`, `/email/verify`, Settings |
| Personas, investor approval, two-factor and Google sign-in | v9 | `docs/permissions.md`, `investor_applications`, `my_access()`, `/admin/approvals`, `/admin/accounts`, `/auth/two-factor`, `supabase/tests/` |
| Account deletion for teams | M7 | `account_deletion_blocker()`, `transfer_startup_ownership()`, README "Account deletion" |

How the original plans changed on the way: digests run from a Vercel Cron Route Handler with a hashed worker secret rather than an Edge Function with the service role, so the app still uses only the publishable key. The badge also counts a confirmed stanford.edu sign-in email, with no extra step. Intro requests can't be withdrawn, so the daily limit can't be dodged. Founders' teams see a follower count, never followers.

## Ideas for later

None of these are scoped in detail yet. Effort assumes one engineer who knows the codebase: S is under a day, M is 1 to 3 days, L is a week or more.

| Idea | Effort | Needs |
| --- | --- | --- |
| [Messaging after an accepted intro](#messaging-after-an-accepted-intro) | L | A moderation and privacy review |
| [Postgres full-text search](#postgres-full-text-search) | S to M | Nothing new |
| [Startup insights for founders](#startup-insights-for-founders) | M | A privacy review |
| [New since last visit](#new-since-last-visit) | S | Nothing new |
| [Update permalinks and RSS](#update-permalinks-and-rss) | S | Nothing new |
| [Invite and claim links by email](#invite-and-claim-links-by-email) | S | Email switched on |
| [Mentors and corporate partners](#mentors-and-corporate-partners) | M to L | A product decision |
| [Admin management in the app](#admin-management-in-the-app) | M | The owner's sign-off |
| [Real-user web-vitals monitoring](#real-user-web-vitals-monitoring) | S | Owner approval for a package |
| [Accessibility regression suite](#accessibility-regression-suite) | M | Owner approval for dev packages, a Supabase branch |

---

### Messaging after an accepted intro

Today an accepted intro, a contacted applicant or a mutual cofounder match shares both email addresses, and the conversation moves to email. An in-app thread would keep it on the site.

- A `messages` table keyed to the accepted request, application or match, readable and writable only by its two sides (the whole team on the startup side).
- Supabase Realtime for live delivery, or plain polling to start. Reports and blocks must cover messages, and admins need a way to act on reported messages without reading every thread.
- Email notifications for new messages reuse the outbox.

### Postgres full-text search

The catalogue, the command palette and the roles board match with `ilike`. Ranked search would handle word forms and order results by relevance.

- A generated `tsvector` column on `startups` (name weighted A, one-liner B, description C) with a GIN index, and the same for `startup_roles` (title, description).
- `websearch_to_tsquery('english', q)` through `.textSearch(...)`, ordered by `ts_rank`, with an `ilike` fallback on the name for short prefixes. Keep the query-length limits in `lib/catalogue.ts`.

### Startup insights for founders

Founders see a follower count and their inbox. Aggregate, anonymous numbers (dossier views per week, follows over time, intro and application counts) would show what's working.

- Views need counting without tracking people: a daily counter per startup, incremented by a Route Handler with no user id, IP address or cookie stored.
- Never per-person data, and a privacy page update before launch.

### New since last visit

Mark updates and startups that are new since the viewer last opened their feed.

- `profiles.feed_seen_at`, owner-only, set by a Server Action after the feed renders (not in a GET, to avoid prefetch side effects).
- A hairline "New since your last visit" divider in the feed and a quiet "New update" line on followed folders.

### Update permalinks and RSS

- `/startups/[slug]/updates/[id]`, a public masthead page for one update (add it to `isPublic()` and the sitemap).
- `/startups/[slug]/rss.xml`, RSS 2.0 for the newest 20 updates of listed startups, with escaped XML and `"use cache"`.
- Dossier anchors (`#update-<id>`) keep working.

### Invite and claim links by email

Team invite links and draft claim links are copied and sent by hand. With email on, the Team tab and the drafts page could send them to an address, through the outbox, with the same hashed one-time tokens.

### Mentors and corporate partners

"Mentors" (student connections) and "Mentorship" and "Corporate partners" (what a startup is looking for) show as Soon. They need a decision on who mentors and partners are (a fourth role, or a flag on investor and founder accounts), then profiles, matching and the CHECK allowlists.

### Admin management in the app

Admins are added in the SQL editor on purpose. A page for the owner to add and remove admins, with every change in the audit log, would need a separate "owner" level so admins can't promote each other.

### Real-user web-vitals monitoring

Measure LCP, INP and CLS from real visits: either the `useReportWebVitals` hook posting anonymous aggregates to a rate-limited Route Handler, or `@vercel/speed-insights` (a new package, so the owner's approval). Either needs a privacy page update.

### Accessibility regression suite

Playwright with `@axe-core/playwright` (dev packages, so the owner's approval) against `next start`: every public page, dashboard tab, admin page and email link page at 1440 and 390 wide, checking axe violations, horizontal overflow, the skip link, focus rings and reduced motion. Signed-in pages need seeded accounts on a Supabase branch, never the live project. Run it on pull requests.
