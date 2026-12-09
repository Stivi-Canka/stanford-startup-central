"use client";

import { ImageUp, Trash2 } from "lucide-react";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { removeLogo, uploadLogo } from "@/app/dashboard/startup/logo/actions";
import type { ActionState } from "@/components/dashboard/founder/startup-model";
import { Button } from "@/components/paper/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/paper/menu";
import { LOGO_ACCEPT, LOGO_MAX_BYTES, LOGO_TYPES } from "@/lib/logos";
import { cn } from "@/lib/utils";

// "Change logo" under the mark: choosing a file uploads it at once (its own
// Server Action call, never part of the record's save), showing it in the
// mark and the folder while it goes. With a logo there, the button opens a
// menu: upload a new one, or remove it (after an inline confirm). The browser
// checks size and type first; the server checks again from the file's bytes.

const idle: ActionState = { status: "idle" };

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

export type LogoMessage = { tone: "error" | "ok"; text: string };

export function useLogoControl() {
  const [uploadState, uploadAction, uploading] = useActionState(uploadLogo, idle);
  const [removeState, removeAction, removing] = useActionState(removeLogo, idle);
  const inputRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const wantsConfirm = useRef(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [message, setMessage] = useState<LogoMessage | null>(null);
  const [confirming, setConfirming] = useState(false);

  // A new answer from either action: drop the local preview (the stored logo
  // takes over on success) and say what happened.
  const [seen, setSeen] = useState({ uploadState, removeState });
  if (seen.uploadState !== uploadState || seen.removeState !== removeState) {
    const answer = seen.uploadState !== uploadState ? uploadState : removeState;
    if (seen.uploadState !== uploadState) setPreview(null);
    setSeen({ uploadState, removeState });
    if (answer.status === "error") setMessage({ tone: "error", text: answer.message ?? "Couldn't change your logo. Please try again." });
    else if (answer.status === "success" && answer.message) setMessage({ tone: "ok", text: answer.message });
  }

  // The preview is a blob: URL, released when it's replaced.
  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
  }, [confirming]);

  const pending = uploading || removing;

  function openPicker() {
    setMessage(null);
    inputRef.current?.click();
  }

  function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const problem = checkFile(file);
    if (problem) {
      setMessage({ tone: "error", text: problem });
      return;
    }
    setMessage(null);
    setConfirming(false);
    setPreview(URL.createObjectURL(file));
    const formData = new FormData();
    formData.set("logo", file);
    startTransition(() => uploadAction(formData));
  }

  /** `from`: where focus goes back to when the confirm closes (the menu's trigger). */
  function askRemove(from: HTMLElement | null) {
    returnFocus.current = from;
    setMessage(null);
    setConfirming(true);
  }

  function cancelRemove() {
    setConfirming(false);
    returnFocus.current?.focus();
  }

  function remove() {
    setConfirming(false);
    returnFocus.current?.focus();
    startTransition(() => removeAction(new FormData()));
  }

  /** The hidden picker. Render it once. */
  const input = (
    <input
      ref={inputRef}
      type="file"
      accept={LOGO_ACCEPT}
      tabIndex={-1}
      aria-hidden="true"
      className="sr-only"
      onChange={onFile}
    />
  );

  return {
    preview,
    message,
    pending,
    uploading,
    removing,
    confirming,
    confirmRef,
    wantsConfirm,
    input,
    openPicker,
    askRemove,
    cancelRemove,
    remove,
  };
}

export type LogoControl = ReturnType<typeof useLogoControl>;

/** "Add logo", or "Change logo" with a menu when there is one. Disabled until the startup exists. */
export function LogoButton({
  logo,
  hasLogo,
  disabled,
  className,
}: {
  logo: LogoControl;
  hasLogo: boolean;
  disabled?: boolean;
  className?: string;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const busy = logo.uploading ? "Uploading…" : logo.removing ? "Removing…" : null;
  if (!hasLogo || disabled || busy) {
    return (
      <Button variant="quiet" size="xs" disabled={disabled || logo.pending} onClick={logo.openPicker} className={className}>
        {busy ?? (hasLogo ? "Change logo" : "Add logo")}
      </Button>
    );
  }
  return (
    <Menu>
      <MenuTrigger asChild>
        <Button ref={triggerRef} variant="quiet" size="xs" className={cn("data-[state=open]:bg-paper-wash", className)}>
          Change logo
        </Button>
      </MenuTrigger>
      <MenuContent
        onCloseAutoFocus={(event) => {
          // Removing asks first: focus goes to the confirm button instead.
          if (logo.wantsConfirm.current) {
            logo.wantsConfirm.current = false;
            event.preventDefault();
          }
        }}
      >
        <MenuItem onSelect={logo.openPicker}>
          <ImageUp aria-hidden="true" strokeWidth={1.5} />
          Upload a new logo
        </MenuItem>
        <MenuItem
          onSelect={() => {
            logo.wantsConfirm.current = true;
            logo.askRemove(triggerRef.current);
          }}
          className="text-danger [&>svg]:text-danger"
        >
          <Trash2 aria-hidden="true" strokeWidth={1.5} />
          Remove logo
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

/** Under the head: the remove confirm, and what the last logo action said. */
export function LogoStatus({ logo }: { logo: LogoControl }) {
  return (
    <>
      {logo.input}
      {logo.confirming && (
        <div
          role="group"
          aria-label="Remove the logo"
          className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[2px] border border-rule bg-paper-board px-4 py-3 sm:ml-[112px]"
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
            <Button ref={logo.confirmRef} variant="danger" size="xs" onClick={logo.remove}>
              Remove logo
            </Button>
          </span>
        </div>
      )}
      <p
        aria-live="polite"
        className={cn(
          "text-sm leading-5 sm:pl-[112px]",
          logo.message ? "mt-3" : "sr-only",
          logo.message?.tone === "error" ? "text-danger" : "text-ok",
        )}
      >
        {logo.message?.text}
      </p>
    </>
  );
}
