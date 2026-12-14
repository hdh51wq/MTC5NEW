"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";

// Slide order (2026-11-29): image 4 moved to position 2, image 2 to position 4.
const HERO_SLIDES = ["/4.jpg", "/3.jpg", "/2.jpg"] as const;
// Mobile focal points (user 2026-12-13): carved rose / gantry / helmet.
const HERO_FOCAL = ["35% 50%", "55% 45%", "62% 55%"] as const;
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

  // Cursor Bloom (2026-12-10, luxury buttons): tracks the mouse
  // inside the hero button so the gold glow blooms from the cursor
  // position (CSS vars --mx/--my, see .lux-bloom in globals.css).
  const handleBloomMove = (event: React.MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
  };

  return (
    <div
      className="relative flex h-full min-h-[100dvh] w-full items-center justify-center overflow-hidden max-md:bg-[#141210]"
    >
      {/* Mobile blurred fill (user 2026-12-13): same slide, full
          panel, blurred + darkened behind the sharp 4:5 image. */}
      <div className="absolute inset-0 hidden max-md:block" aria-hidden>
        {HERO_SLIDES.map((src, index) => (
          <div key={src} className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${index === currentSlide ? "opacity-100" : "opacity-0"}`}>
            <Image src={src} alt="" fill className="scale-110 object-cover blur-2xl brightness-[0.55]" sizes="100vw" quality={40} />
          </div>
        ))}
      </div>
      <div className="absolute inset-0 max-md:inset-x-0 max-md:top-1/2 max-md:bottom-auto max-md:aspect-[4/5] max-md:-translate-y-1/2">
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
              className="object-cover max-md:object-[var(--focal)]"
              style={{ "--focal": HERO_FOCAL[index] } as React.CSSProperties}
              sizes="(max-width: 767px) 100vw, 100vw"
              quality={75}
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
          Button — test-page look (2026-12-10, luxury buttons):
          Jost 12px, tracking .24em, uppercase, ivory text, 1px ivory
          border at 40%, square, 19px 36px; Cursor Bloom orange circle
          on hover (border turns orange, label turns white) — the gold
          bloom became orange 2026-12-10, user request. */}
      <div className="absolute bottom-20 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-[1cm] max-md:pr-12">
        <button
          type="button"
          onClick={handleBrowseCollection}
          onMouseMove={handleBloomMove}
          className="lux-btn lux-cursor-bloom flex items-center justify-center transition-all duration-300 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <span aria-hidden="true" className="lux-bloom" />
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
