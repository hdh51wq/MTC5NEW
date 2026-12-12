"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { BOUTIQUE_PRODUCTS } from "@/data/boutiqueProducts";
import { STORY_PIECE_IDS, STORY_VIDEOS } from "@/data/stoneGallery";
import { lockBodyScroll } from "@/lib/scrollLock";
import type { Locale } from "@/types/content";

// Stories (2026-12-12, user): 4 Instagram-style story circles under
// the stone name on the product page. Each opens a full-screen story
// with a video of the piece in this stone; tap or swipe to move
// through them, progress bars on top, auto-advance like Instagram.
// The same 4 pieces on every stone (see src/data/stoneGallery.ts);
// the videos are online placeholders until the user supplies the
// real product videos. A story never runs longer than 8 seconds,
// even when the placeholder video is longer.
const STORY_MAX_SECONDS = 8;

export default function StoneStories({
  stoneSlug,
  locale,
}: {
  stoneSlug: string;
  locale: Locale;
}) {
  const t = useTranslations("stoneGallery");
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const touchStartX = useRef<number | null>(null);

  const pieces = STORY_PIECE_IDS.map((id) =>
    BOUTIQUE_PRODUCTS.find((piece) => piece.id === id),
  ).filter((piece): piece is NonNullable<typeof piece> => Boolean(piece));

  const close = useCallback(() => setOpenIndex(null), []);
  const goNext = useCallback(() => {
    setOpenIndex((index) => {
      if (index === null) return null;
      return index + 1 >= pieces.length ? null : index + 1;
    });
  }, [pieces.length]);
  const goPrev = useCallback(() => {
    setOpenIndex((index) => {
      if (index === null) return null;
      return Math.max(0, index - 1);
    });
  }, []);

  // Scroll lock + keyboard while the viewer is open.
  useEffect(() => {
    if (openIndex === null) return;
    const unlock = lockBodyScroll();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key === "ArrowRight") goNext();
      if (event.key === "ArrowLeft") goPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      unlock();
      window.removeEventListener("keydown", onKey);
    };
  }, [openIndex, close, goNext, goPrev]);

  // Progress bar + auto-advance, driven by the video clock.
  useEffect(() => {
    if (openIndex === null) return;
    setProgress(0);
    let raf = 0;
    const tick = () => {
      const video = videoRef.current;
      if (video && video.duration > 0) {
        const cap = Math.min(video.duration, STORY_MAX_SECONDS);
        setProgress(Math.min(1, video.currentTime / cap));
        if (video.currentTime >= cap || video.ended) {
          goNext();
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [openIndex, goNext]);

  const pieceName = (piece: (typeof pieces)[number]) =>
    locale === "fr" ? piece.nameFr : piece.nameEn;
  // Short label under the circle: the piece's own name (Kibyra,
  // Simena, Lagine, Perge) — the last word of the full name.
  const pieceShortName = (piece: (typeof pieces)[number]) =>
    pieceName(piece).split(" ").pop() ?? pieceName(piece);

  const openPiece = openIndex !== null ? pieces[openIndex] : null;

  return (
    <>
      <div className="mt-6 flex items-start gap-5">
        {pieces.map((piece, index) => (
          <button
            key={piece.id}
            type="button"
            onClick={() => setOpenIndex(index)}
            aria-label={pieceName(piece)}
            className="group flex flex-col items-center gap-2 focus:outline-none"
          >
            <span className="block rounded-full bg-gradient-to-tr from-brand-orange via-[#d62976] to-[#962fbf] p-[3px] transition-transform duration-300 group-hover:scale-105">
              <span className="relative block h-16 w-16 overflow-hidden rounded-full border-2 border-white md:h-[72px] md:w-[72px]">
                {/* Plain img, not next/image: the layer host
                    (mtc-layers.pages.dev) is not in remotePatterns,
                    same as the Boutique cards. */}
                <img
                  src={piece.layerUrl(stoneSlug)}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </span>
            </span>
            <span className="text-xs font-medium text-brand-dark/80">
              {pieceShortName(piece)}
            </span>
          </button>
        ))}
      </div>

      {openPiece && openIndex !== null ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95"
          role="dialog"
          aria-modal="true"
          aria-label={pieceName(openPiece)}
          onTouchStart={(event) => {
            touchStartX.current = event.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(event) => {
            const startX = touchStartX.current;
            touchStartX.current = null;
            if (startX === null) return;
            const deltaX = (event.changedTouches[0]?.clientX ?? startX) - startX;
            if (deltaX <= -40) goNext();
            else if (deltaX >= 40) goPrev();
          }}
        >
          <div className="relative h-full w-full overflow-hidden bg-black sm:h-[92dvh] sm:w-auto sm:aspect-[9/16] sm:rounded-2xl">
            <video
              key={openPiece.id}
              ref={videoRef}
              src={STORY_VIDEOS[openPiece.id]}
              poster={openPiece.layerUrl(stoneSlug)}
              autoPlay
              muted
              playsInline
              className="absolute inset-0 h-full w-full object-cover"
            />
            {/* Progress bars */}
            <div className="absolute inset-x-3 top-3 z-20 flex gap-1.5">
              {pieces.map((piece, index) => (
                <span
                  key={piece.id}
                  className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30"
                >
                  <span
                    className="block h-full rounded-full bg-white"
                    style={{
                      width:
                        index < openIndex
                          ? "100%"
                          : index === openIndex
                            ? `${progress * 100}%`
                            : "0%",
                    }}
                  />
                </span>
              ))}
            </div>
            {/* Piece name + close */}
            <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-between bg-gradient-to-b from-black/60 to-transparent px-4 pb-10 pt-7">
              <p className="font-display text-lg font-bold text-white">
                {pieceName(openPiece)}
              </p>
              <button
                type="button"
                onClick={close}
                aria-label={t("close")}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-xl leading-none text-white transition hover:bg-white/30"
              >
                ×
              </button>
            </div>
            {/* Tap zones: left goes back, right goes forward */}
            <button
              type="button"
              aria-label={t("previous")}
              onClick={goPrev}
              className="absolute inset-y-0 left-0 z-10 w-[30%] cursor-pointer focus:outline-none"
            />
            <button
              type="button"
              aria-label={t("next")}
              onClick={goNext}
              className="absolute inset-y-0 right-0 z-10 w-[70%] cursor-pointer focus:outline-none"
            />
            {/* Link to the piece, above the tap zones */}
            {openPiece.configuratorHref ? (
              <div className="absolute inset-x-0 bottom-0 z-20 flex justify-center bg-gradient-to-t from-black/60 to-transparent px-4 pb-6 pt-12">
                <Link
                  href={openPiece.configuratorHref(locale)}
                  className="rounded-full bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-stone-900 transition hover:bg-brand-orange hover:text-white"
                >
                  {t("viewPiece")} →
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
