"use client";

import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const { toast } = useToast();
  const [uploadState, uploadAction, uploading] = useActionState(uploadLogo, idle);
  const [removeState, removeAction, removing] = useActionState(removeLogo, idle);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const lastFileRef = useRef<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [selectedMeta, setSelectedMeta] = useState<{ name: string; size: number } | null>(null);
  const [message, setMessage] = useState<LogoMessage | null>(null);
  const [retryKind, setRetryKind] = useState<"upload" | "remove" | null>(null);
  const [confirming, setConfirming] = useState(false);

  const lastUploadRef = useRef(uploadState);
  useEffect(() => {
    if (lastUploadRef.current === uploadState) return;
    lastUploadRef.current = uploadState;
    setPreview(null);
    if (uploadState.status === "success") {
      lastFileRef.current = null;
      setRetryKind(null);
      const text = uploadState.message ?? "Saved";
      // FileUpload shows the answer inline, so no toast (DESIGN.md §6.7).
      setMessage({ tone: "ok", text });
      router.refresh();
    } else if (uploadState.status === "error") {
      const text = uploadState.message ?? "Couldn't upload your logo. Please try again.";
      setMessage({ tone: "error", text });
      setRetryKind(lastFileRef.current ? "upload" : null);
      toast({ message: text, tone: "danger" });
    }
  }, [uploadState, router, toast]);

  const lastRemoveRef = useRef(removeState);
  useEffect(() => {
    if (lastRemoveRef.current === removeState) return;
    lastRemoveRef.current = removeState;
    if (removeState.status === "success") {
      setSelectedMeta(null);
      lastFileRef.current = null;
      setRetryKind(null);
      const text = removeState.message ?? "Logo removed";
      setMessage({ tone: "ok", text });
      router.refresh();
    } else if (removeState.status === "error") {
      const text = removeState.message ?? "Couldn't remove your logo. Please try again.";
      setMessage({ tone: "error", text });
      setRetryKind("remove");
      toast({ message: text, tone: "danger" });
    }
  }, [removeState, router, toast]);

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
    if (pending) return;
    lastFileRef.current = file;
    setMessage(null);
    setRetryKind(null);
    setConfirming(false);
    setSelectedMeta({ name: file.name, size: file.size });
    setPreview(URL.createObjectURL(file));
    const formData = new FormData();
    formData.set("logo", file);
    startTransition(() => uploadAction(formData));
  }

  function handleReject(reason: string) {
    lastFileRef.current = null;
    setRetryKind(null);
    setMessage({ tone: "error", text: reason });
  }

  function askRemove() {
    setMessage(null);
    setRetryKind(null);
    setConfirming(true);
  }

  function cancelRemove() {
    setConfirming(false);
  }

  function confirmRemove() {
    if (pending) return;
    setConfirming(false);
    setMessage(null);
    setRetryKind(null);
    startTransition(() => removeAction(new FormData()));
  }

  function retry() {
    if (pending) return;
    if (retryKind === "upload" && lastFileRef.current) {
      uploadFile(lastFileRef.current);
    } else if (retryKind === "remove") {
      confirmRemove();
    }
  }

  return {
    preview,
    selectedMeta,
    message,
    canRetry: message?.tone === "error" && retryKind !== null,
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
    retry,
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
        meta: storedUrl && !logo.preview ? "Saved" : null,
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

      {logo.canRetry && !logo.pending && (
        <div className="mt-2">
          <Button type="button" variant="secondary" size="xs" onClick={logo.retry}>
            Retry
          </Button>
        </div>
      )}

      {logo.confirming && (
        <div
          role="group"
          aria-label="Remove the logo"
          className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-paper border border-rule bg-paper-board px-4 py-3 duration-150 ease-out animate-in fade-in-0 slide-in-from-top-1 motion-reduce:animate-none"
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
