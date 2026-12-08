/**
 * Ref-counted body scroll lock (2026-12-08).
 *
 * Several components lock body scroll at once — the homepage panel
 * manager, the catalogue popups, the mobile menu — and each used to
 * save `document.body.style.overflow` and restore it in its own
 * cleanup. When two holders unmounted in the same commit (clicking
 * "Voir la couleur" inside the Collection popup navigates away from
 * the homepage), the popup's cleanup restored the value it had saved
 * ("hidden") after the homepage's cleanup had already restored "",
 * leaving the new page frozen until a full reload. Counting holders
 * makes the release order-independent: the lock is only released when
 * the last holder lets go.
 */
let lockCount = 0;
let savedOverflow = "";

export function lockBodyScroll(): () => void {
  if (typeof document === "undefined") return () => {};
  if (lockCount === 0) {
    savedOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  lockCount += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount === 0) {
      document.body.style.overflow = savedOverflow;
    }
  };
}
