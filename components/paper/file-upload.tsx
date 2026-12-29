"use client";

import { Check, FileText, FileUp, Image as ImageIcon, ImageUp, Loader2, Trash2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { LABEL, META } from "./tokens";

// Paper file upload control (DESIGN.md): reusable for startup logos (PNG/JPEG/
// WebP) and student resumes (PDF). Supports drag-and-drop and click-to-browse,
// client-side MIME/size checks, file preview (image thumbnail or paper file
// tile), uploading, error, success, replace and remove states.

export type FileUploadKind = "image" | "pdf";

export type UploadedFileInfo = {
  /** Filename shown in the preview card. */
  name: string;
  /** Size in bytes, formatted as KB / MB when present. */
  size?: number | null;
  /** Optional metadata note, e.g. "Uploaded Dec 6, 2026". */
  meta?: string | null;
  /** Optional preview image URL (blob:, data:, or Storage URL) for logos/images. */
  previewUrl?: string | null;
};

export type FileUploadProps = {
  id?: string;
  name?: string;
  /** Field label above the dropzone (mono 12/16). */
  label?: React.ReactNode;
  /** Optional mono tag right-aligned beside the label (e.g. "Optional"). */
  tag?: React.ReactNode;
  /** Preset copy and icon for "image" (logos) or "pdf" (resumes). */
  kind: FileUploadKind;
  /** Native accept attribute, e.g. "application/pdf" or "image/png,image/jpeg,image/webp". */
  accept?: string;
  /** Allowed MIME types for client-side check before calling `onSelect`. */
  acceptedTypes?: readonly string[];
  /** Maximum allowed size in bytes for client-side check. */
  maxBytes?: number;
  /** Helper copy (file type & size limits), e.g. "PDF only, up to 5 MB." */
  hint?: React.ReactNode;
  /** Currently selected or uploaded file to display in the preview card. */
  file?: UploadedFileInfo | null;
  /** Called when a valid file is chosen or dropped. */
  onSelect?: (file: File) => void;
  /** Called when client-side validation rejects a file. */
  onReject?: (reason: string) => void;
  /** Called when the user clicks Remove. Omit to hide the Remove button. */
  onRemove?: () => void;
  /** Optional extra action shown beside Replace/Remove (e.g. a "View PDF" link). */
  fileAction?: React.ReactNode;
  /** Uploading / processing state. */
  loading?: boolean;
  /** Copy shown while uploading. Default: "Uploading…". */
  loadingLabel?: string;
  /** Server or external validation error. Overrides local validation error when set. */
  error?: string | null;
  /** Confirmation message shown in `ok` tone when there is no error. */
  success?: string | null;
  disabled?: boolean;
  browseLabel?: string;
  replaceLabel?: string;
  removeLabel?: string;
  className?: string;
};

/** Format byte sizes cleanly for UI readouts ("420 KB", "2.4 MB"). */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, "")}\u00a0MB`;
  return `${Math.max(1, Math.round(bytes / 1024))}\u00a0KB`;
}

// `touchPrompt` replaces the prompt on coarse pointers, where nothing can be dropped.
const DEFAULT_COPY: Record<FileUploadKind, { prompt: string; touchPrompt: string; browse: string; typeError: string }> = {
  image: {
    prompt: "Drop a logo or choose a file",
    touchPrompt: "No logo yet",
    browse: "Choose image",
    typeError: "Choose a PNG, JPEG or WebP image.",
  },
  pdf: {
    prompt: "Drop a PDF resume or choose a file",
    touchPrompt: "No resume yet",
    browse: "Choose PDF",
    typeError: "Choose a PDF file.",
  },
};

function EmptyIcon({ kind }: { kind: FileUploadKind }) {
  if (kind === "image") return <ImageUp aria-hidden="true" className="h-4 w-4 text-ink-2" strokeWidth={1.5} />;
  return <FileUp aria-hidden="true" className="h-4 w-4 text-ink-2" strokeWidth={1.5} />;
}

function PreviewIcon({ kind }: { kind: FileUploadKind }) {
  if (kind === "image") return <ImageIcon aria-hidden="true" className="h-4 w-4 text-ink-2" strokeWidth={1.5} />;
  return <FileText aria-hidden="true" className="h-4 w-4 text-ink-2" strokeWidth={1.5} />;
}

export function FileUpload({
  id: idProp,
  name,
  label,
  tag,
  kind,
  accept,
  acceptedTypes,
  maxBytes,
  hint,
  file,
  onSelect,
  onReject,
  onRemove,
  fileAction,
  loading = false,
  loadingLabel = "Uploading…",
  error,
  success,
  disabled = false,
  browseLabel,
  replaceLabel = "Replace",
  removeLabel = "Remove",
  className,
}: FileUploadProps) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const successId = `${id}-success`;
  const inputRef = useRef<HTMLInputElement>(null);
  const actionRef = useRef<HTMLButtonElement>(null);
  // Choosing or removing a file swaps the button that was pressed for another
  // one, which takes the focus it would drop.
  const usedHere = useRef(false);
  const hasFile = Boolean(file);
  useEffect(() => {
    if (!usedHere.current) return;
    if (document.activeElement === null || document.activeElement === document.body) {
      actionRef.current?.focus({ preventScroll: true });
    }
  }, [hasFile]);
  const dragDepthRef = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const copy = DEFAULT_COPY[kind];
  const isDisabled = disabled || loading;
  const activeError = error ?? localError;
  const showSuccess = !activeError && Boolean(success);
  const showHint = Boolean(hint && (!file || !activeError));
  const describedBy =
    [activeError ? errorId : null, showSuccess ? successId : null, showHint ? hintId : null].filter(Boolean).join(" ") ||
    undefined;

  function validate(candidate: File): string | null {
    if (acceptedTypes && acceptedTypes.length > 0 && candidate.type && !acceptedTypes.includes(candidate.type)) {
      return copy.typeError;
    }
    if (kind === "pdf" && !acceptedTypes && candidate.type && candidate.type !== "application/pdf") {
      return copy.typeError;
    }
    if (maxBytes !== undefined && candidate.size > maxBytes) {
      return `File is ${formatFileSize(candidate.size)}. Maximum size is ${formatFileSize(maxBytes)}.`;
    }
    return null;
  }

  function handleFile(candidate: File | undefined) {
    if (!candidate || isDisabled) return;
    const problem = validate(candidate);
    if (problem) {
      // A parent that handles rejections shows the message itself.
      if (onReject) onReject(problem);
      else setLocalError(problem);
      return;
    }
    setLocalError(null);
    usedHere.current = true;
    onSelect?.(candidate);
  }

  function openPicker() {
    if (isDisabled) return;
    inputRef.current?.click();
  }

  function onDragEnter(event: React.DragEvent) {
    if (isDisabled) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    setDragging(true);
  }

  // Always handled, or the browser would open a dropped file and leave the page.
  function onDragOver(event: React.DragEvent) {
    event.preventDefault();
    event.dataTransfer.dropEffect = isDisabled ? "none" : "copy";
  }

  function onDragLeave(event: React.DragEvent) {
    if (isDisabled) return;
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setDragging(false);
  }

  function onDrop(event: React.DragEvent) {
    event.preventDefault();
    if (isDisabled) return;
    dragDepthRef.current = 0;
    setDragging(false);
    const dropped = event.dataTransfer.files?.[0];
    handleFile(dropped);
  }

  const metaParts = [
    file?.size != null ? formatFileSize(file.size) : null,
    file?.meta?.trim() || null,
  ].filter(Boolean);

  const previewUrl = kind === "image" ? file?.previewUrl ?? null : null;
  const unoptimizedPreview = Boolean(previewUrl && (previewUrl.startsWith("data:") || previewUrl.startsWith("blob:")));

  return (
    <div className={cn("min-w-0", className)}>
      {(label || tag) && (
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          {label && (
            <label htmlFor={id} className={cn(LABEL, "block")}>
              {label}
            </label>
          )}
          {tag && <span className={META}>{tag}</span>}
        </div>
      )}

      <input
        ref={inputRef}
        id={id}
        name={name}
        type="file"
        accept={accept}
        disabled={isDisabled}
        aria-invalid={activeError ? true : undefined}
        aria-describedby={describedBy}
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => {
          const picked = event.target.files?.[0];
          event.target.value = "";
          handleFile(picked);
        }}
      />

      {file ? (
        <div
          aria-busy={loading || undefined}
          onDragEnter={onDragEnter}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={cn(
            "flex flex-wrap items-center gap-3.5 rounded-paper border bg-paper-sheet p-4 transition-colors duration-120 ease-out",
            activeError
              ? "border-danger"
              : dragging
                ? "border-ink bg-paper-wash"
                : showSuccess
                  ? "border-ok/60"
                  : "border-rule-strong",
            disabled && "border-dashed bg-paper-wash opacity-75",
          )}
        >
          {previewUrl ? (
            <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-paper border border-rule bg-paper-sheet">
              <Image
                src={previewUrl}
                alt={`${file.name} preview`}
                fill
                sizes="48px"
                unoptimized={unoptimizedPreview}
                className="object-contain p-1"
              />
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-paper border border-rule bg-paper-board"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 text-ink-2 motion-safe:animate-spin" strokeWidth={1.5} />
              ) : (
                <PreviewIcon kind={kind} />
              )}
            </span>
          )}

          {/* basis-40: on narrow cards the actions wrap below instead of crushing the name. */}
          <div className="min-w-0 flex-1 basis-40">
            <p className="truncate text-sm font-semibold leading-5 text-ink">{file.name}</p>
            <p className={cn(META, "mt-0.5 truncate tabular-nums")}>
              {loading ? loadingLabel : metaParts.length > 0 ? metaParts.join(", ") : "Ready"}
            </p>
          </div>

          <div className="flex max-w-full shrink-0 flex-wrap items-center gap-2">
            {fileAction}
            <Button
              ref={actionRef}
              variant="secondary"
              size="xs"
              data-upload-action="replace"
              aria-describedby={describedBy}
              disabled={disabled}
              loading={loading}
              loadingLabel={loadingLabel}
              onClick={openPicker}
            >
              {replaceLabel}
            </Button>
            {onRemove && (
              <Button
                variant="danger"
                size="xs"
                data-upload-action="remove"
                disabled={disabled}
                aria-disabled={loading || undefined}
                onClick={() => {
                  if (loading) return;
                  usedHere.current = true;
                  onRemove();
                }}
              >
                <Trash2 aria-hidden="true" strokeWidth={1.5} />
                {removeLabel}
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div
          aria-busy={loading || undefined}
          onDragEnter={onDragEnter}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={openPicker}
          className={cn(
            "flex flex-col items-start gap-3 rounded-paper border p-5 transition-colors duration-120 ease-out sm:flex-row sm:items-center sm:justify-between",
            isDisabled
              ? "cursor-not-allowed border-dashed border-rule-strong bg-paper-wash text-ink-3"
              : cn(
                  "cursor-pointer bg-paper-board hover:border-field hover:bg-paper-sheet active:bg-paper-wash",
                  activeError
                    ? "border-dashed border-danger"
                    : dragging
                      ? "border-solid border-ink bg-paper-sheet"
                      : "border-dashed border-rule-strong",
                ),
          )}
        >
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-paper border border-rule bg-paper-sheet"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 text-ink-2 motion-safe:animate-spin" strokeWidth={1.5} />
              ) : (
                <EmptyIcon kind={kind} />
              )}
            </span>
            <div className="min-w-0">
              <p className={cn("text-sm font-semibold leading-5", isDisabled ? "text-ink-3" : "text-ink")}>
                {loading ? (
                  loadingLabel
                ) : dragging ? (
                  "Drop to upload"
                ) : (
                  <>
                    <span className="[@media(pointer:coarse)]:hidden">{copy.prompt}</span>
                    <span className="hidden [@media(pointer:coarse)]:inline">{copy.touchPrompt}</span>
                  </>
                )}
              </p>
              {hint && (
                <p id={hintId} className={cn(META, "mt-0.5")}>
                  {hint}
                </p>
              )}
            </div>
          </div>

          <Button
            ref={actionRef}
            variant="secondary"
            size="sm"
            disabled={disabled}
            loading={loading}
            loadingLabel={loadingLabel}
            aria-describedby={describedBy}
            onClick={(event) => {
              event.stopPropagation();
              openPicker();
            }}
          >
            {browseLabel ?? copy.browse}
          </Button>
        </div>
      )}

      {file && hint && !activeError && (
        <p id={hintId} className={cn(META, "mt-1.5")}>
          {hint}
        </p>
      )}

      <p id={errorId} aria-live="polite" className={cn("text-sm leading-5 text-danger", activeError ? "mt-1.5" : "hidden")}>
        {activeError}
      </p>

      {showSuccess && (
        <p id={successId} aria-live="polite" className="mt-1.5 flex items-center gap-1.5 text-sm leading-5 text-ok">
          <Check aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={1.5} />
          <span>{success}</span>
        </p>
      )}
    </div>
  );
}
