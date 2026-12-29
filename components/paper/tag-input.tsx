"use client";

import { Plus, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { INPUT } from "./field";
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

  const inputRef = useRef<HTMLInputElement>(null);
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
      setLocalError("Remove control characters from this tag.");
      return;
    }
    if ([...cleaned].length > maxTagLength) {
      setLocalError(`Keep tags to ${maxTagLength} characters or fewer.`);
      return;
    }
    if (value.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      setDraft("");
      setLocalError(null);
      return;
    }
    if (value.length >= maxTags) {
      setLocalError(`Maximum of ${maxTags} tags.`);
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
        <label htmlFor={inputId} className={LABEL}>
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
                onClick={(event) => {
                  removeAt(index);
                  // The pressed button goes with its tag. From the keyboard only: a tap shouldn't open the phone's.
                  if (event.detail === 0) inputRef.current?.focus();
                }}
                aria-label={`Remove ${item}`}
                title={`Remove ${item}`}
                className={cn(
                  "relative inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-paper text-ink-3 after:absolute after:-inset-2.5 after:content-[''] hover:bg-paper-back hover:text-ink disabled:opacity-50",
                  EASE,
                  FOCUS,
                )}
              >
                <X aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex gap-2">
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          autoComplete="off"
          value={draft}
          disabled={disabled}
          readOnly={atLimit}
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
                  setLocalError(`Keep tags to ${maxTagLength} characters or fewer.`);
                  continue;
                }
                if (running.length >= maxTags) {
                  setLocalError(`Maximum of ${maxTags} tags.`);
                  break;
                }
                if (!running.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
                  running = [...running, cleaned];
                }
              }
              if (running.length !== value.length) {
                onChange(running);
                setLiveMsg(`Added ${running.slice(value.length).join(", ")}. ${running.length} of ${maxTags}.`);
              }
              setDraft(remainder);
            } else {
              setDraft(val);
            }
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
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
          className={cn(INPUT, "min-w-0 flex-1")}
        />
        <Button
          variant="secondary"
          disabled={disabled}
          aria-disabled={atLimit || !draft.trim() || undefined}
          // Keeps the field focused, so its blur doesn't add the tag first.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            addRaw(draft);
            inputRef.current?.focus();
          }}
        >
          <Plus aria-hidden="true" strokeWidth={1.5} />
          Add
        </Button>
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
