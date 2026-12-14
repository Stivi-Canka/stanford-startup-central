import { Check, Mail } from "lucide-react";
import Link from "next/link";
import { PaperTag } from "@/components/paper/marks";
import { RelativeTime } from "@/components/paper/relative-time";
import { LINK, META } from "@/components/paper/tokens";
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
          {intro.startup ? (
            <Link href={startupHref(intro.startup.slug)} className={cn(LINK, "font-semibold")}>
              {name}
            </Link>
          ) : (
            <span className="font-semibold">{name}</span>
          )}
          <p className={cn(META, "mt-1 flex flex-wrap gap-x-2")}>
            <span>{what}</span>
            <RelativeTime date={intro.createdAt} prefix="Sent" />
          </p>
        </div>
        <PaperTag tone={intro.status === "accepted" ? "ok" : intro.status === "declined" ? "muted" : "default"}>
          {introStatusLabel(intro.status)}
        </PaperTag>
      </div>
      {intro.note && <p className="mt-2 whitespace-pre-line text-sm leading-5 text-ink-2">{intro.note}</p>}
      {intro.status === "accepted" && (
        <p className="mt-3 flex flex-wrap items-center gap-1.5 rounded-paper bg-paper-wash p-3 text-sm leading-5">
          <Check aria-hidden="true" className="size-4 text-ok" strokeWidth={1.5} />
          <strong className="font-semibold">Intro accepted.</strong>
          {intro.contact ? (
            <>
              Write to the team at
              <a href={`mailto:${intro.contact}`} className={cn(LINK, "inline-flex items-center gap-1")}>
                <Mail aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
                {intro.contact}
              </a>
            </>
          ) : (
            "The team has your email."
          )}
        </p>
      )}
      {intro.status === "declined" && (
        <p className="mt-2 text-sm leading-5 text-ink-2">The team said not now. You can keep following their updates.</p>
      )}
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
