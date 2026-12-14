"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Scroll-hint visibility for a horizontally scrolling row (mobile
// fade + chevron): show the hint only while the row can actually
// scroll further right. Re-checked on mount, on scroll, on window
// resize, and after every render (row content can change width,
// e.g. products added/removed in the devis form).
export function useScrollHint<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [showHint, setShowHint] = useState(false);

  const check = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const canScroll = el.scrollWidth > el.clientWidth + 1;
    const atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 1;
    setShowHint(canScroll && !atEnd);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    check();
    el.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      el.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [check]);

  useEffect(check);

  return [ref, showHint] as const;
}
