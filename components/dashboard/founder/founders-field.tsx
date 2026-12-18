"use client";

import { Plus, X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { FounderRow, FounderRowErrors } from "@/components/dashboard/founder/startup-model";
import { Button } from "@/components/paper/button";
import { Input } from "@/components/paper/field";
import { describedBy } from "@/components/paper/form";
import { Select } from "@/components/paper/select";
import { LABEL, META } from "@/components/paper/tokens";
import { FOUNDER_AFFILIATIONS, FOUNDER_ROLES, MAX_FOUNDERS, URL_HINT } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { InlineError } from "./inline";

// The record's Founders section: structured M2 founder entries (name, role,
// Stanford affiliation, LinkedIn URL) plus backwards-compatible preservation
// of legacy free-text `program` values on existing records. Public on the dossier.

export type KeyedFounder = FounderRow & { key: number };

export function FoundersField({
  rows,
  onChange,
  onRowBlur,
  nextKey,
  rowErrors,
  error,
  idPrefix,
}: {
  rows: KeyedFounder[];
  onChange: (rows: KeyedFounder[]) => void;
  /** Called when a founder input blurs so the editor can normalize/validate inline. */
  onRowBlur?: (index: number, field: keyof FounderRow) => void;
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
    onChange([...rows, { name: "", role: "", affiliation: "", linkedin: "", program: "", key }]);
  }

  function remove(index: number) {
    const next = rows.filter((_, i) => i !== index);
    focusTarget.current = (next[index] ?? next[index - 1])?.key ?? "add";
    onChange(next);
  }

  return (
    <fieldset aria-describedby={describedBy(error && errorId)} className="min-w-0 border-b border-rule py-4">
      <legend className="sr-only">Founders</legend>
      <p aria-hidden="true" className={cn(LABEL, "mb-1")}>
        {rows.length === 1 ? "Founder" : "Founders"}
      </p>

      {rows.length > 0 && (
        // Ruled rows on the sheet, as the record above draws them (no box in a box).
        <ul ref={listRef}>
          {rows.map((row, i) => {
            const nameId = `${idPrefix}-founder-${row.key}-name`;
            const roleId = `${idPrefix}-founder-${row.key}-role`;
            const affiliationId = `${idPrefix}-founder-${row.key}-affiliation`;
            const linkedinId = `${idPrefix}-founder-${row.key}-linkedin`;
            const linkedinHintId = `${linkedinId}-hint`;
            const programId = `${idPrefix}-founder-${row.key}-program`;
            const rowError = rowErrors?.[i];

            return (
              <li key={row.key} className="border-b border-rule py-4 last:border-b-0">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor={nameId} className={cn(LABEL, "mb-1.5 block")}>
                          Name
                        </label>
                        <Input
                          id={nameId}
                          data-founder-key={row.key}
                          name="founder_name"
                          value={row.name}
                          onChange={(e) => update(i, { name: e.target.value })}
                          onBlur={() => onRowBlur?.(i, "name")}
                          placeholder="Full name"
                          autoComplete="off"
                          state={rowError?.name ? "error" : undefined}
                          aria-describedby={rowError?.name ? `${nameId}-error` : undefined}
                        />
                        <InlineError id={`${nameId}-error`}>{rowError?.name}</InlineError>
                      </div>

                      <Select
                        id={roleId}
                        name="founder_role"
                        label="Role"
                        options={FOUNDER_ROLES}
                        placeholder="Select role"
                        placeholderDisabled={false}
                        value={row.role}
                        onChange={(e) => update(i, { role: e.target.value })}
                        error={rowError?.role}
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <Select
                        id={affiliationId}
                        name="founder_affiliation"
                        label="Stanford affiliation"
                        options={FOUNDER_AFFILIATIONS}
                        placeholder="Select affiliation"
                        placeholderDisabled={false}
                        value={row.affiliation}
                        onChange={(e) => update(i, { affiliation: e.target.value })}
                        error={rowError?.affiliation}
                      />

                      <div>
                        <label htmlFor={linkedinId} className={cn(LABEL, "mb-1.5 block")}>
                          LinkedIn URL
                        </label>
                        <Input
                          id={linkedinId}
                          name="founder_linkedin"
                          type="url"
                          inputMode="url"
                          spellCheck={false}
                          value={row.linkedin}
                          onChange={(e) => update(i, { linkedin: e.target.value })}
                          onBlur={() => onRowBlur?.(i, "linkedin")}
                          placeholder="linkedin.com/in/…"
                          autoComplete="off"
                          state={rowError?.linkedin ? "error" : undefined}
                          aria-describedby={rowError?.linkedin ? `${linkedinId}-error` : linkedinHintId}
                        />
                        {rowError?.linkedin ? (
                          <InlineError id={`${linkedinId}-error`}>{rowError.linkedin}</InlineError>
                        ) : (
                          // Completed on blur anyway; kept for screen readers only.
                          <p id={linkedinHintId} className="sr-only">
                            {URL_HINT}
                          </p>
                        )}
                      </div>
                    </div>

                    {row.program ? (
                      <div>
                        <label htmlFor={programId} className={cn(LABEL, "mb-1.5 block")}>
                          Program / year
                        </label>
                        <Input
                          id={programId}
                          name="founder_program"
                          value={row.program}
                          onChange={(e) => update(i, { program: e.target.value })}
                          onBlur={() => onRowBlur?.(i, "program")}
                          placeholder="e.g. MBA '26"
                          autoComplete="off"
                          state={rowError?.program ? "error" : undefined}
                          aria-describedby={rowError?.program ? `${programId}-error` : undefined}
                        />
                        <InlineError id={`${programId}-error`}>{rowError?.program}</InlineError>
                      </div>
                    ) : (
                      <input type="hidden" name="founder_program" value="" />
                    )}
                  </div>

                  <Button
                    variant="quiet"
                    size="icon"
                    onClick={() => remove(i)}
                    className="-mr-1 -mt-1 h-8 w-8 shrink-0 [&_svg]:size-4 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                  >
                    <X aria-hidden="true" strokeWidth={1.5} />
                    <span className="sr-only">Remove {row.name.trim() || `founder ${i + 1}`}</span>
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {full ? (
        <p className={cn(META, "mt-3")}>Up to {MAX_FOUNDERS} founders.</p>
      ) : (
        <Button ref={addRef} variant="quiet" size="xs" onClick={add} className={cn("-ml-2.5", rows.length > 0 && "mt-3")}>
          <Plus aria-hidden="true" strokeWidth={1.5} />
          Add founder
        </Button>
      )}
      <InlineError id={errorId}>{error}</InlineError>
    </fieldset>
  );
}
