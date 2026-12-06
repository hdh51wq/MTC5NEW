"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";

// Slide order (2026-11-29): image 4 moved to position 2, image 2 to position 4.
const HERO_SLIDES = ["/4.jpg", "/3.jpg", "/2.jpg"] as const;
const SLIDE_INTERVAL = 5000;

interface HeroProps {
  isActive?: boolean;
  onNext?: () => void;
}

export default function Hero({ isActive = true }: HeroProps) {
  const t = useTranslations("hero");
  const [currentSlide, setCurrentSlide] = useState(0);

  // Auto-advance with a timeout that resets on every slide change
  // (manual navigation included), so the 5 s timer — and the progress
  // line under the button — always starts from 0 on the new slide.
  useEffect(() => {
    if (!isActive) return;
    const timer = setTimeout(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, SLIDE_INTERVAL);

    return () => clearTimeout(timer);
  }, [isActive, currentSlide]);

  const goToPreviousSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const goToNextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const handleBrowseCollection = () => {
    window.dispatchEvent(new CustomEvent("mtc-open-collection"));
  };

  return (
    <div
      className="relative flex h-full min-h-[100dvh] w-full items-center justify-center overflow-hidden"
    >
      <div className="absolute inset-0">
        {HERO_SLIDES.map((src, index) => (
          <div
            key={src}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              index === currentSlide ? "opacity-100" : "opacity-0"
            }`}
          >
            <Image
              src={src}
              alt=""
              fill
              priority={index === 0}
              className="object-cover"
              sizes="100vw"
            />
          </div>
        ))}
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/70" />

      {/* Slide arrows sit BESIDE the fixed side bars, not behind them.
          The social bar (left, z-40) and the panel dots (right, z-40)
          both sit at top-1/2 at the screen edges, so arrows at
          left-4/right-4 with z-10 were hidden behind them. The left
          arrow is now 80px in on desktop (social bar ends at 64px);
          the right arrow is 64px in on mobile and 80px on desktop
          (panel dots end at ~52px mobile / ~68px desktop). */}
      <button
        type="button"
        onClick={goToPreviousSlide}
        aria-label="Image précédente"
        className="absolute left-4 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-black/20 text-2xl text-white/90 backdrop-blur-sm transition-colors hover:border-brand-orange hover:bg-black/40 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange md:left-20"
      >
        <span aria-hidden="true">‹</span>
      </button>

      <button
        type="button"
        onClick={goToNextSlide}
        aria-label="Image suivante"
        className="absolute right-16 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-black/20 text-2xl text-white/90 backdrop-blur-sm transition-colors hover:border-brand-orange hover:bg-black/40 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange md:right-20"
      >
        <span aria-hidden="true">›</span>
      </button>

      {/* Button + slide timer, grouped at the bottom centre (2026-11-29):
          the button sits 1cm above the timer segments (2026-12-05).
          Button — Art of Marble shape (square corners, thin arrow) in
          the site's own display font (Bodoni Moda): transparent with
          orange border + orange text, orange background + white text
          on hover (2026-12-05). */}
      <div className="absolute bottom-20 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-[1cm]">
        <button
          type="button"
          onClick={handleBrowseCollection}
          className="flex items-center justify-center border border-brand-orange bg-transparent px-6 py-3 font-display text-[16.5px] font-normal text-brand-orange transition-all duration-300 ease-in-out hover:border-brand-orange hover:bg-brand-orange hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          {t("browseCollection")}
          <span aria-hidden="true" className="ml-2">→</span>
        </button>
        {/* Slide timer — Art of Marble style: one short segment per
            slide, centred. The active segment fills left to right over
            the 5 s of its slide (the fill restarts on every slide change
            via key); inactive segments stay translucent white.
            Timer is white throughout (2026-12-06, user request — was
            orange since 2026-12-05). Clicking
            a segment jumps to that slide. */}
        <div className="flex items-center gap-5">
          {HERO_SLIDES.map((src, index) => {
            const isCurrent = index === currentSlide;
            return (
              <button
                key={src}
                type="button"
                onClick={() => goToSlide(index)}
                aria-label={`Afficher l’image ${index + 1}`}
                aria-current={isCurrent ? "true" : undefined}
                className="relative h-[3px] w-[60px] overflow-hidden bg-white/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-white md:w-[65px]"
              >
                {isCurrent ? (
                  <span
                    key={`${currentSlide}-${isActive}`}
                    className="absolute inset-y-0 left-0 bg-white"
                    style={{ animation: `hero-progress ${SLIDE_INTERVAL}ms linear forwards` }}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

    </div>
  );
}
