// Which folder opened the dossier overlay, remembered in this browser tab
// (module state survives client navigations). The overlay uses it to close
// with a history step back to the catalogue, and to return focus to the folder.
// Folders mark themselves with data-folder-link="<slug>" (StartupFolder).

let opener: { element: HTMLElement; slug: string } | null = null;

/** Called when a folder link is clicked (FolderGrid). */
export function rememberOpener(element: HTMLElement) {
  const slug = element.dataset.folderLink;
  if (slug) opener = { element, slug };
}

/**
 * Whether a folder in the catalogue opened an overlay in this tab, so the
 * entry before the overlay in history is the catalogue.
 */
export function openedFromCatalogue(): boolean {
  return opener !== null;
}

/** Rendered and not inside a hidden (display: none) page. */
const isShown = (element: HTMLElement) => element.isConnected && element.getClientRects().length > 0;

/**
 * Focus the folder that opened the overlay: the same element if it's still
 * shown, else a visible folder for the same startup. Does nothing otherwise.
 */
export function restoreOpenerFocus() {
  if (!opener) return;
  const { element, slug } = opener;
  let target: HTMLElement | undefined = isShown(element) ? element : undefined;
  if (!target) {
    const selector = `[data-folder-link="${CSS.escape(slug)}"]`;
    target = Array.from(document.querySelectorAll<HTMLElement>(selector)).find(isShown);
  }
  target?.focus({ preventScroll: true });
}
