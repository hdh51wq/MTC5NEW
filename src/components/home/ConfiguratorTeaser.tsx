"use client";

import { useState } from "react";
import ConfiguratorPopup from "./ConfiguratorPopup";
import GhostButton from "@/components/common/GhostButton";
import { useLocale } from "next-intl";
import type { Locale } from "@/types/content";

interface ConfiguratorTeaserProps {
  isActive?: boolean;
}

const STONES = [
  { name: "Noir Marquina", finish: "Poli", tex: "/materiaux/marbre/marbre-black-marquina.webp", layer: "/configurateur/scene-layers/ai-layer-noir-marquina.webp" },
  { name: "Calacatta Gold", finish: "Poli", tex: "/materiaux/marbre/marbre-calacatta-gold.webp", layer: "/configurateur/scene-layers/ai-layer-calacatta-gold.webp" },
  { name: "Statuaire", finish: "Poli", tex: "/materiaux/marbre/marbre-statuaire.webp", layer: "/configurateur/scene-layers/ai-layer-statuaire.webp" },
  { name: "Gris Bardiglio", finish: "Suede", tex: "/materiaux/marbre/marbre-gris-bardiglio.webp", layer: "/configurateur/scene-layers/ai-layer-gris-bardiglio.webp" },
  { name: "Vert Alpin", finish: "Poli", tex: "/materiaux/marbre/marbre-vert-alpin.webp", layer: "/configurateur/scene-layers/ai-layer-vert-alpin.webp" },
  { name: "Crema Marfil", finish: "Suede", tex: "/materiaux/marbre/marbre-crema-marfil.webp", layer: "/configurateur/scene-layers/ai-layer-crema-marfil.webp" },
  { name: "Rosso Levanto", finish: "Poli", tex: "/materiaux/marbre/marbre-rosso-levanto.webp", layer: "/configurateur/scene-layers/ai-layer-rosso-levanto.webp" },
  { name: "Noir Portoro", finish: "Poli", tex: "/materiaux/marbre/marbre-noir-portoro.webp", layer: "/configurateur/scene-layers/ai-layer-noir-portoro.webp" },
];

export default function ConfiguratorTeaser({ isActive = true }: ConfiguratorTeaserProps) {
  const locale = useLocale() as Locale;
  const fr = locale === "fr";
  const [sel, setSel] = useState(0);
  const [popupOpen, setPopupOpen] = useState(false);
  const [start, setStart] = useState(0);
  void isActive;

  const features = fr
    ? [
        ["Rendu photoréaliste", "Lumière et reflets fidèles à la vraie pierre"],
        ["Changement instantané", "Essayez toutes nos finitions en un clic"],
        ["Échelle réelle 1:1", "Dimensions de votre plan de travail"],
      ]
    : [
        ["Photorealistic render", "Light and reflections true to the real stone"],
        ["Instant change", "Try all our finishes in one click"],
        ["Real 1:1 scale", "Your worktop dimensions"],
      ];

  return (
    <>
    <div className="flex h-full w-full items-center overflow-y-auto bg-[#faf8f4] px-16 pb-8 pt-[calc(var(--header-h)+2.5rem)] text-neutral-900 max-md:items-start max-md:px-4 max-md:pb-24 max-md:pr-11 max-md:pt-[calc(var(--header-h)+env(safe-area-inset-top)+1rem)] md:px-24">
      <div className="mx-auto grid w-full max-w-[1280px] items-center gap-10 max-md:gap-6 lg:grid-cols-[minmax(300px,420px)_1fr]">
        {/* Left column */}
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#c75306]">
            — {fr ? "Surfaces d'exception" : "Exceptional surfaces"}
          </p>
          <h2 className="mt-4 font-display text-4xl font-bold leading-[1.02] max-md:mt-2 max-md:text-3xl md:text-5xl">
            Configurateur <span className="text-[#c75306]">3D</span>
          </h2>
          <p className="mt-5 leading-relaxed text-neutral-600 max-md:mt-3 max-md:text-sm">
            {fr
              ? "Visualisez votre plan de travail en marbre en temps réel et trouvez la pierre qui sublime votre cuisine, directement dans votre espace."
              : "Visualise your marble worktop in real time and find the stone that elevates your kitchen, right in your space."}
          </p>
          <div className="mt-9 max-md:mt-5">
            <GhostButton variant="blackOrange" size="lg" onClick={() => setPopupOpen(true)}>
              {fr ? "Ouvrir le configurateur" : "Open the configurator"}
            </GhostButton>
          </div>
        </div>

        {/* Right: kitchen card + swatch bar */}
        <div>
          <div className="relative mx-auto w-[90%] overflow-hidden rounded-3xl shadow-2xl max-md:w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img loading="lazy"
              src="/configurateur/configurateur-scene.webp"
              alt=""
              className="aspect-[16/9] w-full object-cover"
            />
            {STONES[sel].layer && (
              // eslint-disable-next-line @next/next/no-img-element
              <img loading="lazy"
                key={STONES[sel].layer}
                src={STONES[sel].layer}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
          </div>

          <div className="mx-auto mt-4 flex w-[90%] items-center gap-5 rounded-3xl bg-white px-6 py-4 shadow-lg max-md:w-full max-md:gap-2 max-md:px-3 max-md:py-3">
            <div className="shrink-0 max-md:hidden">
              <p className="font-display font-bold">{fr ? "Choisissez votre marbre" : "Choose your marble"}</p>
              <p className="mt-1 max-w-[170px] text-xs leading-relaxed text-neutral-500">
                {fr
                  ? "Cliquez sur une pierre pour la visualiser en direct sur le plan de travail"
                  : "Click a stone to see it live on the worktop"}
              </p>
            </div>
            <button aria-label="Précédent" onClick={() => setStart((v) => Math.max(0, v - 4))} className="relative z-30 flex h-11 w-11 shrink-0 cursor-pointer max-md:h-9 max-md:w-9 items-center justify-center rounded-full border border-black/25 bg-white text-xl transition hover:border-[#c75306] hover:text-[#c75306] disabled:opacity-30" disabled={start === 0}>‹</button>
            <div className="flex flex-1 items-start justify-between gap-2 overflow-hidden pb-1">
              {STONES.slice(start, start + 4).map((s, j) => { const i = start + j; return (
                <button
                  key={s.name}
                  onClick={() => setSel(i)}
                  className="flex shrink-0 flex-col items-center gap-1.5"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img loading="lazy"
                    src={s.tex}
                    alt={s.name}
                    className={`h-14 w-14 rounded-full object-cover transition max-md:h-11 max-md:w-11 md:h-16 md:w-16 ${
                      sel === i ? "ring-2 ring-[#c75306] ring-offset-2" : "ring-1 ring-black/10 hover:ring-[#c75306]/60"
                    }`}
                  />
                  <span className="max-w-[76px] text-center text-[11px] font-medium leading-tight max-md:max-w-[56px] max-md:text-[9px]">{s.name}</span>
                  <span className="text-[10px] text-neutral-400">{s.finish}</span>
                </button>
              ); })}
            </div>
            <button aria-label="Suivant" onClick={() => setStart((v) => Math.min(STONES.length - 4, v + 4))} className="relative z-30 flex h-11 w-11 shrink-0 cursor-pointer max-md:h-9 max-md:w-9 items-center justify-center rounded-full border border-black/25 bg-white text-xl transition hover:border-[#c75306] hover:text-[#c75306] disabled:opacity-30" disabled={start >= STONES.length - 4}>›</button>
          </div>
          <p className="mt-3 text-right text-xs text-neutral-500">
            82 {fr ? "pierres disponibles" : "stones available"} →
          </p>
        </div>
      </div>
    </div>
    <ConfiguratorPopup open={popupOpen} onClose={() => setPopupOpen(false)} />
    </>
  );
}
