# Permissions

Who can do what, where it's enforced, and how to change it. The database decides: every rule below is a row level security policy, a trigger or a check inside a database function. The app reads the same facts to show the right screens, but nothing depends on it.

## The model

| Persona | How you get it | What it opens |
| --- | --- | --- |
| **Visitor** | Nothing | Listed startups, open roles, published events |
| **Member** | Sign up | Follow startups, read the feed, report content |
| **Student** | Choose Student, and verify a Stanford email | A student profile, role applications, interest in a startup, cofounder matching, events as a student |
| **Founder** | Choose Founder, and verify a Stanford email; or join a team by invite link | A founder profile, a startup and its tools |
| **Investor** | Apply, and an admin approves | Intro requests, private notes and stages, events as an investor |
| **Admin** | A row in `public.admins`, added in the SQL editor | `/admin` |

One account can hold several personas. The dashboard switcher shows only the ones it holds; an investor who is waiting sees "Investor (pending)". The active mode only picks a dashboard. It is never used to authorize anything, and neither is `user_metadata`, which people can edit themselves.

### Startup teams

| | Owner | Editor |
| --- | --- | --- |
| Stanford-verified | Required | Not needed |
| Two-factor | Required | Required |
| Edit the dossier, post updates, manage roles, answer requests | Yes | Yes |
| Invite and remove people, hand over or delete the startup | Yes | No |

An account is on one team at most. A startup is listed only while its owner is verified. An owner who isn't verified can still delete the startup, but not edit or list it.

## Stanford verification

An account is verified when it proves it controls an address on an allowed domain, in one of three ways:

1. It signs in with a confirmed Stanford email.
2. It connects a Google account whose verified email is a Stanford address.
3. It confirms a second address by link (Settings, only while site email is on).

**One mailbox verifies one account**, whichever way it's used. Letter case and `+tags` don't make a new mailbox. If the first account is deleted or lets the address go, the next account that proved it is verified automatically.

### Changing the domains

The list is one setting, `private.app_config.stanford_domains`. Each domain covers its subdomains. After changing it, recheck everyone:

```sql
update private.app_config set stanford_domains = array['stanford.edu', 'alumni.stanford.edu'];
select private.sync_user_stanford_verification(id) from public.profiles;
```

## Investor approval

Members apply with their firm, title, investor type, LinkedIn and website (an angel can leave the website out). The application is Pending until an admin approves or declines it in **Admin → Approvals**, with an optional reason the applicant sees. A declined applicant can apply once more, 30 days later. Every decision is in the audit log.

Once approved, the reviewed details are read-only, so an approval always means what the admin saw. Founders see an "Approved investor" mark on intro requests.

To take an approval back, the project owner runs this in the Supabase SQL editor. The person drops to a declined application and loses the investor tools at once:

```sql
update public.investor_applications set status = 'declined', reason = 'Approved by mistake.', decided_at = now()
where status = 'approved' and user_id = (select id from auth.users where email = 'person@example.com');
```

## Two-factor

Owners, editors and admins need an authenticator app (Supabase TOTP) before they can change a startup or use admin tools. They set it up once, then enter a code at each new sign-in. Everyone else can turn it on in Settings.

A session that passed the code check is `aal2`; one that only used a password or Google is `aal1`. `private.has_aal2()` reads the level from the token and checks that the session still exists, so signing someone out takes effect at once.

People can add a backup authenticator in Settings. A code from any of them works.

### When someone loses their authenticator

1. Confirm who they are, by video or in person. An email isn't enough.
2. In **Admin → Accounts**, find them by email, choose **Reset two-factor** and write down how you confirmed it.

This removes their authenticators, signs them out everywhere, tells them, and is recorded in the audit log. Admins can't reset their own.

If the only admin is locked out, the project owner runs this in the Supabase SQL editor:

```sql
delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'admin@example.com');
delete from auth.sessions where user_id = (select id from auth.users where email = 'admin@example.com');
```

## Where it's enforced

| Function (schema `private`) | True when |
| --- | --- |
| `is_admin(uid)` | the account is in `public.admins` |
| `is_admin_aal2()` | the caller is an admin and passed two-factor |
| `is_stanford_verified(uid)` | the account has a `user_verifications` row |
| `is_approved_investor(uid)` | an admin approved it |
| `startup_role(startup)` | returns the caller's `owner` or `editor`, or null |
| `can_write_startups()` | the caller passed two-factor and is an editor, or a verified owner or founder |
| `has_aal2()` | the caller's session passed two-factor and still exists |

All are `security definer` with a fixed `search_path`. Restrictive policies use them, so they apply on top of every other policy:

- **`aal2` for every write** to `startups`, `startup_updates`, `startup_members`, `startup_invites`, `startup_roles`, `startup_blocks`, logo files, answers to requests and applications, and all admin tables. Following, applying and editing your own profile don't need it.
- **Persona checks** on `intro_requests`, `role_applications` and `event_applications`.
- `public.admins` can't be written through the API at all.

In the app, `getViewer()` in `lib/auth.ts` reads the same facts once per request from `public.my_access()`. Server actions check them before writing so people get a clear message; the policies decide.

## Tests

`supabase/tests/` holds the permission tests and the M5, M6 and M7 suites. They try each protected action as a visitor, a member, verified and unverified students and founders, an owner, an editor, investors in every state and an admin, at both `aal1` and `aal2`. Each suite runs in one transaction that is rolled back, and `run.sh` refuses the live project.

```bash
supabase/tests/run.sh yqbvnhpttrmfxikvqxpl
```

Run them after any change to policies, triggers or database functions.
