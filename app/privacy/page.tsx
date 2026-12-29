import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { MastheadPage } from "@/components/masthead-page";
import { RelativeTime } from "@/components/paper/relative-time";
import { BODY, FOCUS, GRID_12, H2, LABEL, LEDE, LINK, TOUCH_LINK } from "@/components/paper/tokens";
import { PRIVACY_LAST_UPDATED } from "@/lib/seo";
import { DISCLAIMER } from "@/lib/site";
import { cn } from "@/lib/utils";

// Plain-language privacy page on the Masthead layout (DESIGN.md §2.2).
// Written from what the code and database actually do (supabase/migrations/
// through Milestone 7, lib/email/, lib/sky-time.ts, app/actions/).
// PRIVACY_LAST_UPDATED (lib/seo.ts) sets the date here and in the sitemap.

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Stanford Startup Central stores, who can see it, and how to delete it.",
  alternates: { canonical: "/privacy" },
};

const TOPICS = {
  stored: "What the site stores",
  why: "Why we collect it",
  connecting: "Intros, applications and matching",
  events: "Events",
  email: "Notifications and email",
  visibility: "Who can see what",
  moderation: "Reports, moderation and admins",
  cookies: "Cookies and browser storage",
  providers: "Service providers",
  delete: "Deleting your data",
  questions: "Questions",
} as const;

function PrivacyIndex() {
  return (
    <ul className="divide-y divide-rule border-y border-rule">
      {Object.entries(TOPICS).map(([id, label]) => (
        <li key={id}>
          <a href={`#${id}`} className={cn(FOCUS, TOUCH_LINK, "block w-full py-3 text-sm font-medium leading-5 hover:underline hover:decoration-gold-ink hover:underline-offset-4")}>
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}

function Section({ id, children }: { id: keyof typeof TOPICS; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-10 sm:mt-12">
      <h2 id={id} className={cn(H2, "scroll-mt-8")}>
        {TOPICS[id]}
      </h2>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function Item({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <li>
      <strong className="font-semibold text-ink">{term}</strong> {children}
    </li>
  );
}

const LIST = "list-disc space-y-3 pl-5 marker:text-ink-3";
const SUBLIST = "mt-2 list-disc space-y-1.5 pl-5 marker:text-ink-3";

export default function PrivacyPage() {
  return (
    <MastheadPage
      title="Privacy"
      context={<RelativeTime date={PRIVACY_LAST_UPDATED} prefix="Updated" />}
    >
      <div className={cn(GRID_12, "items-start")}>
        <nav aria-label="Privacy sections" className="col-span-full lg:sticky lg:top-8 lg:col-span-4 lg:col-start-9 lg:row-start-1">
          <details className="group lg:hidden">
            <summary
              className={cn(
                FOCUS,
                "flex min-h-11 cursor-pointer list-none items-center justify-between border-y border-rule py-2 font-semibold group-open:border-b-0 [&::-webkit-details-marker]:hidden",
              )}
            >
              On this page
              <ChevronDown
                aria-hidden="true"
                strokeWidth={1.5}
                className="size-4 text-ink-2 transition-transform duration-150 ease-out group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <PrivacyIndex />
          </details>
          <div className="hidden lg:block">
            <h2 className={cn(LABEL, "mb-3")}>On this page</h2>
            <PrivacyIndex />
          </div>
        </nav>
        <article className={cn(BODY, "col-span-full min-w-0 max-w-[66ch] lg:col-span-8 lg:col-start-1 lg:row-start-1")}>
          <p className={LEDE}>
            {DISCLAIMER} This page covers what the site stores about you, who can see it, and how to remove it.
          </p>

          <Section id="stored">
            <ul className={LIST}>
              <Item term="Your account.">
                Your email address and password, handled by Supabase Auth. The password is stored only as a hash, so no
                one can read it. If you sign in with Google or connect it, we receive your Google email address, name and
                picture link, and nothing else from Google. If you turn on two-factor, we store the key your
                authenticator app uses.
              </Item>
              <Item term="Your roles and profiles.">
                The roles you hold (student, founder, investor), which one your dashboard shows, an optional display name,
                and the profile details you fill in for each role:
                <ul className={SUBLIST}>
                  <Item term="Students:">
                    Stanford affiliation, major, graduation year, a short headline, skills, areas of expertise, LinkedIn,
                    GitHub and portfolio links, opportunities you&apos;re looking for, preferred industries, availability and
                    commitment, preferred work location, work authorization, whether you&apos;re open to cofounding (and what
                    you bring and look for), and who can see your profile.
                  </Item>
                  <Item term="Founders:">
                    Stanford affiliation, current role, LinkedIn and website links, and whether you&apos;re looking for a
                    cofounder (and what you need).
                  </Item>
                  <Item term="Investors:">
                    Investor type, firm, title, Stanford affiliation, stage and industry focus, check size, geography, firm
                    description, LinkedIn and firm website links.
                  </Item>
                </ul>
                <span className="mt-2 block">
                  Removing a role in Settings hides that profile but keeps your saved answers, so they&apos;re there if you
                  add the role back.
                </span>
              </Item>
              <Item term="Stanford verification.">
                Whether your account is Stanford-verified, and how: a confirmed stanford.edu or alumni.stanford.edu sign-in
                email, a connected Google account on one of those domains, or a secondary address you verified with a
                one-time link (valid for 24 hours). Each address verifies one account. If you add a secondary address,
                we store it on your account with the time you verified it. Only you can see it; other people see only the
                verified badge.
              </Item>
              <Item term="Investor applications.">
                Your firm, title, investor type, LinkedIn and website, the decision, and any reason the admin gave. You and
                the admins can see them. Founders see that you&apos;re an approved investor when you request an intro.
              </Item>
              <Item term="Student resumes.">
                If you upload a resume as a student, we store the PDF file (up to 5 MB) in a private storage bucket along
                with its original filename and upload time.
              </Item>
              <Item term="Startups and teams.">
                A startup&apos;s dossier: name, one-line pitch, description, website, optional demo link, stage, industries,
                location, year founded, team size, whether it&apos;s raising, who it&apos;s looking to connect with, and each
                founder&apos;s name, role, Stanford affiliation, and optional LinkedIn URL. Also its logo, the progress
                updates its team posts, the roles it&apos;s hiring for (with any pay and equity ranges), its team members
                (owner and editors), invite links (stored only as a scrambled hash), and anyone the team has blocked. Add
                other founders and their links only with their permission.
              </Item>
              <Item term="Follows and investor notes.">
                Which startups you follow and when you started. Investors can also keep a private note and a pipeline stage
                on each startup they follow.
              </Item>
              <Item term="Intros, applications and matching.">
                Intro requests and interest you send, role applications, your yes or no answers in cofounder matching, and
                event applications, each described below.
              </Item>
              <Item term="Notifications and preferences.">
                Your in-app notifications, your notification and email choices, and, if email is switched on, the emails
                waiting to be sent to you.
              </Item>
              <Item term="Reports.">Reports you file about a startup, an update or an intro request.</Item>
            </ul>
          </Section>

          <Section id="why">
            <p>
              To sign you in, guide onboarding, and show the right dashboard for each of your roles; to publish the startups
              that founders choose to list; to let people follow startups, read their updates, and reach out
              to them; to suggest roles, startups and cofounders that fit your profile; to run Stanford Founders Club events;
              to keep the site safe through reports and moderation; and to store your profile and resume for your own use.
              Supabase Auth also uses your email address to send sign-up confirmation and password reset emails.
            </p>
            <p>
              Suggestions (roles and startups for you, and cofounder suggestions) are worked out from your profile and what
              others have chosen to share. We don&apos;t sell your data, show ads, or use it for anything other than running
              the site.
            </p>
          </Section>

          <Section id="connecting">
            <ul className={LIST}>
              <Item term="Intro requests and interest.">
                Investors can request an intro and students can say they&apos;re interested in a listed startup, with an
                optional short note. The startup&apos;s team sees a card built from your profile when you send it: your
                display name, whether you&apos;re Stanford-verified, and your profile summary (for investors, your firm,
                title, focus, check size, firm description and links; for students, your affiliation, headline, major,
                graduation year, skills and availability). Students choose whether to include their LinkedIn link and
                resume; the team can open a shared resume while the request is open or accepted. Email addresses are shared
                only after the team accepts, and then only between you and the team member who answered (or the
                startup&apos;s owner).
              </Item>
              <Item term="Role applications.">
                When a student applies to a role, the startup&apos;s team sees the same kind of card (including expertise
                and preferred work location) and your note. Your resume, LinkedIn link and work authorization are included
                only if you tick them. Email addresses are shared only once the team marks you as contacted, between you
                and the team member who did (or the owner). The team can open a shared resume unless they mark the
                application as not a fit.
              </Item>
              <Item term="Cofounder matching.">
                Matching includes only Stanford-verified people who opt in: students open to cofounding whose profile is
                visible to verified founders, and founders looking for a cofounder. People taking part see each
                other&apos;s name, affiliation, headline, major, skills, what you bring and look for, industries,
                availability and cofounder status, but never your email or links. Only you see your own yes and no
                answers. Emails are shared only when both of you say yes, and only while you both still take part:
                turning off cofounding (or looking for a cofounder) takes you out of suggestions and hides your matches.
              </Item>
              <Item term="Blocks and limits.">
                A startup&apos;s team can block someone from sending it requests or applications. Daily limits on requests,
                applications and reports keep the site from being used for spam.
              </Item>
            </ul>
          </Section>

          <Section id="events">
            <ul className={LIST}>
              <Item term="Applying.">
                Published events are public. When you apply, we store your answers to the event&apos;s questions and a
                snapshot of your profile: founders apply with their startup&apos;s dossier, students and investors with
                their profile (your LinkedIn link only if you tick it). Founders apply once per startup, so every teammate
                sees the application&apos;s status, but not its answers or who sent it.
              </Item>
              <Item term="What admins see.">
                Admins see each application, its answers and the applicant&apos;s email, and set its status (you&apos;re
                notified when you&apos;re accepted, waitlisted or not selected). Admins can download an event&apos;s
                applications as a spreadsheet (CSV) with emails; each download is recorded in the audit log.
              </Item>
              <Item term="Scores and notes.">
                Admins can give each application a score and a note. These are for admins only and are never shown to
                applicants or their teams.
              </Item>
            </ul>
          </Section>

          <Section id="email">
            <ul className={LIST}>
              <Item term="In-app notifications.">
                The site lets you know in the app about intros and their answers, applications and status changes,
                cofounder matches, event decisions, teammates joining, and new updates from startups you follow. Turn each
                kind on or off in{" "}
                <Link href="/dashboard/account" className={LINK}>
                  Settings
                </Link>
                , and clear notifications whenever you like.
              </Item>
              <Item term="Optional emails.">
                Email notifications and a weekly digest (new updates from startups you follow, and for investors, newly
                listed startups that match their focus) are off unless the site switches email on, and even then each kind
                is off until you turn it on. They go to your confirmed sign-in email. A secondary Stanford address gets
                only its verification link.
              </Item>
              <Item term="How email is sent.">
                When email is switched on, it&apos;s sent through Resend, an email delivery service, which receives your
                address and the email&apos;s content to deliver it. Emails link only to this site, carry no tracking pixels,
                and always include a plain-text version. Waiting emails are kept in a private table that no app user can read;
                their content is removed once sent and the record is deleted after 30 days (or after 7 days if it was never
                sent).
              </Item>
              <Item term="Unsubscribing.">
                Every notification and digest email has a one-click unsubscribe link that turns that kind of email off
                without signing in. You can also change your choices in Settings at any time.
              </Item>
            </ul>
          </Section>

          <Section id="visibility">
            <ul className={LIST}>
              <Item term="Listed startups.">
                A listed startup&apos;s dossier is public: its description, website and demo links, logo, updates, open
                roles, the founders&apos; names, roles, affiliations and LinkedIn links entered on the dossier, and the
                display names, team roles and verified badges of team members on the site. Anyone can view it without
                signing in, and search engines can index it.
              </Item>
              <Item term="Unlisted startups.">
                Only the startup&apos;s team can see its dossier, updates and roles.
              </Item>
              <Item term="Your profiles.">
                Private by default. Only you can read or edit your student, founder or investor profile and account details.
                Parts of it are shared only when you act: when you send an intro request, interest, a role application or an
                event application, or take part in cofounder matching, as described above. Founder details become public
                only when you add them to a listed startup&apos;s dossier.
              </Item>
              <Item term="Students visible to verified founders.">
                If you set your student profile to be visible to verified founders, Stanford-verified founders can see it,
                including your LinkedIn, GitHub and portfolio links, but never your resume, work authorization or email.
              </Item>
              <Item term="Resumes.">
                Stored in a private bucket and served through short-lived (60-second) links: to you, and to a
                startup&apos;s team only when you chose to share it with that startup.
              </Item>
              <Item term="Follows and investor notes.">
                Only you can see which startups you follow, and an investor&apos;s notes and pipeline stages are private to
                them. Founders never see who follows their startup or anyone&apos;s notes; the team sees only how many
                people follow it.
              </Item>
              <Item term="The verified badge.">
                Shown on dossiers, team lists, and the cards you send with intros and applications. The email address
                behind it is never shown.
              </Item>
            </ul>
            <p>
              The people who run the site for Stanford Founders Club can access stored data through Supabase to maintain
              the site.
            </p>
          </Section>

          <Section id="moderation">
            <ul className={LIST}>
              <Item term="Reports.">
                Signed-in people can report a startup, an update or an intro request, with a reason and an optional note.
                You can see your own reports; admins review them. The reported startup never sees who reported it.
              </Item>
              <Item term="Moderation.">
                Admins can dismiss a report, or hide a startup or an update. A hidden startup comes off the public site until
                admins restore it; a hidden update disappears for everyone but the startup&apos;s team.
              </Item>
              <Item term="Admins.">
                A small group of Stanford Founders Club organizers, added by the site owner. Besides events and moderation,
                admins approve investors, look up an account by its email to reset lost two-factor, and create draft
                dossiers for startups with a one-time link the founders use to claim them.
              </Item>
              <Item term="The audit log.">
                Admin actions are recorded: changes to events, applications, reviews and drafts, moderation decisions,
                investor approvals, account lookups, two-factor resets, exports and views of the report queue. Each entry keeps the admin&apos;s account id, the action, what it
                applied to and which fields changed (not their content). Entries stay even after the admin&apos;s account
                is deleted, so actions stay accountable.
              </Item>
            </ul>
          </Section>

          <Section id="cookies">
            <p>
              The site uses only the cookies Supabase Auth needs to sign you in and keep you signed in. They&apos;re set
              when you sign up, sign in, or reset your password, and session cookies are removed when you sign out.
            </p>
            <p>
              Your browser&apos;s session storage, which lasts only for the current visit and isn&apos;t sent to the site,
              holds your choice from the sun and moon button in the header and, right after you sign up, the email address
              shown on the &ldquo;Check your email&rdquo; page so you can resend the link.
            </p>
          </Section>

          <Section id="providers">
            <ul className={LIST}>
              <Item term="Supabase">
                runs the database, sign-in, logo storage and private resume storage.
              </Item>
              <Item term="Vercel">hosts the website.</Item>
              <Item term="Resend">
                delivers notification, digest and verification emails, only when the site has switched email on.
              </Item>
            </ul>
            <p>
              Like most services, they keep technical logs, such as the time, the page requested and the IP address, or for
              Resend the delivery record of each email, to run and protect their services.
            </p>
          </Section>

          <Section id="delete">
            <ul className={LIST}>
              <Item term="Updates, roles, logo, and startup.">
                Your startup&apos;s team can delete updates and roles and remove the logo from the{" "}
                <Link href="/dashboard" className={LINK}>
                  dashboard
                </Link>
                , and the owner can delete the whole startup. Deleting a startup also deletes its logo, updates, roles and
                the applications and requests sent to it, and removes it from everyone&apos;s follows. To take a startup
                off the public site without deleting it, make it unlisted. Content hidden by moderators can&apos;t be
                deleted by the team, so the reports about it stay intact.
              </Item>
              <Item term="Your resume.">
                Students can replace or remove their PDF resume at any time in{" "}
                <Link href="/dashboard/profile" className={LINK}>
                  Profile
                </Link>
                . Removing it deletes the file from private storage and clears its stored details, and startups you shared
                it with can no longer open it.
              </Item>
              <Item term="Your profile, roles and email address.">
                Edit or clear optional profile fields in{" "}
                <Link href="/dashboard/profile" className={LINK}>
                  Profile
                </Link>
                . Change your display name and roles, notification choices, or remove a secondary Stanford address (and the
                badge it earned) in{" "}
                <Link href="/dashboard/account" className={LINK}>
                  Settings
                </Link>
                .
              </Item>
              <Item term="Follows and matching.">
                Unfollow a startup on its dossier or under Following (its note goes with it), and leave cofounder matching
                by turning it off in your profile.
              </Item>
              <Item term="Your account.">
                Delete your account yourself at the end of{" "}
                <Link href="/dashboard/account" className={LINK}>
                  Settings
                </Link>
                , confirming with your email address. If you own a startup that has teammates, first hand it to one of them
                on the Team tab or delete it. Deleting your account removes your resume file, your profiles, secondary
                address, follows and notes, intro requests, role and event applications, matching answers, notifications, reports, waiting
                emails, and your place on a team; a startup you run alone is deleted with its logo, updates and roles. It
                takes effect right away and can&apos;t be undone.
              </Item>
              <Item term="What stays with a team.">
                When a teammate deletes their account, the startup keeps what belongs to it: updates they posted (no author
                is ever shown), its event applications (handed to a teammate, without the leaver&apos;s name), and contact
                details for accepted intros and contacted applicants, which then point to the startup&apos;s owner.
                Admin audit log entries also stay.
              </Item>
            </ul>
          </Section>

          <Section id="questions">
            <p>
              The site is run by Stanford Founders Club. For questions about your data or this page, or to request
              deletion of an account you can&apos;t sign in to, reach out to the club organizers through Stanford Founders
              Club.
            </p>
          </Section>
        </article>
      </div>
    </MastheadPage>
  );
}
