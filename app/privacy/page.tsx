import type { Metadata } from "next";
import Link from "next/link";
import { MastheadPage } from "@/components/masthead-page";
import { BODY, FOCUS, GRID_12, H2, LEDE, LINK, TOUCH_LINK } from "@/components/paper/tokens";
import { PRIVACY_LAST_UPDATED } from "@/lib/seo";
import { DISCLAIMER } from "@/lib/site";
import { cn } from "@/lib/utils";

// Plain-language privacy page on the Masthead layout (DESIGN.md §2.2).
// Written from what the code and database actually do (supabase/migrations/,
// lib/sky-time.ts, app/actions/resumes.ts). Kept marked as a draft until
// approved by the site owner; PRIVACY_LAST_UPDATED (lib/seo.ts) sets the date
// here and in the sitemap.

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Stanford Startup Central stores, who can see it, and how to delete it.",
  alternates: { canonical: "/privacy" },
};

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "2026-12-12" -> "December 12, 2026", without reading the clock or the locale. */
function longDate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

/** A placeholder the site owner must fill in, marked so it can't be mistaken for real details. */
function Placeholder({ children }: { children: React.ReactNode }) {
  return (
    <span className="whitespace-nowrap rounded-paper border border-dashed border-field bg-paper-wash px-1.5 py-0.5 font-mono text-[0.85em] text-ink">
      {children}
    </span>
  );
}

const TOPICS = {
  stored: "What the site stores",
  why: "Why we collect it",
  visibility: "Who can see what",
  cookies: "Cookies and browser storage",
  hosting: "Where it's hosted",
  delete: "Deleting your data",
  questions: "Questions",
} as const;

function PrivacyIndex() {
  return (
    <ul className="divide-y divide-rule border-y border-rule">
      {Object.entries(TOPICS).map(([id, label]) => (
        <li key={id}>
          <a href={`#${id}`} className={cn(FOCUS, TOUCH_LINK, "block w-full py-3 text-[15px] font-medium hover:underline hover:decoration-gold-ink hover:underline-offset-4")}>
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

export default function PrivacyPage() {
  return (
    <MastheadPage
      title="Privacy"
      context={
        <>
          Draft, last updated <time dateTime={PRIVACY_LAST_UPDATED}>{longDate(PRIVACY_LAST_UPDATED)}</time>
        </>
      }
    >
      <div className={cn(GRID_12, "items-start")}>
        <nav aria-label="Privacy sections" className="col-span-full lg:sticky lg:top-8 lg:col-span-4 lg:col-start-9 lg:row-start-1">
          <details className="lg:hidden">
            <summary className={cn(FOCUS, "min-h-11 cursor-pointer py-2 font-semibold")}>On this page</summary>
            <PrivacyIndex />
          </details>
          <div className="hidden lg:block">
            <h2 className={cn(H2, "mb-4")}>On this page</h2>
            <PrivacyIndex />
          </div>
        </nav>
        <article className={cn(BODY, "col-span-full min-w-0 max-w-[66ch] lg:col-span-8 lg:col-start-1 lg:row-start-1")}>
          <p
            role="note"
            className="!max-w-none rounded-paper border border-dashed border-rule-strong bg-paper-board px-4 py-3 text-sm leading-5 text-ink-2"
          >
            <strong className="font-semibold text-ink">Draft: under review by the site owner.</strong> This page describes
            how the site works today and isn&apos;t final until the owner approves it.
          </p>

          <p className={cn(LEDE, "mt-8")}>
            {DISCLAIMER} This page explains what the site stores about you, who can see it, and how to remove it.
          </p>

          <Section id="stored">
            <ul className={LIST}>
              <Item term="Your account.">
                Your email address and password, handled by Supabase Auth. The password is stored only as a hash, so no
                one can read it.
              </Item>
              <Item term="Your profile.">
                Your account type (student, founder, or investor), display name, and the profile details you fill in for
                your role:
                <ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-ink-3">
                  <li>
                    <strong className="font-semibold text-ink">Students:</strong> Stanford affiliation, major or field of
                    study, LinkedIn profile URL, opportunities you&apos;re looking for, preferred industries, areas of
                    expertise or interest, and who you&apos;re looking to connect with.
                  </li>
                  <li>
                    <strong className="font-semibold text-ink">Founders:</strong> Stanford affiliation, current role,
                    LinkedIn profile URL, and personal website URL.
                  </li>
                  <li>
                    <strong className="font-semibold text-ink">Investors:</strong> investor type, firm or organization
                    name, position or title, Stanford affiliation, industry focus, firm description, LinkedIn profile URL,
                    and firm website URL.
                  </li>
                </ul>
                <span className="mt-2 block">
                  If you switch account types in Settings, we keep your saved answers for each type so you don&apos;t lose
                  them if you switch back.
                </span>
              </Item>
              <Item term="Student resumes.">
                If you upload a resume as a student, we store the PDF file (up to 5 MB) in a private storage bucket along
                with its original filename and upload time.
              </Item>
              <Item term="If you list a startup.">
                Its dossier: name, one-line pitch, description, website, optional demo link, stage, industries, location,
                year founded, team size, whether you&apos;re raising, who you&apos;re looking to connect with, and each
                founder&apos;s name, role, Stanford affiliation, and optional LinkedIn URL. Also its logo, if you upload
                one, and the progress updates you post. Add other founders and their links only with their permission.
              </Item>
              <Item term="If you follow startups.">
                For students and investors: which startups you follow, and when you started following each.
              </Item>
            </ul>
          </Section>

          <Section id="why">
            <p>
              To sign you in, guide onboarding, and show the right dashboard for your account type; to publish the
              startups that founders choose to list; to let students and investors follow startups and read their updates;
              and to store your profile and resume for your own use. Supabase Auth also uses your email address to send
              sign-up confirmation and password reset emails.
            </p>
          </Section>

          <Section id="visibility">
            <ul className={LIST}>
              <Item term="Listed startups and dossier founder details.">
                A listed startup&apos;s dossier — including its description, website and demo links, logo, updates, and
                the founders&apos; names, roles, affiliations, and LinkedIn links entered on the dossier — is public.
                Anyone can view it without signing in, and search engines can index it.
              </Item>
              <Item term="Unlisted startups.">
                Only the founder who owns the startup can see its dossier and updates.
              </Item>
              <Item term="Student, investor, and personal founder profiles.">
                Private to you. Only you can read or edit your student, investor, or personal founder profile (including
                your LinkedIn URL, website links, preferences, and account details). Founder details become public only
                when you explicitly add them to a listed startup&apos;s dossier.
              </Item>
              <Item term="Resumes.">
                Private and owner-only. Uploaded PDF resumes are stored in a private bucket with owner-only access rules,
                are never publicly listed, and are served only to you through short-lived (60-second) signed URLs.
              </Item>
              <Item term="Follows.">
                Only you can see which startups you follow. Founders never see who follows their startup.
              </Item>
            </ul>
            <p>
              The people who run the site for Stanford Founders Club can access stored data through Supabase to maintain
              the site.
            </p>
          </Section>

          <Section id="cookies">
            <p>
              The site uses only the cookies Supabase Auth needs to sign you in and keep you signed in. They&apos;re set
              when you sign up, sign in, or reset your password, and session cookies are removed when you sign out.
            </p>
            <p>
              The sun and moon button in the header saves your choice of day or night in your browser&apos;s session
              storage, for the current visit only. It isn&apos;t sent to the site.
            </p>
          </Section>

          <Section id="hosting">
            <p>
              The database, sign-in, logo storage, and private resume storage run on Supabase. The website runs on Vercel.
              Like most hosts, both keep technical logs of requests, such as the time, the page requested, and the IP
              address, to run and protect their services.
            </p>
          </Section>

          <Section id="delete">
            <ul className={LIST}>
              <Item term="Updates, logo, and startup.">
                Founders can delete any update, remove the logo, or delete the whole startup from the{" "}
                <Link href="/dashboard" className={LINK}>
                  dashboard
                </Link>
                . Deleting a startup also deletes its logo and updates, and removes it from everyone&apos;s follows. To
                take a startup off the public site without deleting it, make it unlisted.
              </Item>
              <Item term="Your resume.">
                Students can replace or remove their PDF resume at any time in{" "}
                <Link href="/dashboard/profile" className={LINK}>
                  Profile
                </Link>
                . Removing it deletes the file from private storage and clears its stored metadata.
              </Item>
              <Item term="Your profile and settings.">
                Edit or clear optional profile fields (including LinkedIn and website links) in{" "}
                <Link href="/dashboard/profile" className={LINK}>
                  Profile
                </Link>
                , or change your display name or account type in{" "}
                <Link href="/dashboard/account" className={LINK}>
                  Settings
                </Link>
                .
              </Item>
              <Item term="Follows.">Unfollow a startup on its dossier, or under Following in your dashboard.</Item>
              <Item term="Your account.">
                Delete your account yourself at the end of{" "}
                <Link href="/dashboard/account" className={LINK}>
                  Settings
                </Link>
                , confirming with your email address. This first deletes your resume file and your startup&apos;s logo
                files from storage, then the account itself, which removes your profiles, your startup and its updates,
                and your follows. It takes effect right away and can&apos;t be undone.
              </Item>
            </ul>
          </Section>

          <Section id="questions">
            <p>
              Questions about your data or this page: <Placeholder>[contact address to be added]</Placeholder>.
            </p>
          </Section>
        </article>
      </div>
    </MastheadPage>
  );
}
