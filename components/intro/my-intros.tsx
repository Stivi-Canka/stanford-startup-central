import { Mail } from "lucide-react";
import Link from "next/link";
import { StatusTag } from "@/components/paper/marks";
import { RelativeTime } from "@/components/paper/relative-time";
import { LABEL, LINK, META } from "@/components/paper/tokens";
import { interestLabel, introStatusLabel } from "@/lib/intros";
import { startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";
import type { MyIntro } from "./my-intros-data";

function IntroRow({ intro }: { intro: MyIntro }) {
  const name = intro.startup?.name.trim() || "A startup";
  const what = intro.kind === "intro" ? "Intro request" : `Interest: ${interestLabel(intro.interest) ?? "the team"}`;

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          {/* Laid out like the event application rows beside it on the same tab. */}
          <p className="font-semibold leading-5 [overflow-wrap:anywhere]">
            {intro.startup ? (
              <Link href={startupHref(intro.startup.slug)} className={LINK}>
                {name}
              </Link>
            ) : (
              name
            )}
          </p>
          <p className={cn(META, "mt-1")}>
            {what} · <RelativeTime date={intro.createdAt} />
          </p>
        </div>
        <StatusTag tone={intro.status === "accepted" ? "ok" : intro.status === "declined" ? "muted" : "default"}>
          {introStatusLabel(intro.status)}
        </StatusTag>
      </div>
      {intro.note && <p className="mt-2 whitespace-pre-line text-sm leading-5 text-ink-2 [overflow-wrap:anywhere]">{intro.note}</p>}
      {/* The status tag already says Accepted or Not now; the row adds only the contact. */}
      {intro.status === "accepted" &&
        (intro.contact ? (
          <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm leading-5">
            <span className={LABEL}>Contact</span>
            <a
              href={`mailto:${intro.contact}`}
              className={cn(LINK, "inline-flex min-w-0 items-center gap-1 [overflow-wrap:anywhere]")}
            >
              <Mail aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
              {intro.contact}
            </a>
          </p>
        ) : (
          <p className="mt-2 text-sm leading-5 text-ink-2">The team has your email.</p>
        ))}
    </li>
  );
}

export function MyIntros({ intros }: { intros: MyIntro[] }) {
  return (
    <ul className="divide-y divide-rule border-y border-rule">
      {intros.map((intro) => (
        <IntroRow key={intro.id} intro={intro} />
      ))}
    </ul>
  );
}
