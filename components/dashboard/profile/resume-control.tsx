"use client";

import { Download } from "lucide-react";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { getResumeSignedUrl, type ResumeActionState } from "@/app/actions/resumes";
import { Button } from "@/components/paper/button";
import { FileUpload, type UploadedFileInfo } from "@/components/paper/file-upload";
import { useToast } from "@/components/paper/toast";
import { H2, META } from "@/components/paper/tokens";
import { RESUME_ACCEPT, RESUME_MAX_BYTES, RESUME_MIME } from "@/lib/resumes";
import { removeResumeFile, uploadResumeFile } from "@/lib/resume-upload";
import { formatDate } from "@/lib/startups";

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
  const { toast } = useToast();
  const [uploadState, uploadAction, uploading] = useActionState(uploadStep, INITIAL);
  const [removeState, removeAction, removing] = useActionState(removeStep, INITIAL);
  const [resumeName, setResumeName] = useState<string | null>(initialName);
  const [uploadedAt, setUploadedAt] = useState<string | null>(initialUploadedAt);
  const [localSize, setLocalSize] = useState<number | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);

  const [seen, setSeen] = useState({ uploadState, removeState });
  const [toastQueue, setToastQueue] = useState<{ tone: "ok" | "danger"; text: string } | null>(null);
  if (seen.uploadState !== uploadState || seen.removeState !== removeState) {
    const isUpload = seen.uploadState !== uploadState;
    const answer = isUpload ? uploadState : removeState;
    setSeen({ uploadState, removeState });
    if (answer.status === "ok") {
      if (isUpload) {
        if (answer.resumeName !== undefined) setResumeName(answer.resumeName);
        if (answer.resumeUploadedAt !== undefined) setUploadedAt(answer.resumeUploadedAt);
      } else {
        setResumeName(null);
        setUploadedAt(null);
        setLocalSize(null);
      }
      const text = answer.message ?? (isUpload ? "Resume uploaded." : "Resume removed.");
      setMessage({ tone: "ok", text });
      setToastQueue({ tone: "ok", text });
    } else if (answer.status === "error") {
      // The stored file didn't change, so drop the size of the rejected one.
      if (isUpload) setLocalSize(null);
      const text = answer.message ?? "Couldn't update your resume. Please try again.";
      setMessage({ tone: "error", text });
      setToastQueue({ tone: "danger", text });
    }
  }

  useEffect(() => {
    if (!toastQueue) return;
    toast({ message: toastQueue.text, tone: toastQueue.tone });
    setToastQueue(null);
  }, [toastQueue, toast]);

  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
  }, [confirming]);

  const pending = uploading || removing;

  function handleSelect(file: File) {
    setMessage(null);
    setConfirming(false);
    setLocalSize(file.size);
    startTransition(() => uploadAction(file));
  }

  function handleReject(reason: string) {
    setMessage({ tone: "error", text: reason });
  }

  function confirmRemove() {
    setConfirming(false);
    startTransition(() => removeAction());
  }

  async function handleDownload() {
    if (downloading || pending) return;
    setDownloading(true);
    setMessage(null);
    try {
      const result = await getResumeSignedUrl().catch(
        () => ({ ok: false, error: "Couldn't open your resume. Please try again." }) as const,
      );
      if (!result.ok) {
        setMessage({ tone: "error", text: result.error });
        toast({ message: result.error, tone: "danger" });
        return;
      }
      // The signed URL is served as an attachment, so the page stays put.
      // Same-tab navigation avoids Safari's pop-up blocker after the await.
      window.location.assign(result.url);
    } finally {
      setDownloading(false);
    }
  }

  const fileInfo: UploadedFileInfo | null = resumeName
    ? {
        name: resumeName,
        size: localSize,
        meta: uploadedAt ? `Uploaded ${formatDate(uploadedAt)}` : "Uploaded",
      }
    : null;

  return (
    <section id="resume" aria-labelledby="resume-heading" className="scroll-mt-8 border-t border-rule pt-8">
      <div className="mb-4">
        <h2 id="resume-heading" className={H2}>
          Resume
        </h2>
        <p className={`${META} mt-1.5`}>
          Private to your account. Only you can view or download your resume.
        </p>
      </div>

      <FileUpload
        kind="pdf"
        accept={RESUME_ACCEPT}
        acceptedTypes={[RESUME_MIME]}
        maxBytes={RESUME_MAX_BYTES}
        hint="PDF only, up to 5 MB."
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
              disabled={pending}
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

      {confirming && (
        <div
          role="group"
          aria-label="Remove your resume"
          className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-paper border border-rule bg-paper-board px-4 py-3"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              setConfirming(false);
            }
          }}
        >
          <p className="mr-auto text-sm leading-5 text-ink">
            Remove your resume? You can upload a new PDF anytime.
          </p>
          <span className="flex gap-2">
            <Button variant="quiet" size="xs" onClick={() => setConfirming(false)}>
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
