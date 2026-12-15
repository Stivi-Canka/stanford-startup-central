import { Check, Mail } from "lucide-react";
import Link from "next/link";
import { PaperTag } from "@/components/paper/marks";
import { RelativeTime } from "@/components/paper/relative-time";
import { H3, LINK, META } from "@/components/paper/tokens";
import { applicantStatusLabel } from "@/lib/roles";
import { startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { loadMyApplications, type MyApplication } from "./my-applications-data";

// The student's own role applications on the Opportunities tab (rendered inside
// its <Suspense>): newest first, with the status they can see (Sent, Contacted
// or Not a fit) and, once contacted, the email of the teammate who reached out.

function ApplicationRow({ application }: { application: MyApplication }) {
  const a = application;
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-5 [overflow-wrap:anywhere]">{a.roleTitle}</p>
          <p className="mt-0.5 text-sm leading-5 text-ink-2">
            {a.slug ? (
              <Link href={startupHref(a.slug)} className={cn(LINK, "font-medium")}>
                {a.startupName}
              </Link>
            ) : (
              a.startupName
            )}
          </p>
          <p className={cn(META, "mt-1")}>
            <RelativeTime date={a.createdAt} prefix="Sent" />
          </p>
        </div>
        <PaperTag tone={a.status === "contacted" ? "ok" : a.status === "not_a_fit" ? "muted" : "default"}>
          {applicantStatusLabel(a.status)}
        </PaperTag>
      </div>
      {a.note && <p className="mt-2 whitespace-pre-line text-sm leading-5 text-ink-2 [overflow-wrap:anywhere]">{a.note}</p>}
      {a.status === "contacted" && (
        <p className="mt-3 flex flex-wrap items-center gap-1.5 rounded-paper bg-paper-wash p-3 text-sm leading-5">
          <Check aria-hidden="true" className="size-4 text-ok" strokeWidth={1.5} />
          <strong className="font-semibold">The team contacted you.</strong>
          {a.contact ? (
            <>
              Write to them at
              <a href={`mailto:${a.contact}`} className={cn(LINK, "inline-flex items-center gap-1 [overflow-wrap:anywhere]")}>
                <Mail aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
                {a.contact}
              </a>
            </>
          ) : (
            "They have your email."
          )}
        </p>
      )}
      {a.status === "not_a_fit" && (
        <p className="mt-2 text-sm leading-5 text-ink-2">
          The team went another way this time. Thanks for applying, and keep an eye out for their next role.
        </p>
      )}
    </li>
  );
}

/** The viewer's role applications, or null when there are none. */
export async function MyApplications({ viewerId }: { viewerId: string }) {
  const result = await loadMyApplications(viewerId);
  if (result.status === "error") {
    return (
      <section aria-labelledby="my-applications-title">
        <h2 id="my-applications-title" className={H3}>
          Your applications
        </h2>
        <p role="alert" className="mt-2 text-[15px] leading-[22px] text-ink-2">
          Couldn&apos;t load your applications. Reload the page to try again.
        </p>
      </section>
    );
  }
  if (result.applications.length === 0) return null;
  return (
    <section aria-labelledby="my-applications-title">
      <h2 id="my-applications-title" className={H3}>
        Your applications
      </h2>
      <ul className="mt-3 divide-y divide-rule border-y border-rule">
        {result.applications.map((a) => (
          <ApplicationRow key={a.id} application={a} />
        ))}
      </ul>
    </section>
  );
}
