"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import GhostButton from "@/components/common/GhostButton";
import ProjetsCataloguePopup from "./ProjetsCataloguePopup";

interface ProjetsShowcaseProps {
  isActive?: boolean;
}

const PHOTOS = [
  { img: "/projets/four-seasons/four-seasons-hotel-gammarth.webp", title: "Four Seasons — Gammarth" },
  { img: "/projets/sheraton/hotel-sheraton.webp", title: "Hôtel Sheraton" },
  { img: "/projets/mosque/mosque.webp", title: "Mosquée" },
  { img: "/projets/attijeri-bank/attijeri-bank.webp", title: "Attijari Bank" },
];

export default function ProjetsShowcase({ isActive = true }: ProjetsShowcaseProps) {
  const t = useTranslations("projets");
  const [catalogueOpen, setCatalogueOpen] = useState(false);
  const [p, setP] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scroller = wrapRef.current?.closest("section");
    if (!scroller) return;
    const onScroll = () => {
      const total = scroller.scrollHeight - scroller.clientHeight;
      setP(total > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / total)) : 0);
    };
    onScroll();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, [isActive]);

  const showButton = p > 0.86;
  const showGrid = p > 0.8;
  const GRID = ['/projets/four-seasons/four-seasons-hotel-gammarth.webp', '/projets/sheraton/hotel-sheraton.webp', '/projets/mosque/mosque.webp', '/projets/attijeri-bank/attijeri-bank.webp', '/projets/four-seasons/four-seasons-hotel-tunis-1.webp', '/projets/mosque/mosque-1.webp', '/projets/sheraton/hotel-sheraton-1.webp', '/projets/four-seasons/four-seasons-hotel-tunis-2.webp', '/projets/four-seasons/four-seasons-hotel-tunis-3.webp', '/projets/mosque/mosque-2.webp', '/projets/four-seasons/four-seasons-hotel-tunis-4.webp', '/projets/four-seasons/four-seasons-hotel-tunis-5.webp'];

  return (
    <>
      <div ref={wrapRef} className="relative h-[340dvh] w-full shrink-0 bg-neutral-950">
        <div
          className="sticky top-0 flex h-[100dvh] items-center justify-center overflow-hidden"
          style={{ perspective: "900px" }}
        >
          <h2 className="absolute top-[calc(var(--header-h)+1.5rem)] z-20 font-display text-3xl font-bold text-white md:text-5xl">
            {t("title")}
          </h2>
          {PHOTOS.map((pr, i) => {
            const depth = i - p * (PHOTOS.length - 0.35);
            const z = -depth * 640;
            const opacity = depth < -0.55 ? 0 : Math.max(0, 1 - Math.abs(depth) * 0.3);
            const x = (i % 2 === 0 ? -1 : 1) * Math.min(1, Math.abs(depth)) * 13;
            return (
              <figure
                key={pr.img}
                className="absolute w-[80vw] max-w-3xl"
                style={{ transform: `translate3d(${x}vw,0,${z}px)`, opacity, zIndex: 10 - i }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img loading="lazy"
                  src={pr.img}
                  alt={pr.title}
                  className="aspect-[16/10] w-full object-cover shadow-2xl"
                />
                <figcaption className="mt-3 text-center text-xs uppercase tracking-[0.3em] text-white/85">
                  {pr.title}
                </figcaption>
              </figure>
            );
          })}
          <style>{`@keyframes mtcGridDown{from{transform:translateY(0)}to{transform:translateY(-50%)}}`}</style>
          <div
            className="absolute inset-0 z-[15] overflow-hidden bg-neutral-950 transition-opacity duration-1000"
            style={{ opacity: showGrid ? 1 : 0, pointerEvents: "none" }}
          >
            <div
              className="grid grid-cols-4 gap-3 px-4 pt-[calc(var(--header-h)+5.5rem)]"
              style={{ animation: showGrid ? "mtcGridDown 26s linear infinite" : "none" }}
            >
              {[...GRID, ...GRID].map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={src} alt="" className="aspect-[4/3] w-full object-cover" />
              ))}
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-neutral-950 to-transparent" />
          </div>
          <div
            className="absolute bottom-[12dvh] z-30 transition-all duration-700"
            style={{
              opacity: showButton ? 1 : 0,
              transform: `translateY(${showButton ? 0 : 28}px)`,
              pointerEvents: showButton ? "auto" : "none",
            }}
          >
            <GhostButton variant="orangeWhite" size="lg" onClick={() => setCatalogueOpen(true)}>
              {t("cta")}
            </GhostButton>
          </div>
          <p
            className="absolute bottom-6 z-20 text-[11px] uppercase tracking-[0.3em] text-white/50 transition-opacity duration-500"
            style={{ opacity: showButton ? 0 : 1 }}
          >
            Scroll
          </p>
        </div>
      </div>

      <ProjetsCataloguePopup open={catalogueOpen} onClose={() => setCatalogueOpen(false)} />
    </>
  );
}
