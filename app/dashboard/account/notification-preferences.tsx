"use client";

import { useActionState, useState } from "react";
import { saveNotificationPreferences, type PreferencesState } from "@/app/actions/notifications";
import { submitWithoutReset } from "@/components/paper/form";
import { SaveRow } from "@/components/paper/save-row";
import { FOCUS, LABEL, META } from "@/components/paper/tokens";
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

/**
 * In-app and email toggles per kind of notification. Native checkboxes in a
 * plain form, so it saves without JavaScript. Email isn't sent yet
 * (Milestone 7): those choices are stored and marked as coming soon.
 */
export function NotificationPreferencesForm({ initial }: { initial: NotificationPreferences | null }) {
  const start = initial ?? DEFAULTS;
  const [values, setValues] = useState<NotificationPreferences>(start);
  const [saved, setSaved] = useState<NotificationPreferences>(start);
  const [state, formAction, pending] = useActionState<PreferencesState, FormData>(async (prev, formData) => {
    const result = await saveNotificationPreferences(prev, formData);
    if (result.status === "ok") setSaved(values);
    return result;
  }, { status: "idle" });
  const dirty = (Object.keys(values) as Key[]).some((k) => values[k] !== saved[k]);

  const box = (key: Key, label: string) => (
    <label className="flex min-h-11 items-center gap-2 text-sm">
      <input
        type="checkbox"
        name={key}
        checked={values[key]}
        onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.checked }))}
        className={cn(FOCUS, "size-4 accent-[var(--ink)]")}
      />
      {label}
    </label>
  );

  const rows: { title: string; description: string; inApp: Key; email: Key }[] = [
    ...NOTIFICATION_GROUPS.map((g) => ({
      title: g.title,
      description: g.description,
      inApp: `${g.key}_in_app` as Key,
      email: `${g.key}_email` as Key,
    })),
  ];

  return (
    <form action={formAction} onSubmit={submitWithoutReset(formAction)} className="max-w-xl">
      <ul className="divide-y divide-rule border-y border-rule">
        {rows.map((row) => (
          <li key={row.inApp} className="flex flex-wrap items-center gap-x-6 gap-y-1 py-3">
            <div className="min-w-0 flex-1 basis-56">
              <p className="text-[15px] font-semibold leading-[22px]">{row.title}</p>
              <p className={META}>{row.description}</p>
            </div>
            <div className="flex gap-5">
              {box(row.inApp, "In app")}
              {box(row.email, "Email")}
            </div>
          </li>
        ))}
        <li className="flex flex-wrap items-center gap-x-6 gap-y-1 py-3">
          <div className="min-w-0 flex-1 basis-56">
            <p className="text-[15px] font-semibold leading-[22px]">Weekly digest</p>
            <p className={META}>New startups and updates, once a week.</p>
          </div>
          {box("digest_email", "Email")}
        </li>
      </ul>
      <p className={cn(LABEL, "mt-3")}>Email notifications are coming soon.</p>
      <SaveRow
        className="mt-5"
        label="Save preferences"
        pending={pending}
        dirty={dirty}
        savedMessage={state.status === "ok" ? state.message : null}
        error={state.status === "error" ? state.message : null}
      />
    </form>
  );
}
