"use client";

import { Download } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { getResumeSignedUrl, type ResumeActionState } from "@/app/actions/resumes";
import { Button } from "@/components/paper/button";
import { FileUpload, type UploadedFileInfo } from "@/components/paper/file-upload";
import { RelativeTime } from "@/components/paper/relative-time";
import { H2, META, SMALL } from "@/components/paper/tokens";
import { RESUME_ACCEPT, RESUME_MAX_BYTES, RESUME_MIME } from "@/lib/resumes";
import { removeResumeFile, uploadResumeFile } from "@/lib/resume-upload";
import { cn } from "@/lib/utils";
import { PROFILE_REVEAL } from "./shared";

// Private student PDF resume upload/download/remove section (#resume).
// Uses private bucket `resumes`: the browser uploads straight to the bucket and
// the server verifies PDF magic bytes (lib/resume-upload.ts, app/actions/resumes.ts),
// max 5 MB, owner-only 60s signed download URLs.

const INITIAL: ResumeActionState = { status: "idle" };

const uploadStep = (_prev: ResumeActionState, file: File) => uploadResumeFile(file);
const removeStep = () => removeResumeFile();

export function ResumeControl({
  initialName,
  initialUploadedAt,
}: {
  initialName: string | null;
  initialUploadedAt: string | null;
}) {
  const router = useRouter();
  const [uploadState, uploadAction, uploading] = useActionState(uploadStep, INITIAL);
  const [removeState, removeAction, removing] = useActionState(removeStep, INITIAL);
  const [resumeName, setResumeName] = useState<string | null>(initialName);
  const [uploadedAt, setUploadedAt] = useState<string | null>(initialUploadedAt);
  const [localSize, setLocalSize] = useState<number | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [retryKind, setRetryKind] = useState<"upload" | "remove" | "download" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const lastFileRef = useRef<File | null>(null);

  const lastUploadRef = useRef(uploadState);
  useEffect(() => {
    if (lastUploadRef.current === uploadState) return;
    lastUploadRef.current = uploadState;
    if (uploadState.status === "ok") {
      if (uploadState.resumeName !== undefined) setResumeName(uploadState.resumeName);
      if (uploadState.resumeUploadedAt !== undefined) setUploadedAt(uploadState.resumeUploadedAt);
      lastFileRef.current = null;
      setRetryKind(null);
      // FileUpload answers in place, so success doesn't also toast.
      setMessage({ tone: "ok", text: uploadState.message ?? "Saved" });
      router.refresh();
    } else if (uploadState.status === "error") {
      // The stored file didn't change, so drop the size of the rejected one.
      setLocalSize(null);
      const text = uploadState.message ?? "Couldn't upload your resume. Please try again.";
      setMessage({ tone: "error", text });
      setRetryKind(lastFileRef.current ? "upload" : null);
    }
  }, [uploadState, router]);

  const lastRemoveRef = useRef(removeState);
  useEffect(() => {
    if (lastRemoveRef.current === removeState) return;
    lastRemoveRef.current = removeState;
    if (removeState.status === "ok") {
      setResumeName(null);
      setUploadedAt(null);
      setLocalSize(null);
      lastFileRef.current = null;
      setRetryKind(null);
      setMessage({ tone: "ok", text: removeState.message ?? "Resume removed" });
      router.refresh();
    } else if (removeState.status === "error") {
      const text = removeState.message ?? "Couldn't remove your resume. Please try again.";
      setMessage({ tone: "error", text });
      setRetryKind("remove");
    }
  }, [removeState, router]);

  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
  }, [confirming]);

  const pending = uploading || removing;

  /** The confirm row (or Retry) is about to go away: hand focus to one of the upload's own buttons. */
  const focusAction = (action: "remove" | "replace") =>
    sectionRef.current?.querySelector<HTMLElement>(`[data-upload-action="${action}"]`)?.focus();

  function cancelRemove() {
    focusAction("remove");
    setConfirming(false);
  }

  function handleSelect(file: File) {
    if (pending) return;
    lastFileRef.current = file;
    setMessage(null);
    setRetryKind(null);
    setConfirming(false);
    setLocalSize(file.size);
    startTransition(() => uploadAction(file));
  }

  function handleReject(reason: string) {
    lastFileRef.current = null;
    setRetryKind(null);
    setMessage({ tone: "error", text: reason });
  }

  function confirmRemove() {
    if (pending) return;
    focusAction("replace");
    setConfirming(false);
    setMessage(null);
    setRetryKind(null);
    startTransition(() => removeAction());
  }

  async function handleDownload() {
    if (downloading || pending) return;
    setDownloading(true);
    setMessage(null);
    setRetryKind(null);
    try {
      const result = await getResumeSignedUrl().catch(
        () => ({ ok: false, error: "Couldn't open your resume. Please try again." }) as const,
      );
      if (!result.ok) {
        setMessage({ tone: "error", text: result.error });
        setRetryKind("download");
        return;
      }
      // The signed URL is served as an attachment, so the page stays put.
      // Same-tab navigation avoids Safari's pop-up blocker after the await.
      window.location.assign(result.url);
    } finally {
      setDownloading(false);
    }
  }

  function handleRetry() {
    if (pending || downloading) return;
    focusAction("replace");
    if (retryKind === "upload" && lastFileRef.current) {
      handleSelect(lastFileRef.current);
    } else if (retryKind === "remove") {
      confirmRemove();
    } else if (retryKind === "download") {
      void handleDownload();
    }
  }

  const fileInfo: UploadedFileInfo | null = resumeName
    ? {
        name: resumeName,
        size: localSize,
        meta: uploadedAt ? "PDF" : "Saved",
      }
    : null;

  return (
    <section ref={sectionRef} id="resume" aria-labelledby="resume-heading" className="scroll-mt-8 border-t border-rule pt-8">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div>
          <h2 id="resume-heading" className={H2}>
            Resume
          </h2>
          <p className={`${SMALL} mt-1.5 text-ink-2`}>Private unless you share it.</p>
        </div>
        {resumeName && uploadedAt && <RelativeTime date={uploadedAt} prefix="Uploaded" className={META} />}
      </div>

      <FileUpload
        kind="pdf"
        accept={RESUME_ACCEPT}
        acceptedTypes={[RESUME_MIME]}
        maxBytes={RESUME_MAX_BYTES}
        hint={"PDF only, up to 5\u00a0MB."}
        file={fileInfo}
        onSelect={handleSelect}
        onReject={handleReject}
        onRemove={resumeName ? () => setConfirming(true) : undefined}
        fileAction={
          resumeName ? (
            <Button
              variant="secondary"
              size="xs"
              loading={downloading}
              loadingLabel="Opening…"
              aria-disabled={pending || undefined}
              onClick={handleDownload}
            >
              <Download aria-hidden="true" strokeWidth={1.5} />
              Download
            </Button>
          ) : undefined
        }
        loading={pending}
        loadingLabel={removing ? "Removing…" : "Uploading…"}
        error={message?.tone === "error" ? message.text : null}
        success={message?.tone === "ok" ? message.text : null}
        browseLabel="Upload PDF"
        replaceLabel="Replace"
        removeLabel="Remove"
      />

      {message?.tone === "error" && retryKind && !pending && !downloading && (
        <div className="mt-2">
          <Button type="button" variant="secondary" size="xs" onClick={handleRetry}>
            Retry
          </Button>
        </div>
      )}

      {confirming && (
        <div
          role="group"
          aria-label="Remove your resume"
          className={cn(
            "mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-paper border border-rule bg-paper-board px-4 py-3",
            PROFILE_REVEAL,
          )}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              cancelRemove();
            }
          }}
        >
          <p className="mr-auto text-sm leading-5 text-ink">
            Remove your uploaded resume?
          </p>
          <span className="flex gap-2">
            <Button variant="quiet" size="xs" onClick={cancelRemove}>
              Cancel
            </Button>
            <Button ref={confirmRef} variant="danger" size="xs" onClick={confirmRemove}>
              Remove resume
            </Button>
          </span>
        </div>
      )}
    </section>
  );
}
