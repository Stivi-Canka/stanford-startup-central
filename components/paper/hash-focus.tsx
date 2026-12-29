"use client";

import { useHashFocus } from "./use-hash-focus";

/** Follows the page's #hash once its sections are on the page: render it inside the content that streams in. */
export function HashFocus() {
  useHashFocus();
  return null;
}
