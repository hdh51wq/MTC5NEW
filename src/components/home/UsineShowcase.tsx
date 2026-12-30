"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import GhostButton from "@/components/common/GhostButton";
import UsineCataloguePopup from "./UsineCataloguePopup";

// L'usine film-strip design (user-approved preview 2026-12-30):
// white section, "Notre atelier" intro left, giant outline L'USINE,
// horizontal strip of the real factory photos (drag / wheel / arrows),
// click a card opens a popup gallery of that step's inside photos.
const STEPS = [
  { fr: "Découpe", en: "Cutting", subFr: "Scie à pont", subEn: "Bridge saw", imgs: ["/usine/decoupe/debiteuse-a-pont-1.webp", "/usine/decoupe/disque.webp"] },
  { fr: "Polissage", en: "Polishing", subFr: "Ligne de polissage", subEn: "Polishing line", imgs: ["/usine/polissage/lineaire-1.webp", "/usine/polissage/lineaire-2.webp"] },
  { fr: "Waterjet", en: "Waterjet", subFr: "Découpe jet d'eau", subEn: "Waterjet cutting", imgs: ["/usine/waterjet/waterjet.webp", "/usine/waterjet/waterjet-1.webp", "/usine/waterjet/waterjet-2.webp"] },
  { fr: "Machine 3 axes", en: "3-axis machine", subFr: "Usinage de précision", subEn: "Precision machining", imgs: ["/usine/machine-3-axes/omag-3-axes-1.webp", "/usine/machine-3-axes/omag-3-axes-2.webp"] },
  { fr: "Multifile", en: "Multi-wire", subFr: "Débit en tranches", subEn: "Slab slicing", imgs: ["/usine/multifile/multifile-1.webp"] },
  { fr: "Conditionnement", en: "Packaging", subFr: "Dalles sélectionnées", subEn: "Selected slabs", imgs: ["/usine/conditionnement/vue-densemble.webp", "/usine/conditionnement/entrepot.webp", "/usine/conditionnement/mode-demballage.webp"] },
] as const;

interface UsineShowcaseProps {
  isActive?: boolean;
}

export default function UsineShowcase({ isActive }: UsineShowcaseProps) {
  const t = useTranslations("usine");
  const stripRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ down: boolean; sx: number; sl: number; moved: number }>({ down: false, sx: 0, sl: 0, moved: 0 });
  const [progress, setProgress] = useState(0);
  const [catalogueOpen, setCatalogueOpen] = useState(false);
  const [gallery, setGallery] = useState<{ step: number; img: number } | null>(null);
  const isFr = t("title").toLowerCase().includes("usine");

  const onScroll = () => {
    const el = stripRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setProgress(max > 0 ? el.scrollLeft / max : 0);
  };

  const scrollBy = (dir: number) => stripRef.current?.scrollBy({ left: dir * 560, behavior: "smooth" });

  const step = gallery ? STEPS[gallery.step] : null;

  return (
    <>
      <div className="relative flex h-full min-h-[100dvh] w-full flex-col justify-start overflow-hidden bg-white pl-[4.5%] pr-[4%] pt-[120px] text-[#1c1712] max-md:pt-[84px]"
        onWheel={(e) => {
          const el = stripRef.current;
          if (!el) return;
          const max = el.scrollWidth - el.clientWidth;
          if (e.deltaY > 0 && el.scrollLeft >= max - 4) {
            window.dispatchEvent(new CustomEvent("mtc-goto-panel", { detail: { id: "produits" } }));
          } else if (e.deltaY < 0 && el.scrollLeft <= 4) {
            window.dispatchEvent(new CustomEvent("mtc-goto-panel", { detail: { id: "video" } }));
          } else {
            el.scrollLeft += e.deltaY;
          }
        }}>
        <div className="relative flex items-start gap-10 max-md:gap-4">
          <div className="w-[300px] shrink-0 pt-2 max-lg:hidden">
            <div className="mb-5 h-[2px] w-11 bg-[#c75306]" />
            <h2 className="font-display text-[52px] italic leading-[1.05]">
              {isFr ? <>Notre<br />atelier</> : <>Our<br />workshop</>}
            </h2>
          </div>
          <div
            aria-hidden
            className="pointer-events-none ml-auto whitespace-nowrap font-display text-[13vw] leading-[0.85] text-transparent max-md:text-[20vw]"
            style={{ WebkitTextStroke: "1px rgba(28,23,18,0.28)", transform: `translateX(${-progress * 220}px)` }}
          >
            {isFr ? "L'USINE" : "FACTORY"}
          </div>
        </div>

        <div
          ref={stripRef}
          onScroll={onScroll}
          onPointerDown={(e) => { drag.current = { down: true, sx: e.clientX, sl: stripRef.current?.scrollLeft ?? 0, moved: 0 }; }}
          onPointerMove={(e) => {
            if (!drag.current.down || !stripRef.current) return;
            drag.current.moved = Math.abs(e.clientX - drag.current.sx);
            stripRef.current.scrollLeft = drag.current.sl - (e.clientX - drag.current.sx);
          }}
          onPointerUp={() => { drag.current.down = false; }}
          onPointerLeave={() => { drag.current.down = false; }}
          className="relative z-[2] -mt-[2vh] flex cursor-grab gap-[18px] overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {STEPS.map((s, i) => (
            <figure
              key={s.fr}
              onClick={() => { if (drag.current.moved <= 6) setGallery({ step: i, img: 0 }); }}
              className="relative m-0 w-[min(31vw,560px)] shrink-0 cursor-pointer max-md:w-[80vw]"
            >
              <div className="relative h-[42vh] w-full max-md:h-[42vh]">
                <img src={s.imgs[0]} alt={isFr ? s.fr : s.en} className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
              </div>
              <figcaption className="absolute inset-x-0 bottom-0 flex items-center gap-4 bg-gradient-to-t from-white via-white/85 to-transparent px-[18px] py-[14px]">
                <b className="text-lg font-normal text-[#c75306]">{String(i + 1).padStart(2, "0")}</b>
                <div className="border-l border-neutral-300 pl-4">
                  <h3 className="font-display text-xl leading-tight">{isFr ? s.fr : s.en}</h3>
                  <span className="text-[11px] text-neutral-500">{isFr ? s.subFr : s.subEn}</span>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="flex items-center justify-between py-[3.5vh]">
          <GhostButton variant="orangeOnLight" size="lg" onClick={() => setCatalogueOpen(true)}>
            {t("cta")}
          </GhostButton>
          <div className="w-[34%] max-md:hidden">
            <div className="relative mb-3 h-px bg-neutral-200">
              <i className="absolute -top-[1px] left-0 h-[3px] bg-[#c75306]" style={{ width: `${20 + progress * 80}%` }} />
            </div>
            <span className="text-[10px] uppercase tracking-[0.28em]">
              {isFr ? "Défiler pour explorer →" : "Scroll to explore →"}
            </span>
          </div>
          <div className="flex gap-2.5">
            <button onClick={() => scrollBy(-1)} aria-label="Précédent" className="h-[52px] w-[52px] rounded-full border border-neutral-300 bg-white text-lg">←</button>
            <button onClick={() => scrollBy(1)} aria-label="Suivant" className="h-[52px] w-[52px] rounded-full border border-neutral-900 bg-white text-lg">→</button>
          </div>
        </div>
      </div>

      {gallery && step && (
        <div
          className="fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-[rgba(12,9,6,0.94)] text-[#fff8ec]"
          onClick={(e) => { if (e.target === e.currentTarget) setGallery(null); }}
        >
          <button onClick={() => setGallery(null)} aria-label="Fermer" className="absolute right-7 top-[118px] h-[52px] w-[52px] rounded-full border border-neutral-500 text-lg">✕</button>
          <div className="relative h-[76vh] w-[88vw]">
            <img src={step.imgs[gallery.img]} alt={isFr ? step.fr : step.en} className="absolute inset-0 h-full w-full object-contain" />
          </div>
          <div className="mt-5 flex items-center gap-[18px] text-xs uppercase tracking-[0.25em]">
            <button onClick={() => setGallery({ step: gallery.step, img: (gallery.img - 1 + step.imgs.length) % step.imgs.length })} aria-label="Précédent" className="h-[52px] w-[52px] rounded-full border border-neutral-500 text-lg">←</button>
            <span>{isFr ? step.fr : step.en}</span>
            <span>{gallery.img + 1} / {step.imgs.length}</span>
            <button onClick={() => setGallery({ step: gallery.step, img: (gallery.img + 1) % step.imgs.length })} aria-label="Suivant" className="h-[52px] w-[52px] rounded-full border border-neutral-500 text-lg">→</button>
          </div>
          <div className="mt-4 flex gap-2.5">
            {step.imgs.map((src, j) => (
              <button key={src} onClick={() => setGallery({ step: gallery.step, img: j })} className={`relative h-14 w-[84px] ${j === gallery.img ? "outline outline-2 outline-[#c75306]" : "opacity-45"}`}>
                <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}

      <UsineCataloguePopup open={catalogueOpen} onClose={() => setCatalogueOpen(false)} />
    </>
  );
}
