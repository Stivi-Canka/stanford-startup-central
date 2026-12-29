// Locks page scrolling while an overlay (a dialog, the phone menu, the About
// panel, the dossier) is open, keeping the scrollbar's space so the page behind
// doesn't shift sideways. Overlays can stack, so the lock counts its holders and
// lets go when the last one does. Each lock() returns its own release, safe to
// call twice.

let holders = 0;
let saved = { overflow: "", paddingRight: "" };

export function lockScroll(): () => void {
  const root = document.documentElement;
  if (holders++ === 0) {
    saved = { overflow: root.style.overflow, paddingRight: root.style.paddingRight };
    const gap = window.innerWidth - root.clientWidth;
    root.style.overflow = "hidden";
    if (gap > 0) root.style.paddingRight = `${gap}px`;
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--holders === 0) {
      root.style.overflow = saved.overflow;
      root.style.paddingRight = saved.paddingRight;
    }
  };
}
