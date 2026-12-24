"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import GhostButton from "@/components/common/GhostButton";
import ProductsCataloguePopup from "./ProductsCataloguePopup";
import FinitionsPopup from "./FinitionsPopup";
import { OPEN_CATALOGUE_SESSION_KEY } from "@/components/devis/QuoteBasketContext";
import type { Locale } from "@/types/content";

interface ProductsPreviewProps {
  isActive?: boolean;
}

export default function ProductsPreview({ isActive = true }: ProductsPreviewProps) {
  const locale = useLocale() as Locale;
  const fr = locale === "fr";
  const [catalogueOpen, setCatalogueOpen] = useState(false);
  const [finitionsOpen, setFinitionsOpen] = useState(false);
  const [p, setP] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.sessionStorage.getItem(OPEN_CATALOGUE_SESSION_KEY) !== "1") return;
    window.sessionStorage.removeItem(OPEN_CATALOGUE_SESSION_KEY);
    setCatalogueOpen(true);
  }, []);

  useEffect(() => {
    const openChooser = () => setCatalogueOpen(true);
    window.addEventListener("mtc-open-collection", openChooser);
    return () => window.removeEventListener("mtc-open-collection", openChooser);
  }, []);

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

  const CATS = [
    {
      title: fr ? "La Collection" : "The Collection",
      img: "/materiaux/marbre/marbre-noir-portoro.webp",
      button: fr ? "Découvrir la collection" : "Discover the collection",
      action: () => setCatalogueOpen(true),
    },
    {
      title: fr ? "La Boutique" : "The Boutique",
      img: "/boutique/quelques-creations.webp",
      button: fr ? "Voir la boutique" : "Visit the boutique",
      href: `/${locale}/boutique`,
    },
    {
      title: fr ? "Les Finitions" : "The Finishes",
      img: "/finitions/sable-4.webp",
      button: fr ? "Voir les finitions" : "See the finishes",
      action: () => setFinitionsOpen(true),
    },
    {
      title: fr ? "Texture Murale" : "Wall Texture",
      img: "/textures-murales/textures-hero.webp",
      button: fr ? "Découvrir les textures" : "Discover textures",
      href: `/${locale}/textures-murales`,
    },
  ];

  const stage = p * CATS.length; // 0..4

  return (
    <>
      <div ref={wrapRef} className="relative h-[420dvh] w-full shrink-0 bg-neutral-950">
        <div
          className="sticky top-0 flex h-[100dvh] flex-col items-center justify-center overflow-hidden"
          style={{ perspective: "1100px" }}
        >
          <h2 className="absolute top-[calc(var(--header-h)+1.25rem)] z-20 font-display text-3xl font-bold text-white md:text-5xl">
            {fr ? "Nos Produits" : "Our Products"}
          </h2>

          <div className="flex w-full items-start justify-center gap-4 px-6 max-md:flex-wrap max-md:gap-3 max-md:px-4 max-md:pr-11">
            {CATS.map((cat, i) => {
              const local = stage - i;
              const flip =
                local < 0.55
                  ? -72 + (Math.max(0, local) / 0.55) * 72
                  : 0;
              const dim = local <= 0 ? 0 : local < 0.55 ? Math.min(1, local / 0.3) : 1;
              const showButton = local > 0.72;
              return (
                <div key={cat.title} className="flex min-w-0 flex-1 flex-col items-center max-md:w-[calc(50%-0.375rem)] max-md:flex-none">
                  <figure
                    className="relative w-full"
                    style={{
                      transform: `rotateY(${flip}deg)`,
                      transformStyle: "preserve-3d",
                      opacity: dim,
                      transition: "opacity 0.4s",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img loading="lazy"
                      src={cat.img}
                      alt={cat.title}
                      className="aspect-[3/4] w-full object-cover shadow-2xl"
                    />
                    <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-4 pt-12 max-md:p-2 max-md:pt-8">
                      <span className="font-display text-xl font-bold leading-tight text-white max-md:text-sm md:text-2xl">
                        {cat.title}
                      </span>
                    </figcaption>
                  </figure>
                  <div
                    className="mt-5 transition-all duration-700 max-md:mt-3"
                    style={{
                      opacity: showButton ? 1 : 0,
                      transform: `translateY(${showButton ? 0 : 18}px)`,
                      pointerEvents: showButton ? "auto" : "none",
                    }}
                  >
                    {cat.href ? (
                      <Link href={cat.href}>
                        <GhostButton variant="orangeWhite" size="md" className="max-md:px-3! max-md:py-2! max-md:text-[10px]! max-md:leading-tight">
                          {cat.button}
                        </GhostButton>
                      </Link>
                    ) : (
                      <GhostButton variant="orangeWhite" size="md" onClick={cat.action} className="max-md:px-3! max-md:py-2! max-md:text-[10px]! max-md:leading-tight">
                        {cat.button}
                      </GhostButton>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="absolute bottom-6 z-20 flex gap-2">
            {CATS.map((cat, i) => (
              <span
                key={cat.title}
                className="h-1 w-10 transition-colors duration-500"
                style={{ background: stage > i + 0.55 ? "#c75306" : "rgba(255,255,255,0.3)" }}
              />
            ))}
          </div>
        </div>
      </div>

      <ProductsCataloguePopup open={catalogueOpen} onClose={() => setCatalogueOpen(false)} />
      <FinitionsPopup open={finitionsOpen} onClose={() => setFinitionsOpen(false)} />
    </>
  );
}
