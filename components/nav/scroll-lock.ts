// Locks page scrolling while an overlay (the phone menu, the About panel) is
// open. Overlays can stack, so the lock counts its holders and lets go when
// the last one does. Each lock() returns its own release, safe to call twice.

let holders = 0;
let saved = "";

export function lockScroll(): () => void {
  const root = document.documentElement;
  if (holders++ === 0) {
    saved = root.style.overflow;
    root.style.overflow = "hidden";
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--holders === 0) root.style.overflow = saved;
  };
}
