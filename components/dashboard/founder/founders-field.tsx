"use client";

import { Plus, X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { FounderRow, FounderRowErrors } from "@/components/dashboard/founder/startup-model";
import { Button } from "@/components/paper/button";
import { META } from "@/components/paper/tokens";
import { MAX_FOUNDERS } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { describedBy } from "./fields";
import { INLINE, InlineError } from "./inline";

// The record's Founders row: a name and a program per founder, typed where
// they show ("Maya Okafor" in 600, the program in ink-2 under it), up to
// MAX_FOUNDERS. Adding a row focuses its name; removing one focuses the row
// that took its place (or the one before, or Add founder). Rows without a
// name are left out when saved.

export type KeyedFounder = FounderRow & { key: number };

export function FoundersField({
  rows,
  onChange,
  nextKey,
  rowErrors,
  error,
  idPrefix,
}: {
  rows: KeyedFounder[];
  onChange: (rows: KeyedFounder[]) => void;
  /** A fresh key for a new row. */
  nextKey: () => number;
  rowErrors?: FounderRowErrors;
  error?: string;
  idPrefix: string;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const focusTarget = useRef<number | "add" | null>(null);
  const full = rows.length >= MAX_FOUNDERS;
  const errorId = `${idPrefix}-founders-error`;

  useEffect(() => {
    const target = focusTarget.current;
    if (target === null) return;
    focusTarget.current = null;
    if (target === "add") addRef.current?.focus();
    else listRef.current?.querySelector<HTMLInputElement>(`[data-founder-key="${target}"]`)?.focus();
  }, [rows]);

  const update = (index: number, patch: Partial<FounderRow>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  function add() {
    const key = nextKey();
    focusTarget.current = key;
    onChange([...rows, { name: "", program: "", key }]);
  }

  function remove(index: number) {
    const next = rows.filter((_, i) => i !== index);
    focusTarget.current = (next[index] ?? next[index - 1])?.key ?? "add";
    onChange(next);
  }

  return (
    <fieldset aria-describedby={describedBy(error && errorId)} className="min-w-0 border-b border-rule py-3">
      <legend className="sr-only">Founders</legend>
      <p aria-hidden="true" className={cn(META, "mb-2")}>
        {rows.length === 1 ? "Founder" : "Founders"}
      </p>
      {rows.length > 0 && (
        <ul ref={listRef} className="grid gap-x-10 gap-y-4 [@container(min-width:600px)]:grid-cols-2">
          {rows.map((row, i) => {
            const nameId = `${idPrefix}-founder-${row.key}-name`;
            const programId = `${idPrefix}-founder-${row.key}-program`;
            const rowError = rowErrors?.[i];
            return (
              <li key={row.key} className="flex items-start gap-2">
                <span className="min-w-0 flex-1 space-y-1">
                  <input
                    id={nameId}
                    data-founder-key={row.key}
                    name="founder_name"
                    aria-label={`Founder ${i + 1} name`}
                    value={row.name}
                    onChange={(e) => update(i, { name: e.target.value })}
                    placeholder="Name"
                    autoComplete="off"
                    aria-invalid={rowError?.name ? true : undefined}
                    aria-describedby={rowError?.name ? `${nameId}-error` : undefined}
                    className={cn("text-[15px] font-semibold leading-[22px]", INLINE)}
                  />
                  <InlineError id={`${nameId}-error`}>{rowError?.name}</InlineError>
                  <input
                    id={programId}
                    name="founder_program"
                    aria-label={`Founder ${i + 1} program`}
                    value={row.program}
                    onChange={(e) => update(i, { program: e.target.value })}
                    placeholder="Program and year, like MBA '26"
                    autoComplete="off"
                    aria-invalid={rowError?.program ? true : undefined}
                    aria-describedby={rowError?.program ? `${programId}-error` : undefined}
                    className={cn("text-sm leading-5 text-ink-2", INLINE)}
                  />
                  <InlineError id={`${programId}-error`}>{rowError?.program}</InlineError>
                </span>
                <Button
                  variant="quiet"
                  size="icon"
                  onClick={() => remove(i)}
                  className="-mr-2 h-8 w-8 [&_svg]:size-4 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                >
                  <X aria-hidden="true" strokeWidth={1.5} />
                  <span className="sr-only">Remove {row.name.trim() || `founder ${i + 1}`}</span>
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {full ? (
        <p className={cn(META, "mt-3")}>Up to {MAX_FOUNDERS} founders.</p>
      ) : (
        <Button ref={addRef} variant="quiet" size="xs" onClick={add} className={cn("-ml-2.5", rows.length > 0 && "mt-2")}>
          <Plus aria-hidden="true" strokeWidth={1.5} />
          Add founder
        </Button>
      )}
      <InlineError id={errorId}>{error}</InlineError>
    </fieldset>
  );
}
