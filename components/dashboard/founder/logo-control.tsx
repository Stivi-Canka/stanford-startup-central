"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { removeLogo, uploadLogo } from "@/app/dashboard/startup/logo/actions";
import type { ActionState } from "@/components/dashboard/founder/startup-model";
import { Button } from "@/components/paper/button";
import { FileUpload, type UploadedFileInfo } from "@/components/paper/file-upload";
import { useToast } from "@/components/paper/toast";
import { LOGO_ACCEPT, LOGO_MAX_BYTES, LOGO_TYPES, logoUrl } from "@/lib/logos";

// Logo upload control powered by the shared Paper <FileUpload> component
// (drag-and-drop + browse + preview + replace + inline remove confirmation).
// Uploads and removals run immediately via app/dashboard/startup/logo/actions.ts
// (preserving server-side byte sniffing, 1 MB cap, and storage cleanup), while
// showing a live blob preview in StartupMark and StartupFolder as it uploads.

const idle: ActionState = { status: "idle" };
const ACCEPTED_LOGO_TYPES = Object.keys(LOGO_TYPES);

export type LogoMessage = { tone: "error" | "ok"; text: string };

export function useLogoControl() {
  const { toast } = useToast();
  const [uploadState, uploadAction, uploading] = useActionState(uploadLogo, idle);
  const [removeState, removeAction, removing] = useActionState(removeLogo, idle);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [selectedMeta, setSelectedMeta] = useState<{ name: string; size: number } | null>(null);
  const [message, setMessage] = useState<LogoMessage | null>(null);
  const [confirming, setConfirming] = useState(false);

  // Sync action responses cleanly (dropping local blob preview once the stored logo updates).
  const [seen, setSeen] = useState({ uploadState, removeState });
  const [toastQueue, setToastQueue] = useState<LogoMessage | null>(null);
  if (seen.uploadState !== uploadState || seen.removeState !== removeState) {
    const answer = seen.uploadState !== uploadState ? uploadState : removeState;
    if (seen.uploadState !== uploadState) setPreview(null);
    if (seen.removeState !== removeState && removeState.status === "success") {
      setSelectedMeta(null);
    }
    setSeen({ uploadState, removeState });
    if (answer.status === "error") {
      const next: LogoMessage = {
        tone: "error",
        text: answer.message ?? "Couldn't change your logo. Please try again.",
      };
      setMessage(next);
      setToastQueue(next);
    } else if (answer.status === "success" && answer.message) {
      const next: LogoMessage = { tone: "ok", text: answer.message };
      setMessage(next);
      setToastQueue(next);
    }
  }

  useEffect(() => {
    if (!toastQueue) return;
    toast({
      message: toastQueue.text,
      tone: toastQueue.tone === "error" ? "danger" : "ok",
    });
    setToastQueue(null);
  }, [toastQueue, toast]);

  // Release blob preview URLs when replaced or unmounted.
  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
  }, [confirming]);

  const pending = uploading || removing;

  function uploadFile(file: File) {
    setMessage(null);
    setConfirming(false);
    setSelectedMeta({ name: file.name, size: file.size });
    setPreview(URL.createObjectURL(file));
    const formData = new FormData();
    formData.set("logo", file);
    startTransition(() => uploadAction(formData));
  }

  function handleReject(reason: string) {
    setMessage({ tone: "error", text: reason });
  }

  function askRemove() {
    setMessage(null);
    setConfirming(true);
  }

  function cancelRemove() {
    setConfirming(false);
  }

  function confirmRemove() {
    setConfirming(false);
    startTransition(() => removeAction(new FormData()));
  }

  return {
    preview,
    selectedMeta,
    message,
    pending,
    uploading,
    removing,
    confirming,
    confirmRef,
    uploadFile,
    handleReject,
    askRemove,
    cancelRemove,
    confirmRemove,
  };
}

export type LogoControl = ReturnType<typeof useLogoControl>;

/** Reusable paper FileUpload block for startup logos with inline remove confirmation. */
export function LogoUploadField({
  logo,
  logoPath,
  disabled,
  className,
}: {
  logo: LogoControl;
  logoPath: string | null | undefined;
  disabled?: boolean;
  className?: string;
}) {
  const storedUrl = logoUrl(logoPath);
  const previewUrl = logo.preview ?? storedUrl;
  const hasLogo = Boolean(logoPath || logo.preview);

  const fileInfo: UploadedFileInfo | null = hasLogo
    ? {
        name: logo.selectedMeta?.name ?? "Startup logo",
        size: logo.selectedMeta?.size ?? null,
        meta: storedUrl && !logo.preview ? "Uploaded" : null,
        previewUrl,
      }
    : null;

  return (
    <div className={className}>
      <FileUpload
        kind="image"
        accept={LOGO_ACCEPT}
        acceptedTypes={ACCEPTED_LOGO_TYPES}
        maxBytes={LOGO_MAX_BYTES}
        hint={disabled ? "Create your startup first to upload a logo." : "PNG, JPEG or WebP, up to 1 MB."}
        file={fileInfo}
        onSelect={logo.uploadFile}
        onReject={logo.handleReject}
        onRemove={logoPath ? logo.askRemove : undefined}
        loading={logo.pending}
        loadingLabel={logo.removing ? "Removing…" : "Uploading…"}
        error={logo.message?.tone === "error" ? logo.message.text : null}
        success={logo.message?.tone === "ok" ? logo.message.text : null}
        disabled={disabled}
        browseLabel="Add logo"
        replaceLabel="Replace"
        removeLabel="Remove"
      />

      {logo.confirming && (
        <div
          role="group"
          aria-label="Remove the logo"
          className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-paper border border-rule bg-paper-board px-4 py-3"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              logo.cancelRemove();
            }
          }}
        >
          <p className="mr-auto text-sm leading-5 text-ink">Remove the logo? Your emblem shows instead.</p>
          <span className="flex gap-2">
            <Button variant="quiet" size="xs" onClick={logo.cancelRemove}>
              Cancel
            </Button>
            <Button ref={logo.confirmRef} variant="danger" size="xs" onClick={logo.confirmRemove}>
              Remove logo
            </Button>
          </span>
        </div>
      )}
    </div>
  );
}
