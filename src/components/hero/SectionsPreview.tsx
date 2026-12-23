"use client";

// Homepage sections preview (2026-12-21): Usine video+counters,
// Produits 4 expanding panels, Configurateur live mini-demo,
// Projets before/after slider. Preview only.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

function Counter({ to, suffix }: { to: number; suffix: string }) {
  const [n, setN] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = () => {
          const p = Math.min((performance.now() - start) / 1600, 1);
          setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(tick);
        };
        tick();
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  return (
    <span ref={ref}>
      {n}
      {suffix}
    </span>
  );
}

const PANELS = [
  { title: "La Collection", img: "/materiaux/marbre/marbre-noir-portoro.webp", href: "/fr/produits" },
  { title: "Les Finitions", img: "/materiaux/marbre/marbre-calacatta-gold.webp", href: "/fr/produits" },
  { title: "Texture Murale", img: "/textures-murales/textures-hero.webp", href: "/fr/textures-murales" },
  { title: "Quelques Créations", img: "/boutique/boutique-hero.webp", href: "/fr/boutique" },
];

const DEMO_STONES = [
  { name: "Noir Portoro", slug: "marbre-noir-portoro" },
  { name: "Calacatta Gold", slug: "marbre-calacatta-gold" },
  { name: "Botticino", slug: "marbre-botticino" },
  { name: "Azul Macaubas", slug: "marbre-azul-macaubas" },
  { name: "Crema Marfil", slug: "marbre-crema-marfil" },
];

export default function SectionsPreview() {
  const [activePanel, setActivePanel] = useState(0);
  const [stone, setStone] = useState(DEMO_STONES[0]);
  const [split, setSplit] = useState(50);
  const splitRef = useRef<HTMLDivElement>(null);

  return (
    <div className="bg-[#f6f3ee] text-[#1c1917]">
      {/* USINE */}
      <section className="relative flex min-h-[90svh] items-end overflow-hidden bg-black">
        <iframe
          src="https://www.youtube.com/embed/r5NAR0xMqTc?autoplay=1&mute=1&loop=1&playlist=r5NAR0xMqTc&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1"
          title="L'Usine"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[56.25vw] min-h-full w-[177.78vh] min-w-full -translate-x-1/2 -translate-y-1/2"
          allow="autoplay; encrypted-media"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
        <div className="relative z-10 w-full px-8 pb-14 pt-40 text-white md:px-16">
          <h2 className="font-serif text-5xl md:text-7xl">L&apos;Usine</h2>
          <p className="mt-4 max-w-xl text-white/85">
            De la découpe au polissage, chaque plaque est travaillée dans nos
            ateliers à la Charguia.
          </p>
          <Link
            href="/fr/a-propos"
            className="mt-8 inline-block bg-[#c75306] px-8 py-3 text-sm uppercase tracking-[0.2em] text-white"
          >
            Visiter l&apos;usine
          </Link>
        </div>
      </section>

      {/* PRODUITS */}
      <section className="px-8 py-20 md:px-16">
        <h2 className="font-serif text-5xl">Nos Produits</h2>
        <div className="mt-10 flex h-[70svh] gap-2">
          {PANELS.map((p, i) => (
            <Link
              key={p.title}
              href={p.href}
              onMouseEnter={() => setActivePanel(i)}
              className="group relative overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ flex: activePanel === i ? 3.2 : 1 }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.img}
                alt={p.title}
                className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              {activePanel === i ? (
                <div className="absolute bottom-0 left-0 p-8 text-white">
                  <h3 className="font-serif text-3xl md:text-4xl">{p.title}</h3>
                  <span className="mt-4 inline-block bg-[#c75306] px-6 py-2.5 text-xs uppercase tracking-[0.2em]">
                    Découvrir
                  </span>
                </div>
              ) : (
                <span className="absolute bottom-8 left-1/2 -translate-x-1/2 rotate-180 text-sm uppercase tracking-[0.3em] text-white [writing-mode:vertical-rl]">
                  {p.title}
                </span>
              )}
            </Link>
          ))}
        </div>
      </section>

      {/* CONFIGURATEUR */}
      <section className="px-8 py-20 md:px-16">
        <h2 className="font-serif text-5xl">Configurateur 3D</h2>
        <p className="mt-3 text-[#1c1917]/70">
          Essayez ici même — cliquez une pierre, la cuisine change.
        </p>
        <div className="relative mt-10 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={stone.slug}
            src={`https://mtc-layers.pages.dev/layers/kitchen/bl5814/marble-${stone.slug}.webp`}
            alt={stone.name}
            className="h-[70svh] w-full object-cover"
          />
          <span className="absolute left-6 top-6 bg-black/55 px-4 py-2 text-xs uppercase tracking-[0.25em] text-white">
            {stone.name}
          </span>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          {DEMO_STONES.map((s) => (
            <button
              key={s.slug}
              onClick={() => setStone(s)}
              title={s.name}
              className={`h-14 w-14 overflow-hidden rounded-full transition ${
                stone.slug === s.slug
                  ? "ring-4 ring-[#c75306] ring-offset-2"
                  : "ring-1 ring-black/15 hover:ring-2 hover:ring-[#c75306]"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/materiaux/marbre/${s.slug}.webp`}
                alt={s.name}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
          <Link
            href="/fr/configurateur-cuisine"
            className="ml-auto bg-[#c75306] px-8 py-3 text-sm uppercase tracking-[0.2em] text-white"
          >
            Ouvrir le configurateur
          </Link>
        </div>
      </section>

      {/* PROJETS */}
      <section className="px-8 py-20 md:px-16">
        <h2 className="sticky top-24 z-10 font-serif text-5xl mix-blend-difference text-white">Nos Projets</h2>
        <div className="mt-10 columns-2 gap-4 md:columns-3 [&>*]:mb-4">
          {[
            { src: "https://mtc-layers.pages.dev/layers/kitchen/bl5814/marble-marbre-noir-portoro.webp", h: "h-96" },
            { src: "https://mtc-layers.pages.dev/layers/kitchen/bl5814/marble-marbre-calacatta-gold.webp", h: "h-64" },
            { src: "/boutique/boutique-hero.webp", h: "h-80" },
            { src: "/textures-murales/textures-hero.webp", h: "h-64" },
            { src: "/materiaux/marbre/marbre-azul-macaubas.webp", h: "h-96" },
            { src: "/materiaux/marbre/marbre-botticino.webp", h: "h-72" },
            { src: "/materiaux/marbre/marbre-black-marquina.webp", h: "h-80" },
            { src: "/materiaux/marbre/marbre-crema-marfil.webp", h: "h-64" },
            { src: "/materiaux/marbre/marbre-galaxy.webp", h: "h-96" },
          ].map((im, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={im.src} alt="" className={`w-full break-inside-avoid object-cover ${im.h}`} />
          ))}
        </div>
        <div className="mt-14 text-center">
          <Link
            href="/fr/projets"
            className="inline-block bg-[#c75306] px-10 py-4 text-sm uppercase tracking-[0.2em] text-white"
          >
            Voir nos projets
          </Link>
        </div>
      </section>
    </div>
  );
}
