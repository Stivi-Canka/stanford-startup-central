import Link from "next/link";
import { Fragment } from "react";
import { FOCUS, LABEL, LINK, SMALL } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";

/** One private detail a student can share with a team. */
export type ShareItem = {
  /** Whether the profile has it. */
  has: boolean;
  label: string;
  /** Its value, when the label alone doesn't say what is shared. */
  detail?: string | null;
  /** How the "add your" line names it, and its place in the profile editor. */
  name: string;
  anchor: string;
  checked: boolean;
  set: (checked: boolean) => void;
};

/**
 * What to share with a team, in the Apply and I'm interested forms. Only what
 * the profile has is offered (each off by default); one line links to whatever
 * it lacks, so nobody meets a disabled box with no way forward.
 */
export function ShareFields({ items, profileHref }: { items: readonly ShareItem[]; profileHref: string }) {
  const shareable = items.filter((item) => item.has);
  const missing = items.filter((item) => !item.has);
  return (
    <>
      {shareable.length > 0 && (
        <fieldset className="space-y-3">
          <legend className={cn(LABEL, "mb-2")}>Share with the team</legend>
          {shareable.map((item) => (
            <label key={item.label} className="flex items-start gap-3 text-sm leading-5 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:items-center">
              <input
                type="checkbox"
                name={`share_${item.anchor}`}
                className={cn("size-4 shrink-0 [@media(pointer:fine)]:mt-0.5 accent-[var(--ink)]", FOCUS)}
                checked={item.checked}
                onChange={(e) => item.set(e.target.checked)}
              />
              <span>
                {item.label}
                {item.detail && <span className="block text-ink-3">{item.detail}</span>}
              </span>
            </label>
          ))}
        </fieldset>
      )}
      {missing.length > 0 && (
        <p className={cn(SMALL, "text-ink-2")}>
          {shareable.length > 0 ? "You can also add your " : "Stand out: add your "}
          {missing.map((item, i) => (
            <Fragment key={item.anchor}>
              {i > 0 && (i === missing.length - 1 ? " or " : ", ")}
              <Link href={`${profileHref}#${item.anchor}`} className={LINK}>
                {item.name}
              </Link>
            </Fragment>
          ))}
          .
        </p>
      )}
    </>
  );
}
