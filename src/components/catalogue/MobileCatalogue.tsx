"use client";

// Mobile catalogue reader (2026-12-15, user: the book does not load
// on his phone). The desktop FlipBook downloads the 8.3 MB PDF plus
// the 1.4 MB pdf.js worker and renders all 50 pages as canvases at
// once, which stalls/exhausts mobile Safari. On phones we instead
// serve pre-rendered page images (public/catalogue-pages/page-XX.webp,
// ~90 KB each) and load only the current page, preloading its
// neighbours. Desktop keeps the FlipBook untouched.

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";

const TOTAL_PAGES = 50;

function pageSrc(page: number) {
  return `/catalogue-pages/page-${String(page).padStart(2, "0")}.webp`;
}

export default function MobileCatalogue({ pdfUrl = "/catalogue.pdf" }: { pdfUrl?: string }) {
  // Start on page 2 like the flipbook did (page 1 is the near-white cover).
  const [page, setPage] = useState(2);
  const [loaded, setLoaded] = useState(false);
  const touchX = useRef<number | null>(null);

  const go = useCallback((next: number) => {
    setPage(Math.min(TOTAL_PAGES, Math.max(1, next)));
  }, []);

  // Preload neighbours so swiping feels instant.
  useEffect(() => {
    setLoaded(false);
    [page - 1, page + 1].forEach((p) => {
      if (p >= 1 && p <= TOTAL_PAGES) {
        const img = new window.Image();
        img.src = pageSrc(p);
      }
    });
  }, [page]);

  return (
    <div className="flex w-full flex-col items-center">
      <div
        className="relative w-full overflow-hidden rounded-[20px] bg-[#f4f5f6] shadow-[0_0_24px_rgba(242,92,35,0.18),0_18px_50px_rgba(0,0,0,0.22)]"
        style={{ aspectRatio: "1351 / 974" }}
        onTouchStart={(e) => {
          touchX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (dx < -40) go(page + 1);
          else if (dx > 40) go(page - 1);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={page}
          src={pageSrc(page)}
          alt={`Catalogue — page ${page}`}
          className={`h-full w-full object-contain transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"}`}
          onLoad={() => setLoaded(true)}
          draggable={false}
        />
        {!loaded && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-1.5 w-32 overflow-hidden rounded-full bg-neutral-200">
              <div className="h-full w-full origin-left animate-[loading-bar_1.2s_infinite_ease-in-out] bg-brand-orange" />
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center gap-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => go(page - 1)}
          disabled={page <= 1}
          aria-label="Page précédente"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-stone-200 bg-white text-brand-dark shadow-sm transition active:scale-95 disabled:opacity-35"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <span className="min-w-16 text-center text-sm font-semibold text-brand-dark">
          {page} / {TOTAL_PAGES}
        </span>
        <button
          type="button"
          onClick={() => go(page + 1)}
          disabled={page >= TOTAL_PAGES}
          aria-label="Page suivante"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-stone-200 bg-white text-brand-dark shadow-sm transition active:scale-95 disabled:opacity-35"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
        <a
          href={pdfUrl}
          download="Catalogue-Marbrerie-Tunis-Carthage.pdf"
          aria-label="Télécharger le PDF"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-stone-200 bg-white text-brand-dark shadow-sm transition active:scale-95"
        >
          <Download className="h-5 w-5" />
        </a>
      </div>
    </div>
  );
}
