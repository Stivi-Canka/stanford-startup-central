"use client";

import { Printer } from "lucide-react";
import { buttonClass } from "./button";

/** Quiet desktop-only action to print or save a startup dossier as a one-page PDF. */
export function PrintDossierButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      title="Print or save as PDF"
      className={buttonClass({
        variant: "quiet",
        size: "sm",
        className: `hidden sm:inline-flex print:hidden ${className ?? ""}`.trim(),
      })}
    >
      <Printer aria-hidden="true" strokeWidth={1.5} />
      Print
    </button>
  );
}
