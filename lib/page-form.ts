"use client";

import { useId, useLayoutEffect } from "react";

// The three page forms (DESIGN.md §2, §8):
// - "home": full-screen Stanford scene
// - "masthead": full-width sky band (height --mh) above full-width paper
// - "card": muted full-viewport sky backdrop with a centered compact paper card
//
// React 19.3 flushes layout effects synchronously inside document.startViewTransition's
// update callback, before the browser captures the new snapshots and starts animations.
// <PageForm> updates html[data-form], sets html[data-vt] and html[data-vt-from] ONLY
// while a view transition is active (`:active-view-transition`) so browser Back/Forward
// (popstate) never leaves stale transition attributes behind, and notifies subscribers
// (Backdrop) synchronously in the same commit.

export type PageFormKind = "home" | "masthead" | "card";

export type PageFormListener = (form: PageFormKind, prev: PageFormKind | null) => void;

const VT_CLEAR_MS = 900;

let currentForm: PageFormKind | null = null;
let currentOwnerId: string | null = null;
let clearTimer = 0;

const listeners = new Set<PageFormListener>();

function isActiveViewTransition(root: HTMLElement): boolean {
  try {
    return root.matches(":active-view-transition");
  } catch {
    return false;
  }
}

function clearVtAttributes(root: HTMLElement) {
  window.clearTimeout(clearTimer);
  clearTimer = 0;
  delete root.dataset.vt;
  delete root.dataset.vtFrom;
}

/** The active page form (defaults to "masthead" before the first PageForm mounts). */
export function getPageForm(): PageFormKind {
  return currentForm ?? "masthead";
}

/**
 * Subscribe to page-form transitions. Called synchronously inside PageForm's
 * useLayoutEffect (inside startViewTransition's update callback when a view
 * transition is running). Returns an unsubscribe function.
 */
export function subscribePageForm(fn: PageFormListener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function commitPageForm(form: PageFormKind, ownerId: string) {
  // Ignore React Strict Mode's synchronous cleanup+re-setup for the same mounted instance.
  if (currentOwnerId === ownerId && currentForm === form) return;

  const prev = currentForm;
  const isNavigation = prev !== null;

  currentForm = form;
  currentOwnerId = ownerId;

  const root = document.documentElement;
  root.dataset.form = form;

  if (isNavigation && isActiveViewTransition(root)) {
    const vt = `${prev}-${form}`;
    root.dataset.vtFrom = prev;
    root.dataset.vt = vt;

    window.clearTimeout(clearTimer);
    clearTimer = window.setTimeout(() => {
      if (root.dataset.vt === vt) {
        delete root.dataset.vt;
        delete root.dataset.vtFrom;
      }
    }, VT_CLEAR_MS);
  } else {
    clearVtAttributes(root);
  }

  listeners.forEach((fn) => fn(form, prev));
}

/**
 * Declares the current page's form for CSS view transitions and the shared Backdrop.
 * Render at the top of each page wrapper (MastheadPage, CardPage, Hero). Renders nothing.
 */
export function PageForm({ form }: { form: PageFormKind }): null {
  const ownerId = useId();

  useLayoutEffect(() => {
    commitPageForm(form, ownerId);
  }, [form, ownerId]);

  return null;
}
