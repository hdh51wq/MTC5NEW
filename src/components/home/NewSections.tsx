"use client";

// Homepage sections v2 (2026-12-21, user): each section its own
// mechanic — Usine counters, Produits 4 expanding panels,
// Configurateur live mini-demo, Projets before/after slider.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";

function Counter({ to, suffix, run }: { to: number; suffix: string; run?: boolean }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!run) return;
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      const p = Math.min((performance.now() - start) / 1600, 1);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [to, run]);
  return (
    <span>
      {n}
      {suffix}
    </span>
  );
}

export function UsineSection({ isActive }: { isActive?: boolean }) {
  const locale = useLocale();
  const fr = locale === "fr";
  return (
    <section className="relative flex h-full items-end overflow-hidden bg-black">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/usine/decoupe/debiteuse-a-pont-1.webp"
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-75"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
      <div className="relative z-10 w-full px-8 pb-14 pt-40 text-white md:px-16">
        <p className="text-xs uppercase tracking-[0.4em] text-white/70">
          {fr ? "Depuis 1987" : "Since 1987"}
        </p>
        <h2 className="mt-3 font-serif text-5xl md:text-7xl">{fr ? "L'Usine" : "The Factory"}</h2>
        <p className="mt-4 max-w-xl text-white/85">
          {fr
            ? "De la découpe au polissage, chaque plaque est travaillée dans nos ateliers à la Charguia."
            : "From cutting to polishing, every slab is worked in our Charguia workshops."}
        </p>
        <div className="mt-12 grid grid-cols-2 gap-8 border-t border-white/25 pt-8 md:grid-cols-4">
          {[
            { v: 38, s: fr ? " ans" : " yrs", l: fr ? "d'expérience" : "of experience" },
            { v: 82, s: "", l: fr ? "pierres en collection" : "stones in collection" },
            { v: 1200, s: "+", l: fr ? "projets réalisés" : "projects completed" },
            { v: 26, s: "", l: fr ? "créations sur mesure" : "bespoke creations" },
          ].map((c) => (
            <div key={c.l}>
              <p className="font-serif text-4xl md:text-5xl">
                <Counter to={c.v} suffix={c.s} run={isActive} />
              </p>
              <p className="mt-1 text-xs uppercase tracking-[0.25em] text-white/70">{c.l}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ProduitsSection({}: { isActive?: boolean }) {
  const locale = useLocale();
  const fr = locale === "fr";
  const [active, setActive] = useState(0);
  const panels = [
    { title: fr ? "La Collection" : "The Collection", img: "/materiaux/marbre/marbre-noir-portoro.webp", href: `/${locale}/produits` },
    { title: fr ? "Les Finitions" : "Finishes", img: "/materiaux/marbre/marbre-calacatta-gold.webp", href: `/${locale}/produits` },
    { title: fr ? "Texture Murale" : "Wall Texture", img: "/textures-murales/textures-hero.webp", href: `/${locale}/textures-murales` },
    { title: fr ? "Quelques Créations" : "A Few Creations", img: "/boutique/boutique-hero.webp", href: `/${locale}/boutique` },
  ];
  return (
    <section className="flex h-full flex-col bg-[#f6f3ee] px-8 pb-10 pt-28 text-[#1c1917] md:px-16">
      <h2 className="font-serif text-4xl md:text-5xl">{fr ? "Nos Produits" : "Our Products"}</h2>
      <div className="mt-8 flex flex-1 gap-2">
        {panels.map((p, i) => (
          <Link
            key={p.title}
            href={p.href}
            onMouseEnter={() => setActive(i)}
            className="group relative overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ flex: active === i ? 3.2 : 1 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={p.img}
              alt={p.title}
              className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
            {active === i ? (
              <div className="absolute bottom-0 left-0 p-8 text-white">
                <h3 className="font-serif text-3xl md:text-4xl">{p.title}</h3>
                <span className="mt-4 inline-block bg-[#c75306] px-6 py-2.5 text-xs uppercase tracking-[0.2em]">
                  {fr ? "Découvrir" : "Discover"}
                </span>
              </div>
            ) : (
              <span className="absolute bottom-8 left-1/2 -translate-x-1/2 rotate-180 whitespace-nowrap text-sm uppercase tracking-[0.3em] text-white [writing-mode:vertical-rl]">
                {p.title}
              </span>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
}

const DEMO_STONES = [
  { name: "Noir Portoro", slug: "marbre-noir-portoro" },
  { name: "Calacatta Gold", slug: "marbre-calacatta-gold" },
  { name: "Botticino", slug: "marbre-botticino" },
  { name: "Azul Macaubas", slug: "marbre-azul-macaubas" },
  { name: "Crema Marfil", slug: "marbre-crema-marfil" },
];

export function ConfigurateurSection({}: { isActive?: boolean }) {
  const locale = useLocale();
  const fr = locale === "fr";
  const [stone, setStone] = useState(DEMO_STONES[0]);
  return (
    <section className="flex h-full flex-col bg-[#f6f3ee] px-8 pb-10 pt-28 text-[#1c1917] md:px-16">
      <h2 className="font-serif text-4xl md:text-5xl">{fr ? "Configurateur 3D" : "3D Configurator"}</h2>
      <p className="mt-2 text-[#1c1917]/70">
        {fr ? "Essayez ici même — cliquez une pierre, la cuisine change." : "Try it right here — click a stone, the kitchen changes."}
      </p>
      <div className="relative mt-6 flex-1 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={stone.slug}
          src={`https://mtc-layers.pages.dev/layers/kitchen/bl5814/marble-${stone.slug}.webp`}
          alt={stone.name}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <span className="absolute left-6 top-6 bg-black/55 px-4 py-2 text-xs uppercase tracking-[0.25em] text-white">
          {stone.name}
        </span>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-4">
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
            <img src={`/materiaux/marbre/${s.slug}.webp`} alt={s.name} className="h-full w-full object-cover" />
          </button>
        ))}
        <Link
          href={`/${locale}/configurateur-cuisine`}
          className="ml-auto bg-[#c75306] px-8 py-3 text-sm uppercase tracking-[0.2em] text-white"
        >
          {fr ? "Ouvrir le configurateur" : "Open the configurator"}
        </Link>
      </div>
    </section>
  );
}

export function ProjetsSection({}: { isActive?: boolean }) {
  const locale = useLocale();
  const fr = locale === "fr";
  const [split, setSplit] = useState(50);
  const ref = useRef<HTMLDivElement>(null);
  const move = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    setSplit(Math.min(96, Math.max(4, ((clientX - r.left) / r.width) * 100)));
  };
  return (
    <section className="flex h-full flex-col bg-[#f6f3ee] px-8 pb-10 pt-28 text-[#1c1917] md:px-16">
      <h2 className="font-serif text-4xl md:text-5xl">{fr ? "Nos Projets" : "Our Projects"}</h2>
      <p className="mt-2 text-[#1c1917]/70">
        {fr ? "Glissez pour voir avant / après." : "Drag to see before / after."}
      </p>
      <div
        ref={ref}
        className="relative mt-6 flex-1 cursor-ew-resize select-none overflow-hidden"
        onPointerMove={(e) => {
          if (e.buttons === 1 || e.pointerType !== "mouse") move(e.clientX);
        }}
        onPointerDown={(e) => move(e.clientX)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://mtc-layers.pages.dev/layers/kitchen/bl5814/marble-marbre-calacatta-gold.webp"
          alt={fr ? "Après" : "After"}
          className="absolute inset-0 h-full w-full object-cover"
          draggable={false}
        />
        <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://mtc-layers.pages.dev/layers/kitchen/bl5814/marble-marbre-noir-portoro.webp"
            alt={fr ? "Avant" : "Before"}
            className="absolute inset-0 h-full w-full object-cover grayscale"
            draggable={false}
          />
        </div>
        <span className="absolute left-6 top-6 bg-black/55 px-4 py-2 text-xs uppercase tracking-[0.25em] text-white">
          {fr ? "Avant" : "Before"}
        </span>
        <span className="absolute right-6 top-6 bg-black/55 px-4 py-2 text-xs uppercase tracking-[0.25em] text-white">
          {fr ? "Après" : "After"}
        </span>
        <div className="absolute top-0 h-full w-0.5 bg-white shadow" style={{ left: `${split}%` }}>
          <span className="absolute top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-lg shadow">
            ↔
          </span>
        </div>
      </div>
    </section>
  );
}
