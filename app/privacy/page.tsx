import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { BODY, H1, H2, LEDE, LINK, META, PAGE } from "@/components/paper/tokens";
import { PRIVACY_LAST_UPDATED } from "@/lib/seo";
import { DISCLAIMER } from "@/lib/site";
import { cn } from "@/lib/utils";

// A plain-language privacy page, a document on the Print (DESIGN.md §1): one
// white sheet on paper. Written from what the code and the database
// actually do (supabase/migrations/, lib/sky-time.ts). It's a draft until the
// site owner approves it: keep the draft note until then, and update it with
// any change to what's stored or who can see it. PRIVACY_LAST_UPDATED (lib/seo.ts)
// sets the date here and in the sitemap.

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Stanford Startup Central stores, who can see it, and how to delete it.",
  alternates: { canonical: "/privacy" },
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "2026-12-08" -> "December 8, 2026", without reading the clock or the locale. */
function longDate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

/** A placeholder the site owner must fill in, marked so it can't be mistaken for real details. */
function Placeholder({ children }: { children: React.ReactNode }) {
  return (
    <span className="whitespace-nowrap rounded-[2px] border border-dashed border-field bg-paper-wash px-1.5 py-0.5 font-mono text-[0.85em] text-ink">
      {children}
    </span>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-12">
      <h2 id={id} className={H2}>
        {title}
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
    <PageShell edition="print">
      <main className={cn(PAGE, "flex flex-1 justify-center py-10 sm:py-16")}>
        <article
          className={cn(
            BODY,
            "w-full max-w-[760px] rounded-[2px] bg-paper-sheet px-6 py-10 shadow-sheet sm:px-12 sm:py-14 lg:px-16 [&_p]:max-w-[66ch] [&_ul]:max-w-[66ch]",
          )}
        >
          <p role="note" className="!max-w-none rounded-[2px] border border-dashed border-rule-strong bg-paper-board px-4 py-3 text-sm leading-5 text-ink-2">
            <strong className="font-semibold text-ink">Draft: under review by the site owner.</strong> This page describes how the
            site works today and isn&apos;t final until the owner approves it.
          </p>

          <h1 className={cn(H1, "mt-10")}>Privacy</h1>
          <p className={cn(META, "mt-3")}>
            Last updated <time dateTime={PRIVACY_LAST_UPDATED}>{longDate(PRIVACY_LAST_UPDATED)}</time>
          </p>
          <p className={cn(LEDE, "mt-6")}>
            {DISCLAIMER} This page explains what the site stores about you, who can see it, and how to remove it.
          </p>

          <Section id="stored" title="What the site stores">
            <ul className={LIST}>
              <Item term="Your account.">
                Your email address and password, handled by Supabase Auth. The password is stored only as a hash, so
                no one can read it.
              </Item>
              <Item term="Your profile.">
                Your account type (founder or investor) and, if you add one, a display name.
              </Item>
              <Item term="If you list a startup.">
                Its profile: name, one-liner, website, stage, sectors, location, year founded, team size, whether
                you&apos;re raising, and the founders&apos; names and Stanford programs you enter. Also its logo, if
                you upload one, and the updates you post. Add other founders only with their permission.
              </Item>
              <Item term="If you follow startups.">Which startups you follow, and when you started following each.</Item>
            </ul>
          </Section>

          <Section id="why" title="Why">
            <p>
              To sign you in and show you the right dashboard, to publish the startups that founders choose to list,
              and to show investors the updates from the startups they follow. Supabase Auth also uses your email
              address to send sign-up confirmation and password reset emails.
            </p>
          </Section>

          <Section id="visibility" title="Who can see what">
            <ul className={LIST}>
              <Item term="Listed startups.">
                The profile, logo and updates are public. Anyone can see them without signing in, and search engines
                can list them.
              </Item>
              <Item term="Unlisted startups.">
                Only the founder who owns the startup can see its profile and updates.
              </Item>
              <Item term="Follows.">
                Only you can see which startups you follow. Founders never see who follows their startup.
              </Item>
              <Item term="Your account and profile.">
                Your email address, account type and display name are shown only to you.
              </Item>
            </ul>
            <p>
              The people who run the site for Stanford Founders Club can access the stored data through Supabase to
              maintain the site.
            </p>
          </Section>

          <Section id="cookies" title="Cookies and browser storage">
            <p>
              The site uses only the cookies Supabase Auth needs to sign you in and keep you signed in. They&apos;re
              set when you sign up, sign in or reset your password, and the session cookies are removed when you sign
              out.
            </p>
            <p>
              The sun and moon button in the header saves your choice of day or night in your browser&apos;s session
              storage, for the current visit only. It isn&apos;t sent to the site.
            </p>
          </Section>

          <Section id="hosting" title="Where it's hosted">
            <p>
              The database, sign-in and logo storage run on Supabase. The website runs on Vercel. Like most hosts,
              both keep technical logs of requests, such as the time, the page requested and the IP address, to run
              and protect their services.
            </p>
          </Section>

          <Section id="delete" title="Deleting your data">
            <ul className={LIST}>
              <Item term="Updates, logo and startup.">
                Founders can delete any update, remove the logo, or delete the whole startup from the{" "}
                <Link href="/dashboard" className={LINK}>
                  dashboard
                </Link>
                . Deleting a startup also deletes its logo and updates, and removes it from everyone&apos;s follows. To take a
                startup off the public site without deleting it, make it unlisted.
              </Item>
              <Item term="Follows.">Unfollow a startup on its page, or under Following in your dashboard.</Item>
              <Item term="Your profile.">
                Change your display name or account type in{" "}
                <Link href="/dashboard/account" className={LINK}>
                  Settings
                </Link>
                .
              </Item>
              <Item term="Your account.">
                To delete your account, contact the Stanford Founders Club team at{" "}
                <Placeholder>[contact address to be added]</Placeholder>. Deleting an account also deletes its profile,
                startup, updates and follows.
              </Item>
            </ul>
          </Section>

          <Section id="questions" title="Questions">
            <p>
              Questions about your data or this page: <Placeholder>[contact address to be added]</Placeholder>.
            </p>
          </Section>
        </article>
      </main>
    </PageShell>
  );
}
