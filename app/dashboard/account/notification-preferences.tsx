"use client";

import Link from "next/link";
import { useState } from "react";
import { saveNotificationPreferences, type PreferencesState } from "@/app/actions/notifications";
import { submitWithoutReset, useServerForm } from "@/components/paper/form";
import { SaveRow } from "@/components/paper/save-row";
import { FOCUS, LINK, META, SMALL } from "@/components/paper/tokens";
import { useUnsavedChangesWarning } from "@/components/paper/use-unsaved-warning";
import { NOTIFICATION_GROUPS } from "@/lib/intros";
import { cn } from "@/lib/utils";

export type NotificationPreferences = {
  intros_in_app: boolean;
  updates_in_app: boolean;
  team_in_app: boolean;
  intros_email: boolean;
  updates_email: boolean;
  digest_email: boolean;
};

const DEFAULTS: NotificationPreferences = {
  intros_in_app: true,
  updates_in_app: true,
  team_in_app: true,
  intros_email: false,
  updates_email: false,
  digest_email: false,
};

type Key = keyof NotificationPreferences;

const ROW = "flex flex-wrap items-center gap-x-6 gap-y-1 py-3";
const ROW_TEXT = "min-w-0 flex-1 basis-56";
/** Two fixed columns (In app, then Email or "In app only"), so every row's boxes line up at any width. */
const CONTROLS = "grid shrink-0 grid-cols-[5.5rem_5.5rem] gap-x-3";

/**
 * In-app and email toggles per kind of notification (team news is in app
 * only). Native checkboxes in a plain form, so it saves without JavaScript.
 * With email off for this site (the flag, or no worker secret yet) the
 * Email boxes are disabled and keep their saved values (each disabled box
 * posts its saved value as a hidden field, and with the flag off
 * saveNotificationPreferences leaves the email columns alone).
 */
export function NotificationPreferencesForm({
  initial,
  emailOn = false,
}: {
  initial: NotificationPreferences | null;
  /** Whether email is switched on for this site. */
  emailOn?: boolean;
}) {
  const start = initial ?? DEFAULTS;
  const [values, setValues] = useState<NotificationPreferences>(start);
  const [saved, setSaved] = useState<NotificationPreferences>(start);
  const [state, formAction, pending] = useServerForm<PreferencesState>(
    async (prev, formData) => {
      const result = await saveNotificationPreferences(prev, formData);
      if (result.status === "ok") setSaved(values);
      return result;
    },
    { status: "idle" },
    (message) => ({ status: "error", message }),
  );
  // An answer to the last save stops applying at the next change.
  const [answered, setAnswered] = useState<PreferencesState | null>(null);
  const dirty = (Object.keys(values) as Key[]).some((k) => values[k] !== saved[k]);

  useUnsavedChangesWarning(dirty && !pending);

  const box = (key: Key, row: string, label: string, disabled = false) => (
    <label className={cn("flex min-h-11 items-center gap-2 text-sm", disabled && "cursor-not-allowed text-ink-3")}>
      <input
        type="checkbox"
        name={key}
        checked={values[key]}
        disabled={disabled}
        aria-describedby={disabled ? "notification-email-off" : undefined}
        onChange={(e) => {
          setValues((v) => ({ ...v, [key]: e.target.checked }));
          setAnswered(state);
        }}
        className={cn(FOCUS, "size-4 accent-[var(--ink)] disabled:cursor-not-allowed")}
      />
      {/* A disabled box isn't posted: carry its saved value, so a save while
          email can't be sent yet never turns saved email choices off. */}
      {disabled && values[key] && <input type="hidden" name={key} value="on" />}
      <span>
        <span className="sr-only">{row}: </span>
        {label}
      </span>
    </label>
  );

  // Groups without an email column (team news) are in-app only.
  const rows: { title: string; description: string; inApp: Key; email: Key | null }[] = NOTIFICATION_GROUPS.map(
    (g) => ({
      title: g.title,
      description: g.description,
      inApp: `${g.key}_in_app` as Key,
      email: g.email ? (`${g.key}_email` as Key) : null,
    }),
  );

  return (
    <form action={formAction} onSubmit={submitWithoutReset(formAction)}>
      <ul className="divide-y divide-rule border-y border-rule">
        {rows.map((row) => (
          <li key={row.inApp} className={ROW}>
            <div className={ROW_TEXT}>
              <p className={cn(SMALL, "font-semibold text-ink")}>{row.title}</p>
              <p className={cn(SMALL, "text-ink-2")}>{row.description}</p>
            </div>
            <div className={CONTROLS}>
              {box(row.inApp, row.title, "In app")}
              {row.email ? (
                box(row.email, row.title, "Email", !emailOn)
              ) : (
                <p className={cn(META, "flex min-h-11 items-center")}>In app only</p>
              )}
            </div>
          </li>
        ))}
        <li className={ROW}>
          <div className={ROW_TEXT}>
            <p className={cn(SMALL, "font-semibold text-ink")}>Weekly digest</p>
            <p className={cn(SMALL, "text-ink-2")}>Followed updates and new matches, once a week.</p>
          </div>
          <div className={CONTROLS}>
            {/* Email only: an empty first cell keeps the box in the Email column. */}
            <span aria-hidden="true" />
            {box("digest_email", "Weekly digest", "Email", !emailOn)}
          </div>
        </li>
      </ul>
      {emailOn ? (
        <p className="mt-3 text-sm leading-5">
          <Link href="/dashboard/account/digest" className={LINK}>
            Preview your weekly digest
          </Link>
        </p>
      ) : (
        <p id="notification-email-off" className={cn(SMALL, "mt-3 text-ink-3")}>
          Email is off for now.
        </p>
      )}
      <SaveRow
        className="mt-5"
        label="Save preferences"
        pending={pending}
        dirty={dirty}
        savedMessage={state.status === "ok" ? state.message : null}
        error={state.status === "error" && answered !== state ? state.message : null}
      />
    </form>
  );
}
