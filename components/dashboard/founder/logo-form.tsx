"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { removeLogo, uploadLogo } from "@/app/dashboard/startup/logo/actions";
import { APP_BUTTON, APP_HINT, APP_LABEL } from "@/components/app/ui";
import { FieldError, FormStatus, describedBy, submitWithoutReset } from "@/components/dashboard/founder/fields";
import type { ActionState } from "@/components/dashboard/founder/startup-model";
import { LOGO_ACCEPT, LOGO_MAX_BYTES, LOGO_TYPES } from "@/lib/logos";
import { cn } from "@/lib/utils";

// Upload or replace the logo, or remove it (after a confirm step, since the
// file is deleted). The browser checks the size and type first, so a wrong
// file gets a clear message before it's sent; the server checks again from the
// file's bytes. One status line reports the latest result of either form.

const initialState: ActionState = { status: "idle" };

const sizeLabel = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/** A message when the chosen file can't be a logo, or null. An unknown type is left to the server. */
function checkFile(file: File): string | null {
  if (file.type && !Object.hasOwn(LOGO_TYPES, file.type)) {
    return "That file isn't a PNG, JPEG or WebP image. Choose one of those (SVG isn't accepted).";
  }
  if (file.size > LOGO_MAX_BYTES) {
    return `That image is ${sizeLabel(file.size)}; logos can be up to 1 MB. Export a smaller one and choose it again.`;
  }
  return null;
}

export function LogoManager({ hasLogo }: { hasLogo: boolean }) {
  const [uploadState, uploadAction, uploading] = useActionState(uploadLogo, initialState);
  const [removeState, removeAction, removing] = useActionState(removeLogo, initialState);
  const inputRef = useRef<HTMLInputElement>(null);
  const [chosen, setChosen] = useState<{ name: string; size: number; url: string } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  // The same message, announced when a file is chosen: focus is already on the
  // picker then, so its changed description isn't read.
  const [liveFileError, setLiveFileError] = useState<string | null>(null);

  // Which form answered last, so the status line shows that one.
  const [last, setLast] = useState<"upload" | "remove" | null>(null);
  const [seen, setSeen] = useState({ uploadState, removeState });
  if (seen.uploadState !== uploadState || seen.removeState !== removeState) {
    setSeen({ uploadState, removeState });
    if (seen.uploadState !== uploadState) {
      setLast("upload");
      if (uploadState.status === "success") setChosen(null);
    } else {
      setLast("remove");
    }
  }

  // A local preview of the chosen file, released when it changes.
  useEffect(() => {
    if (!chosen) return;
    return () => URL.revokeObjectURL(chosen.url);
  }, [chosen]);

  // After an upload: clear the picker when it worked, focus it when it didn't.
  useEffect(() => {
    if (uploadState.status === "success" && inputRef.current) inputRef.current.value = "";
    if (uploadState.status === "error") inputRef.current?.focus();
  }, [uploadState]);

  const pending = uploading || removing;
  const fieldError = fileError ?? (last === "upload" && uploadState.status === "error" ? uploadState.message : undefined);
  const status: ActionState =
    last === "upload" ? (uploadState.status === "error" ? initialState : uploadState) : last === "remove" ? removeState : initialState;
  const hintId = "logo-file-hint";
  const errorId = "logo-file-error";
  const submitUpload = submitWithoutReset(uploadAction);

  return (
    <div className="grid gap-6">
      <form
        action={uploadAction}
        onSubmit={(event) => {
          const file = inputRef.current?.files?.[0];
          const problem = file ? checkFile(file) : "Choose an image to upload.";
          if (problem) {
            event.preventDefault();
            setFileError(problem);
            inputRef.current?.focus();
            return;
          }
          submitUpload(event);
        }}
        noValidate
        aria-busy={uploading || undefined}
        className="grid gap-5"
      >
        <div className="grid gap-2">
          <label htmlFor="logo-file" className={APP_LABEL}>
            {hasLogo ? "Choose a new logo" : "Choose a logo"}
          </label>
          <input
            ref={inputRef}
            id="logo-file"
            name="logo"
            type="file"
            accept={LOGO_ACCEPT}
            required
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={describedBy(hintId, fieldError && errorId)}
            onChange={(e) => {
              const file = e.target.files?.[0];
              const problem = file ? checkFile(file) : null;
              setFileError(problem);
              setLiveFileError(problem);
              setChosen(file && !problem ? { name: file.name, size: file.size, url: URL.createObjectURL(file) } : null);
            }}
            className={cn(
              "block w-full max-w-md rounded-sm text-sm text-app-muted",
              "file:mr-3 file:h-10 file:cursor-pointer file:rounded-sm file:border file:border-solid file:border-app-field file:bg-app-surface file:px-4 file:text-sm file:font-medium file:text-app-text hover:file:bg-app-raised",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-gold",
            )}
          />
          <p id={hintId} className={APP_HINT}>
            PNG, JPEG or WebP, up to 1 MB. Square images look best.
          </p>
          <FieldError id={errorId}>{fieldError}</FieldError>
          <p aria-live="polite" className="sr-only">
            {liveFileError}
          </p>
        </div>

        {chosen && (
          <div className="flex items-center gap-4">
            <span className="relative inline-block size-16 shrink-0 overflow-hidden rounded-md bg-[#ece6da] ring-1 ring-inset ring-black/10">
              {/* A local blob: preview of the file before upload, which next/image can't load. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={chosen.url} alt="" className="size-full object-contain p-[12%]" />
            </span>
            <p className="min-w-0 font-mono text-xs text-app-muted">
              <span className="block truncate text-app-text">{chosen.name}</span>
              {sizeLabel(chosen.size)}, ready to upload
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className={cn(APP_BUTTON.primary, "shrink-0 [@media(pointer:coarse)]:h-11")}>
            {uploading ? "Uploading…" : hasLogo ? "Replace logo" : "Upload logo"}
          </button>
        </div>
      </form>

      {hasLogo && <RemoveLogoForm action={removeAction} pending={pending} removing={removing} />}

      <FormStatus
        pending={pending}
        pendingText={uploading ? "Uploading your logo…" : "Removing your logo…"}
        state={status}
      />
    </div>
  );
}

/**
 * "Remove logo" with a confirm step, like deleting an update: a disclosure
 * that opens a small panel with the real button. Works without JavaScript
 * (it's a <details>); with it, Esc closes the panel and returns focus to
 * "Remove logo".
 */
function RemoveLogoForm({
  action,
  pending,
  removing,
}: {
  action: (formData: FormData) => void;
  /** Either form is saving. */
  pending: boolean;
  removing: boolean;
}) {
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const summaryRef = useRef<HTMLElement>(null);

  return (
    <details
      ref={detailsRef}
      className="group border-t border-app-line pt-6"
      onKeyDown={(e) => {
        if (e.key === "Escape" && detailsRef.current?.open) {
          e.preventDefault();
          detailsRef.current.open = false;
          summaryRef.current?.focus();
        }
      }}
    >
      <summary ref={summaryRef} className={cn(APP_BUTTON.ghost, "w-fit cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
        <span className="group-open:hidden">Remove logo</span>
        <span className="hidden group-open:inline">
          Cancel<span className="sr-only">: keep the logo</span>
        </span>
      </summary>
      <form
        action={action}
        onSubmit={(e) => {
          // aria-disabled rather than disabled while saving, so focus stays on the button.
          if (pending) e.preventDefault();
        }}
        className="mt-2 grid max-w-md gap-3 rounded-sm border border-app-line-strong bg-app-raised p-4"
      >
        <p className="text-sm text-app-muted">
          Remove the logo? Your startup goes back to its generated emblem, and the uploaded file is deleted.
        </p>
        <div>
          <button type="submit" aria-disabled={pending || undefined} className={APP_BUTTON.danger}>
            {removing ? "Removing…" : "Remove logo"}
          </button>
        </div>
      </form>
    </details>
  );
}
