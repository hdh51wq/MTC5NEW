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
  const [openIdx, setOpenIdx] = useState(0);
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
    if (!isActive) { setP(0); return; }
    let raf = 0; const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 3800);
      setP(1 - Math.pow(1 - t, 3));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isActive]);

  const CATS = [
    {
      title: fr ? "La Collection" : "The Collection",
      img: "/materiaux/marbre/marbre-noir-portoro.webp",
      desc: fr ? "Chaque dalle est un récit de la terre, dessiné par le temps et sublimé par la matière." : "Each tile is a story of the earth, drawn by time and elevated by the material.",
      button: fr ? "Découvrir la collection" : "Discover the collection",
      action: () => setCatalogueOpen(true),
    },
    {
      title: fr ? "Quelques Créations" : "The Boutique",
      img: "/boutique/quelques-creations.webp",
      desc: fr ? "Des articles sculptés dans le marbre, le travertin et l'onyx, pensés pour sublimer chaque intérieur." : "Pieces sculpted in marble, travertine and onyx, designed to enhance every interior.",
      button: fr ? "Voir la boutique" : "Visit the boutique",
      href: `/${locale}/boutique`,
    },
    {
      title: fr ? "Les Finitions" : "The Finishes",
      img: "/finitions/sable-4.webp",
      desc: fr ? "Des finitions soigneusement travaillées pour sublimer le caractère de chaque pierre." : "Finishes carefully crafted to enhance the character of every stone.",
      button: fr ? "Voir les finitions" : "See the finishes",
      action: () => setFinitionsOpen(true),
    },
    {
      title: fr ? "Texture Murale" : "Wall Texture",
      img: "/textures-murales/textures-hero.webp",
      desc: fr ? "Une expression de la marqueterie minérale pour des intérieurs d’exception." : "An expression of mineral marquetry for exceptional interiors.",
      button: fr ? "Découvrir les textures" : "Discover textures",
      href: `/${locale}/textures-murales`,
    },
  ];

  const stage = p * CATS.length;
  const ORDER = [CATS[0], CATS[2], CATS[3], CATS[1]];

  return (
    <>
      <div ref={wrapRef} className="relative h-[100dvh] w-full shrink-0 bg-[#f7f4ef] text-neutral-900">
        <div className="flex h-[100dvh] flex-col overflow-hidden px-6 pb-8 pt-[calc(var(--header-h)+1rem)] md:px-14 max-md:px-4 max-md:pr-12" style={{ perspective: "1100px" }}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-[#b07d4f]">— {fr ? "Nos univers" : "Our worlds"}</p>
          <div className="flex items-end justify-between gap-6">
            <h2 className="font-display text-5xl font-medium leading-none md:text-7xl">{fr ? "Produits" : "Products"}</h2>
            <p className="hidden max-w-sm pb-2 text-sm text-neutral-600 md:block">
              {fr ? "Quatre univers, une même exigence : la noblesse de la matière, du bloc brut à la pièce finie." : "Four worlds, one standard: the nobility of the material, from raw block to finished piece."}
            </p>
          </div>

          <div className="mt-6 flex min-h-0 flex-1 gap-3 max-md:grid max-md:grid-cols-2">
            {ORDER.map((cat, i) => {
              const local = stage - i;
              const flip = local < 0.55 ? -72 + (Math.max(0, local) / 0.55) * 72 : 0;
              const dim = local <= 0 ? 0 : local < 0.55 ? Math.min(1, local / 0.3) : 1;
              const showButton = local > 0.72;
              const big = i === openIdx;
              const inner = (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img loading="lazy" src={cat.img} alt={cat.title} className="absolute inset-0 h-full w-full object-cover" />
                  <span className="absolute left-4 top-3 z-10 rounded bg-black/35 px-1.5 font-display text-lg text-white max-md:left-3 max-md:text-sm">0{i + 1}</span>
                  {big ? (
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-6 pt-16 text-left max-md:p-3 max-md:pt-10">
                      <span className="block font-script text-[3.74038236rem] font-bold leading-none text-white max-md:text-[1.75rem] md:text-[4.67589395rem]">{cat.title}</span>
                      <span className="mt-2 block max-w-md text-sm leading-relaxed text-white/90 md:text-base max-md:hidden">
                        {cat.desc}
                      </span>
                      <span className="mt-4 inline-block transition-opacity duration-700" style={{ opacity: showButton ? 1 : 0 }} onClick={(e) => e.stopPropagation()}>
                        {cat.href ? (
                          <Link href={cat.href}><GhostButton variant="orangeWhite" size="md" className="max-md:px-3! max-md:py-2! max-md:text-[10px]!">{cat.button}</GhostButton></Link>
                        ) : (
                          <GhostButton variant="orangeWhite" size="md" onClick={cat.action} className="max-md:px-3! max-md:py-2! max-md:text-[10px]!">{cat.button}</GhostButton>
                        )}
                      </span>
                    </span>
                  ) : (
                    <>
                      <span className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-black/55 to-transparent" />
                      <span className="absolute bottom-16 left-9 origin-bottom-left -rotate-90 whitespace-nowrap font-script text-4xl font-bold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] max-md:bottom-12 max-md:left-7 max-md:text-lg">{cat.title}</span>
                      <span className="absolute bottom-4 left-4 flex h-8 w-8 items-center justify-center rounded-full border border-white bg-black/35 text-white transition-opacity duration-700" style={{ opacity: showButton ? 1 : 0 }}>+</span>
                    </>
                  )}
                </>
              );
              const cls = `relative block overflow-hidden rounded-xl shadow-xl cursor-pointer transition-[flex] duration-700 ease-out ${big ? "md:flex-[2.6]" : "md:flex-1"} max-md:h-full`;
              const style = { transform: `rotateY(${flip}deg)`, transformStyle: "preserve-3d" as const, opacity: dim, transition: "opacity 0.4s", pointerEvents: showButton ? "auto" as const : "none" as const };
              return (
                <div key={cat.title} role="button" tabIndex={0} onMouseEnter={() => setOpenIdx(i)} onClick={() => setOpenIdx(i)} className={cls} style={style}>{inner}</div>
              );
            })}
          </div>

        </div>
      </div>

      <ProductsCataloguePopup open={catalogueOpen} onClose={() => setCatalogueOpen(false)} />
      <FinitionsPopup open={finitionsOpen} onClose={() => setFinitionsOpen(false)} />
    </>
  );
}
