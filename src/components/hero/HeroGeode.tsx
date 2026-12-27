"use client";

/**
 * Geode hero (Design 3). SSR shell: background, MARBRE outline, poster
 * image of the stone, title and buttons render immediately; the three.js
 * scene (HeroGeodeScene) loads lazily and crossfades over the poster.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";

export default function HeroGeode({ isActive = true }: { isActive?: boolean }) {
  const locale = useLocale();
  const fr = locale === "fr";
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ active: isActive, onReady: () => {} });
  stateRef.current.active = isActive;
  const [ready, setReady] = useState(false);
  stateRef.current.onReady = () => setReady(true);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    import("./HeroGeodeScene").then((m) => {
      if (!cancelled) cleanup = m.mountHeroGeode(container, stateRef.current);
    });
    return () => { cancelled = true; cleanup?.(); };
  }, []);

  const bloom = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  const btnClass =
    "lux-btn lux-cursor-bloom flex items-center justify-center !border-neutral-900/40 !text-neutral-900 transition-all duration-300 hover:!text-white focus:outline-none";

  return (
    <div
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden pt-[var(--header-h)] text-[#241d16]"
      style={{ background: "linear-gradient(90deg,#e9dfcd 0 50%,#f7f2e9 50% 100%)" }}
    >
      {/* giant outlined background word */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[18dvh] z-0 w-full -translate-x-1/2 select-none whitespace-nowrap text-center font-serif leading-none max-md:top-[15dvh]"
        style={{
          fontSize: "min(19.5vw, 42dvh)",
          letterSpacing: "0.02em",
          color: "transparent",
          WebkitTextStroke: "1.5px rgba(122,101,76,.62)",
        }}
      >
        MARBRE
      </div>

      {/* soft shadow under the floating stone */}
      <div
        aria-hidden
        className={`pointer-events-none absolute left-1/2 top-[calc(112px+47dvh)] z-[1] h-[64px] w-[min(44vw,560px)] -translate-x-1/2 rounded-[50%] transition-opacity duration-700 max-md:top-[calc(84px+35dvh)] max-md:h-[44px] max-md:w-[68vw] opacity-100`}
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(62,46,30,.38) 0%, rgba(62,46,30,.18) 45%, rgba(62,46,30,0) 72%)",
          filter: "blur(6px)",
          animation: "heroGeodeShadow 7.5s ease-in-out infinite alternate",
        }}
      />
      <style>{`@keyframes heroGeodeShadow{from{transform:translateX(-50%) scaleX(.96);opacity:.78}to{transform:translateX(-50%) scaleX(1.05);opacity:1}}`}</style>

      {/* stone: instant poster, crossfades to live 3D when ready */}
      <div
        className="pointer-events-none absolute left-0 right-0 top-[112px] z-[1] flex h-[57dvh] w-full items-center justify-center max-md:top-[84px] max-md:h-[43dvh]"
        aria-hidden
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/hero-geode/poster.webp"
          alt=""
          fetchPriority="high"
          className={`h-[79%] w-auto max-w-[92vw] object-contain transition-opacity duration-700 max-md:h-auto max-md:w-[86vw] max-md:max-h-[92%] ${ready ? "opacity-0" : "opacity-100"}`}
        />
      </div>
      <div
        ref={mountRef}
        className={`absolute left-0 right-0 top-[112px] z-[1] h-[57dvh] w-full cursor-grab touch-none transition-opacity duration-700 active:cursor-grabbing max-md:top-[84px] max-md:h-[43dvh] ${
          ready ? "opacity-100" : "opacity-0"
        }`}
        aria-label={fr ? "Pierre géode en 3D" : "3D geode stone"}
      />

      {/* copy + buttons */}
      <div className="pointer-events-none absolute left-1/2 top-[57.5dvh] z-[5] w-[min(1100px,96vw)] -translate-x-1/2 text-center max-md:top-[50.5dvh] max-md:w-[94vw]">
        <h1 className="font-serif font-medium leading-[0.99] text-[#1d1712] [font-size:min(6.1vw,10.8dvh)] max-md:leading-[1.06] max-md:[font-size:min(9.6vw,7.2dvh)]">
          {fr ? (
            <>
              La pierre,
              <br />
              <em className="font-normal italic text-[#a05f27]">sculptée</em> par la terre.
            </>
          ) : (
            <>
              Stone,
              <br />
              <em className="font-normal italic text-[#a05f27]">sculpted</em> by the earth.
            </>
          )}
        </h1>
        <div className="pointer-events-auto mt-6 flex flex-wrap justify-center gap-4 max-md:mt-[18px] max-md:flex-col max-md:items-center max-md:gap-2.5">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("mtc-open-collection"))}
            onMouseMove={bloom}
            className={btnClass}
          >
            <span aria-hidden className="lux-bloom" />
            {fr ? "Parcourir la collection" : "Browse the collection"}
            <span aria-hidden className="ml-2">→</span>
          </button>
          <Link
            href={`/${locale}/devis`}
            onMouseMove={bloom}
            className={btnClass}
          >
            <span aria-hidden className="lux-bloom" />
            {fr ? "Demander un devis" : "Request a quote"}
            <span aria-hidden className="ml-2">→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
