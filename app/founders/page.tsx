import { Reveal } from "@/components/home/reveal";
import { SKY_AVOID, SKY_CARD, SKY_LABEL, SKY_LINK } from "@/components/page-sky/styles";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "For founders | Stanford Startup Central",
  description:
    "Keep one profile of your startup, all year: a home for startups from the Stanford Founders Club community that investors can follow.",
};

const LINK = SKY_LINK;

const LABEL = SKY_LABEL;

const SECTION = "mx-auto w-full max-w-6xl px-5 pb-20 sm:px-8";

const BENEFITS = [
  {
    title: "A profile investors can follow",
    body: "One page for what you're building, your stage and your team. Investors will be able to follow it and see when it changes.",
  },
  {
    title: "Early access to opportunities",
    body: "Be among the first to hear about events, programs and other openings shared with the Stanford Founders Club community.",
  },
  {
    title: "One profile, also your Demo Day application",
    body: "When Demo Day applications open, you'll apply with the profile you already keep, instead of filling in a separate form.",
  },
];

const STEPS = [
  {
    title: "Sign up",
    body: "Create an account with your email address.",
    link: { href: "/auth/sign-up?role=founder", label: "Sign up as a founder" },
  },
  {
    title: "Add your startup",
    body: "Start with a name and a one-line description. You can add more detail whenever you like.",
    link: { href: "/startups/new", label: "Add your startup" },
  },
  {
    title: "Keep it updated",
    body: "When your stage, team or plans change, update your profile so it stays a fair picture of where you are.",
  },
];

// PLACEHOLDER ANSWERS: replace these with the real answers before launch. Each
// one starts with "Placeholder:" on the page so nobody mistakes it for policy.
const FAQ = [
  {
    question: "Who can add a startup?",
    answer: "Placeholder: who is eligible to list a startup will be written here.",
  },
  {
    question: "Who can see my profile?",
    answer: "Placeholder: what's public, what's visible only to signed-in investors, and what stays private will be explained here.",
  },
  {
    question: "Does it cost anything?",
    answer: "Placeholder: the answer about fees will go here.",
  },
  {
    question: "How will the Demo Day application work?",
    answer: "Placeholder: how your profile becomes your Demo Day application, and when applications open, will be described here.",
  },
];

export default function FoundersPage() {
  return (
    <PageShell palms>
      <main className="flex flex-col">
        {/* High on the page, over the darkest part of the sky. */}
        <section aria-labelledby="founders-title" className="mx-auto w-full max-w-6xl px-5 pb-20 pt-16 sm:px-8 sm:pb-28 sm:pt-24">
          <div className={`${SKY_AVOID} max-w-2xl`}>
            <p className={LABEL}>For founders</p>
            <h1 id="founders-title" className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
              Give your startup a home, all year round.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-zinc-200">
              Keep one profile of what you&apos;re building on Startup Central, the year-round home for startups from
              the Stanford Founders Club community, built so investors can follow along.
            </p>
          </div>
        </section>

        <section aria-labelledby="what-you-get" className={SECTION}>
          <Reveal>
            <h2 id="what-you-get" className={`${SKY_AVOID} ${LABEL}`}>
              What you get
            </h2>
          </Reveal>
          <ul className="mt-4 grid gap-5 md:grid-cols-3">
            {BENEFITS.map((benefit, i) => (
              <li key={benefit.title}>
                <Reveal delay={i * 120} className="h-full">
                  <div className={`${SKY_CARD} flex h-full flex-col p-6`}>
                    <span className="self-start rounded-full border border-amber-200/30 px-2.5 py-0.5 text-xs text-amber-100/90">
                      Coming soon.
                    </span>
                    <h3 className="mt-4 text-lg font-semibold leading-snug">{benefit.title}</h3>
                    <p className="mt-2 text-zinc-300">{benefit.body}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="how-it-works" className={SECTION}>
          <Reveal>
            <h2 id="how-it-works" className={`${SKY_AVOID} ${LABEL}`}>
              How it works
            </h2>
          </Reveal>
          <ol className="mt-4 grid gap-5 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <Reveal delay={i * 120} className="h-full">
                  <div className={`${SKY_CARD} flex h-full flex-col p-6`}>
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-amber-200/40 text-sm font-semibold text-amber-100"
                    >
                      {i + 1}
                    </span>
                    <h3 className="mt-4 text-lg font-semibold">
                      <span className="sr-only">Step {i + 1}: </span>
                      {step.title}
                    </h3>
                    <p className="mt-2 text-zinc-300">{step.body}</p>
                    {step.link && (
                      <p className="mt-auto pt-5">
                        <Link href={step.link.href} className={`text-sm ${LINK}`}>
                          {step.link.label} →
                        </Link>
                      </p>
                    )}
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="get-started" className={SECTION}>
          <Reveal>
            <div className={`${SKY_CARD} flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-center md:justify-between`}>
              <div className="max-w-xl">
                <h2 id="get-started" className="text-2xl font-semibold tracking-tight">
                  Add your startup
                </h2>
                <p className="mt-2 text-zinc-300">
                  Start your profile now. If you don&apos;t have an account yet, you can make one on the way.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
                <Button
                  asChild
                  size="lg"
                  className="focus-visible:ring-2 focus-visible:ring-amber-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070a12]"
                >
                  <Link href="/startups/new">Add your startup</Link>
                </Button>
                <Link href="/startups" className={`text-sm ${LINK}`}>
                  Browse startups →
                </Link>
              </div>
            </div>
          </Reveal>
        </section>

        <section aria-labelledby="founder-faq" className={cn(SECTION, "pb-24")}>
          <Reveal>
            <h2 id="founder-faq" className={`${SKY_AVOID} ${LABEL}`}>
              Questions
            </h2>
            <div className={`${SKY_CARD} mt-4 divide-y divide-white/10 px-5 sm:px-6`}>
              {FAQ.map((item) => (
                <details key={item.question} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-md py-4 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <ChevronDown
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-zinc-400 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                    />
                  </summary>
                  <p className="max-w-3xl pb-5 text-zinc-300">{item.answer}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </section>
      </main>
    </PageShell>
  );
}
