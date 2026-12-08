"use client";

import { useEffect, useState } from "react";

// Tells screen reader users how many startups a search or filter found. The
// live region lives in the /startups layout, which stays mounted while the
// results change; <Announce> in the results sends it the new count. The first
// count after the page loads isn't announced (the page itself says it).

let deliver: ((message: string) => void) | null = null;
let announcedOnce = false;

/** The polite live region. Render once, in the catalogue's layout. */
export function CatalogueAnnouncer() {
  const [message, setMessage] = useState("");
  useEffect(() => {
    deliver = setMessage;
    return () => {
      if (deliver === setMessage) deliver = null;
    };
  }, []);
  return (
    <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {message}
    </p>
  );
}

/** Announces `message` when it mounts. Give it a key per result set so each new set is announced. */
export function Announce({ message }: { message: string }) {
  useEffect(() => {
    if (!announcedOnce) {
      announcedOnce = true;
      return;
    }
    deliver?.(message);
  }, [message]);
  return null;
}
