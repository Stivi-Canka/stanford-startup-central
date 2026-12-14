"use client";

import { Plus, X } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { EASE, FOCUS, LABEL, META } from "./tokens";

// Accessible short-tag editor on paper (DESIGN.md §6.3): e.g. up to 10 student
// skills. Enter or comma adds a tag; Backspace on an empty input or clicking
// the tag's remove button removes it. Hidden inputs mirror tags for no-JS/FormData.

export type TagInputProps = {
  id?: string;
  name: string;
  label: string;
  tag?: string;
  hint?: string;
  placeholder?: string;
  value: readonly string[];
  onChange: (next: string[]) => void;
  maxTags?: number;
  maxTagLength?: number;
  error?: string | null;
  disabled?: boolean;
  className?: string;
};

export function TagInput({
  id,
  name,
  label,
  tag,
  hint,
  placeholder = "Add a skill and press Enter",
  value,
  onChange,
  maxTags = 10,
  maxTagLength = 40,
  error,
  disabled,
  className,
}: TagInputProps) {
  const autoId = useId();
  const inputId = id ?? `${autoId}-input`;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;

  const [draft, setDraft] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [liveMsg, setLiveMsg] = useState("");

  const activeError = error || localError;
  const atLimit = value.length >= maxTags;

  function addRaw(raw: string) {
    const cleaned = raw.replace(/\s+/g, " ").trim();
    if (!cleaned) {
      setDraft("");
      return;
    }
    if ([...cleaned].some((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      return code < 0x20 || (code >= 0x7f && code <= 0x9f);
    })) {
      setLocalError("Remove hidden control characters from the tag.");
      return;
    }
    if ([...cleaned].length > maxTagLength) {
      setLocalError(`Keep each tag to ${maxTagLength} characters or fewer.`);
      return;
    }
    if (value.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      setDraft("");
      setLocalError(null);
      return;
    }
    if (value.length >= maxTags) {
      setLocalError(`Add up to ${maxTags} tags.`);
      return;
    }
    const next = [...value, cleaned];
    onChange(next);
    setDraft("");
    setLocalError(null);
    setLiveMsg(`Added ${cleaned}. ${next.length} of ${maxTags}.`);
  }

  function removeAt(index: number) {
    const removed = value[index];
    const next = value.filter((_, i) => i !== index);
    onChange(next);
    setLocalError(null);
    if (removed) setLiveMsg(`Removed ${removed}. ${next.length} of ${maxTags}.`);
  }

  const describedBy = [hint ? hintId : null, activeError ? errorId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("min-w-0", className)}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={inputId} className={cn(LABEL, "text-ink-2")}>
          {label}
          {tag && <span className="ml-2 font-normal text-ink-3">{tag}</span>}
        </label>
        <span className={cn(META, "shrink-0 tabular-nums", atLimit && "text-gold-ink")}>
          {value.length} / {maxTags}
        </span>
      </div>

      {value.length > 0 && (
        <ul aria-label={`${label} tags`} className="mb-2.5 flex flex-wrap gap-2">
          {value.map((item, index) => (
            <li
              key={item.toLowerCase()}
              className="inline-flex max-w-full items-center gap-1.5 rounded-control border border-rule-strong bg-paper-board py-1 pl-2.5 pr-1 text-sm leading-5 text-ink"
            >
              <input type="hidden" name={name} value={item} />
              <span className="min-w-0 truncate">{item}</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => removeAt(index)}
                aria-label={`Remove ${item}`}
                className={cn(
                  "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-paper text-ink-3 hover:bg-paper-back hover:text-ink disabled:opacity-50",
                  EASE,
                  FOCUS,
                )}
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex gap-2">
        <input
          id={inputId}
          type="text"
          value={draft}
          disabled={disabled || atLimit}
          placeholder={atLimit ? `Maximum of ${maxTags} reached` : placeholder}
          maxLength={maxTagLength + 10}
          aria-invalid={activeError ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => {
            const val = e.target.value;
            setLocalError(null);
            if (val.includes(",")) {
              const parts = val.split(",");
              const complete = parts.slice(0, -1);
              const remainder = parts[parts.length - 1] ?? "";
              let running = [...value];
              for (const part of complete) {
                const cleaned = part.replace(/\s+/g, " ").trim();
                if (!cleaned) continue;
                if ([...cleaned].length > maxTagLength) {
                  setLocalError(`Keep each tag to ${maxTagLength} characters or fewer.`);
                  continue;
                }
                if (running.length >= maxTags) {
                  setLocalError(`Add up to ${maxTags} tags.`);
                  break;
                }
                if (!running.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
                  running = [...running, cleaned];
                }
              }
              if (running.length !== value.length) onChange(running);
              setDraft(remainder);
            } else {
              setDraft(val);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addRaw(draft);
            } else if (e.key === "Backspace" && draft === "" && value.length > 0 && !disabled) {
              removeAt(value.length - 1);
            }
          }}
          onBlur={() => {
            if (draft.trim()) addRaw(draft);
          }}
          className={cn(
            "h-10 min-w-0 flex-1 rounded-control border bg-paper-sheet px-3 text-base text-ink placeholder:text-ink-3 sm:text-[15px] [@media(pointer:coarse)]:h-11",
            activeError ? "border-danger" : "border-field hover:border-ink-2 focus:border-ink",
            disabled || atLimit ? "border-dashed border-rule-strong bg-paper-wash text-ink-3" : "",
            EASE,
            FOCUS,
          )}
        />
        <button
          type="button"
          disabled={disabled || atLimit || !draft.trim()}
          onClick={() => addRaw(draft)}
          className={cn(
            "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-control border border-field bg-paper-sheet px-3 text-sm font-semibold text-ink hover:bg-paper-wash disabled:border-dashed disabled:border-rule-strong disabled:bg-transparent disabled:text-ink-3 [@media(pointer:coarse)]:h-11",
            EASE,
            FOCUS,
          )}
        >
          <Plus aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
          Add
        </button>
      </div>

      {hint && (
        <p id={hintId} className={cn(META, "mt-1.5")}>
          {hint}
        </p>
      )}
      {activeError && (
        <p id={errorId} role="alert" className="mt-1.5 text-sm leading-5 text-danger">
          {activeError}
        </p>
      )}
      <span aria-live="polite" className="sr-only">
        {liveMsg}
      </span>
    </div>
  );
}
