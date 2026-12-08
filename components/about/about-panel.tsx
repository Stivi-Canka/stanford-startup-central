import Link from "next/link";
import { APP_BUTTON } from "@/components/app/ui";
import { buttonVariants } from "@/components/ui/button";
import { SITE_FOCUS } from "@/components/nav/styles";
import { DISCLAIMER, SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";
import { SignMark } from "./sign-mark";

export type AboutVariant = "marketing" | "app";

/** The panel's two actions: Browse startups (primary) and Add your startup (secondary). */
export const ABOUT_ACTION: Record<AboutVariant, { primary: string; secondary: string }> = {
  marketing: {
    primary: cn(buttonVariants({ variant: "default" }), "h-11 px-5 text-sm", SITE_FOCUS),
    secondary: cn(buttonVariants({ variant: "outline" }), "h-11 px-5 text-sm", SITE_FOCUS),
  },
  app: { primary: APP_BUTTON.primary, secondary: APP_BUTTON.secondary },
};

const TEXT: Record<AboutVariant, { heading: string; lead: string; term: string; desc: string; rule: string; fine: string }> = {
  marketing: {
    heading: "text-xl font-semibold leading-tight tracking-tight text-white",
    lead: "text-base leading-relaxed text-zinc-200",
    term: "text-sm font-medium text-site-stone",
    desc: "mt-1 text-sm leading-relaxed text-zinc-300",
    rule: "border-white/10",
    fine: "text-xs leading-relaxed text-zinc-400",
  },
  app: {
    heading: "text-xl font-semibold leading-tight tracking-tight text-app-text",
    lead: "text-base leading-relaxed text-app-text",
    term: "font-mono text-xs text-app-faint",
    desc: "mt-1 text-sm leading-relaxed text-app-muted",
    rule: "border-app-line",
    fine: "font-mono text-xs leading-relaxed text-app-faint",
  },
};

/**
 * What the site is, who it's for, the two actions and the disclaimer: the
 * About panel's content, shown in AboutDialog from the hero's sign, the hero's
 * About button and the phone menu. `addStartup` is the "Add your startup" link
 * (AddStartupLink, styled with ABOUT_ACTION[variant].secondary), resolved on
 * the server for signed-in visitors.
 */
export function AboutPanel({
  headingId,
  addStartup,
  variant = "marketing",
}: {
  headingId: string;
  addStartup: React.ReactNode;
  variant?: AboutVariant;
}) {
  const t = TEXT[variant];
  return (
    <div>
      <div className="flex items-start gap-4 pr-10">
        {variant === "marketing" && <SignMark variant="panel" className="mt-0.5 h-12 w-8 shrink-0" />}
        <div className="min-w-0">
          <h2 id={headingId} className={t.heading}>
            {SITE_NAME}
          </h2>
          <p className={cn("mt-2", t.lead)}>A year-round home for startups from the Stanford Founders Club community.</p>
        </div>
      </div>

      <dl className={cn("mt-5 space-y-4 border-t pt-5", t.rule)}>
        <div>
          <dt className={t.term}>For investors and anyone curious</dt>
          <dd className={t.desc}>Browse startups, follow the ones you want to track and read their updates in one feed.</dd>
        </div>
        <div>
          <dt className={t.term}>For founders</dt>
          <dd className={t.desc}>List your startup and post progress updates for the people who follow it.</dd>
        </div>
      </dl>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/startups" className={ABOUT_ACTION[variant].primary}>
          Browse startups
        </Link>
        {addStartup}
      </div>

      <p className={cn("mt-6", t.fine)}>{DISCLAIMER}</p>
    </div>
  );
}
