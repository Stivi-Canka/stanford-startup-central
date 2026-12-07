import { Reveal } from "@/components/home/reveal";
import { PageShell } from "@/components/page-shell";
import { SKY_AVOID, SKY_CARD, SKY_LABEL, SKY_LINK } from "@/components/page-sky/styles";
import { Button } from "@/components/ui/button";
import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "For investors | Stanford Startup Central",
  description:
    "Browse startups from the Stanford Founders Club community, and sign up for a weekly email of new ones (coming soon).",
};

const LINK = SKY_LINK;

const LABEL = SKY_LABEL;

const CONTAINER = "mx-auto w-full max-w-6xl px-5 sm:px-8";

const FEATURES = [
  {
    title: "A weekly email of new startups",
    body: "Once a week, a short email with the startups that joined since the last one, each linking to its profile.",
  },
  {
    title: "Private follows",
    body: "Follow the startups you want to keep an eye on. Founders can't see who follows them.",
  },
  {
    title: "Intros the founder approves",
    body: "Ask to be introduced, and the intro happens only if the founder says yes.",
  },
];

const STEPS = [
  { title: "Sign up", body: "Create an account with your email.", soon: false },
  { title: "Browse startups", body: "See the startups on the site and what each one is building.", soon: false },
  { title: "Get the weekly email", body: "New startups in your inbox once a week.", soon: true },
];

// Placeholder answers: replace them with real ones before launch.
const FAQ = [
  {
    q: "Who can join as an investor?",
    a: "Placeholder: who can sign up as an investor, and whether accounts are reviewed, will be described here.",
  },
  {
    q: "What will the weekly email contain?",
    a: "Placeholder: what each weekly email includes, and how to change or stop it, will be described here.",
  },
  {
    q: "Can founders see that I follow them?",
    a: "Placeholder: how private follows work, and what founders can and can't see, will be described here.",
  },
  {
    q: "How do intros work?",
    a: "Placeholder: how to ask for an intro, and how founders approve or decline it, will be described here.",
  },
];

export default function InvestorsPage() {
  return (
    <PageShell palms>
      <main className="flex flex-col pb-20">
        {/* High on the page, over the sky, so it stays readable in both night and golden hour. */}
        <section aria-labelledby="investors-heading" className={`${CONTAINER} pb-24 pt-16 sm:pb-32 sm:pt-24`}>
          <div className={`${SKY_AVOID} max-w-2xl`}>
            <p className={LABEL}>For investors</p>
            <h1 id="investors-heading" className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
              Meet Stanford startups early.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-zinc-200">
              Founders from the Stanford Founders Club community keep a profile here of what they&apos;re building.
              Browse them today, and soon follow the ones you like and hear about new ones each week.
            </p>
          </div>
        </section>

        <section aria-labelledby="what-you-get" className={`${CONTAINER} pb-16`}>
          <Reveal>
            <h2 id="what-you-get" className={`${SKY_AVOID} w-fit ${LABEL}`}>
              What you get
            </h2>
            <ul className="mt-4 grid gap-5 md:grid-cols-3">
              {FEATURES.map((feature) => (
                <li key={feature.title} className={`${SKY_CARD} flex flex-col p-6`}>
                  <ComingSoon />
                  <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-zinc-300">{feature.body}</p>
                </li>
              ))}
            </ul>
          </Reveal>
        </section>

        <section aria-labelledby="how-it-works" className={`${CONTAINER} pb-16`}>
          <Reveal>
            <h2 id="how-it-works" className={`${SKY_AVOID} w-fit ${LABEL}`}>
              How it works
            </h2>
            <ol className={`${SKY_CARD} mt-4 grid gap-6 p-6 sm:p-8 md:grid-cols-3`}>
              {STEPS.map((step, i) => (
                <li key={step.title} className="flex gap-4">
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-amber-200/40 text-sm font-semibold text-amber-100"
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-semibold">
                      {step.title}
                      {step.soon && <span className="ml-2 text-sm font-normal text-zinc-400">(coming soon)</span>}
                    </h3>
                    <p className="mt-1 text-zinc-300">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>
        </section>

        <section aria-labelledby="get-started" className={`${CONTAINER} pb-16`}>
          <Reveal>
            <div className={`${SKY_CARD} flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-center md:justify-between`}>
              <div className="max-w-xl">
                <h2 id="get-started" className="text-2xl font-semibold tracking-tight">
                  Be first to get the weekly email
                </h2>
                <p className="mt-2 text-sm text-zinc-300">
                  The weekly email is coming soon and isn&apos;t sending yet. Signing up now is how to get it first.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
                <Button asChild size="lg" className="focus-visible:ring-2 focus-visible:ring-amber-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070a12]">
                  <Link href="/auth/sign-up">Sign up for the weekly email</Link>
                </Button>
                <Link href="/startups" className={`text-sm ${LINK}`}>
                  Browse startups →
                </Link>
              </div>
            </div>
          </Reveal>
        </section>

        <section aria-labelledby="faq" className={CONTAINER}>
          <Reveal>
            <h2 id="faq" className={`${SKY_AVOID} w-fit ${LABEL}`}>
              Questions
            </h2>
            <div className={`${SKY_CARD} mt-4 max-w-3xl divide-y divide-white/10`}>
              {FAQ.map((item) => (
                <details key={item.q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 font-medium hover:text-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-200 sm:px-6 [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <ChevronDown
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-zinc-400 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                    />
                  </summary>
                  <p className="px-5 pb-5 text-zinc-300 sm:px-6">{item.a}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </section>
      </main>
    </PageShell>
  );
}

function ComingSoon() {
  return (
    <span className="w-fit rounded-full border border-amber-200/30 px-2.5 py-0.5 text-xs text-amber-100/90">
      Coming soon.
    </span>
  );
}
