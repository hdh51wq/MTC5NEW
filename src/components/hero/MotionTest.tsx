"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const PROJECTS = [
  { img: "https://mtc-layers.pages.dev/layers/kitchen/bl5814/marble-marbre-noir-portoro.webp", title: "Cuisine — Noir Portoro" },
  { img: "https://mtc-layers.pages.dev/layers/kitchen/bl5814/marble-marbre-calacatta-gold.webp", title: "Cuisine — Calacatta Gold" },
  { img: "/boutique/boutique-hero.webp", title: "Quelques Créations" },
  { img: "/textures-murales/textures-hero.webp", title: "Texture Murale" },
  { img: "/materiaux/marbre/marbre-azul-macaubas.webp", title: "Azul Macaubas" },
  { img: "/materiaux/marbre/marbre-botticino.webp", title: "Botticino" },
  { img: "/materiaux/marbre/marbre-black-marquina.webp", title: "Black Marquina" },
  { img: "/materiaux/marbre/marbre-crema-marfil.webp", title: "Crema Marfil" },
];

function useScrollProgress(ref: React.RefObject<HTMLDivElement | null>) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      setP(Math.min(1, Math.max(0, -r.top / total)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [ref]);
  return p;
}

function Tunnel() {
  const ref = useRef<HTMLDivElement>(null);
  const p = useScrollProgress(ref);
  return (
    <div ref={ref} className="relative h-[420vh] bg-neutral-950">
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden" style={{ perspective: "900px" }}>
        <h2 className="absolute top-10 z-20 font-serif text-5xl italic text-white">Nos Projets</h2>
        {PROJECTS.map((pr, i) => {
          const depth = i - p * (PROJECTS.length - 0.4);
          const z = -depth * 620;
          const opacity = depth < -0.55 ? 0 : Math.max(0, 1 - Math.abs(depth) * 0.32);
          const x = (i % 2 === 0 ? -1 : 1) * Math.min(1, Math.abs(depth)) * 14;
          return (
            <figure key={i} className="absolute w-[72vw] max-w-3xl"
              style={{ transform: `translate3d(${x}vw,0,${z}px)`, opacity, zIndex: 10 - i }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pr.img} alt={pr.title} className="aspect-[16/10] w-full object-cover shadow-2xl" />
              <figcaption className="mt-3 text-center text-xs uppercase tracking-[0.3em] text-white/80">{pr.title}</figcaption>
            </figure>
          );
        })}
        <p className="absolute bottom-8 z-20 text-[11px] uppercase tracking-[0.3em] text-white/50">Scroll — tunnel projets</p>
      </div>
    </div>
  );
}

function Spiral() {
  const ref = useRef<HTMLDivElement>(null);
  const p = useScrollProgress(ref);
  return (
    <div ref={ref} className="relative h-[320vh] bg-[#f7f5f1]">
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden">
        <h2 className="absolute top-10 font-serif text-4xl italic">Spiral Scroll — Pierres</h2>
        {PROJECTS.map((pr, i) => {
          const a = (i / PROJECTS.length) * Math.PI * 2 + p * Math.PI * 2.4;
          const r = 34 - p * 10;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r * 0.55;
          const s = 0.55 + (Math.sin(a) + 1) * 0.35;
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={pr.img} alt="" className="absolute aspect-[4/5] w-40 object-cover shadow-xl md:w-56"
              style={{ transform: `translate(${x}vw,${y}vh) scale(${s}) rotate(${Math.cos(a) * 8}deg)`, zIndex: Math.round(s * 10) }} />
          );
        })}
      </div>
    </div>
  );
}

function Turntable() {
  const ref = useRef<HTMLDivElement>(null);
  const p = useScrollProgress(ref);
  const specs = ["Ø 120 cm", "Épaisseur 2 cm", "82 pierres au choix", "Finition suede / lustré"];
  return (
    <div ref={ref} className="relative h-[300vh] bg-white">
      <div className="sticky top-0 flex h-screen flex-col items-center justify-center overflow-hidden">
        <h2 className="absolute top-10 font-serif text-4xl italic">Scroll Rotation — Boutique</h2>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/boutique/boutique-hero.webp" alt="" className="aspect-square w-[52vmin] rounded-full object-cover shadow-2xl"
          style={{ transform: `rotate(${p * 360}deg) scale(${1 + p * 0.12})` }} />
        <div className="mt-10 flex gap-3">
          {specs.map((s, i) => (
            <span key={s} className="rounded-full border px-4 py-2 text-xs uppercase tracking-widest transition-all duration-500"
              style={{ opacity: p > i / specs.length ? 1 : 0.15, transform: `translateY(${p > i / specs.length ? 0 : 12}px)` }}>{s}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function Flythrough() {
  const ref = useRef<HTMLDivElement>(null);
  const p = useScrollProgress(ref);
  return (
    <div ref={ref} className="relative h-[320vh] bg-black">
      <div className="sticky top-0 h-screen overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/usine/decoupe/debiteuse-a-pont-1.webp" alt="" className="h-full w-full object-cover"
          style={{ transform: `scale(${1 + p * 1.6}) translateY(${p * -6}%)`, filter: `brightness(${0.75 + p * 0.35})` }} />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
          <h2 className="font-serif text-6xl italic" style={{ opacity: 1 - p * 1.4, transform: `translateY(${p * -60}px)` }}>L&apos;Usine</h2>
          <p className="mt-4 text-sm uppercase tracking-[0.3em]" style={{ opacity: Math.max(0, p * 2 - 0.6) }}>Découpe · Polissage · Finition</p>
        </div>
        <p className="absolute bottom-8 w-full text-center text-[11px] uppercase tracking-[0.3em] text-white/60">Scroll — flythrough usine</p>
      </div>
    </div>
  );
}

function InkReveal() {
  const ref = useRef<HTMLDivElement>(null);
  const p = useScrollProgress(ref);
  const r = Math.min(140, p * 220);
  return (
    <div ref={ref} className="relative h-[260vh] bg-neutral-100">
      <div className="sticky top-0 flex h-screen flex-col items-center justify-center">
        <h2 className="mb-8 font-serif text-4xl italic">Ink Reveal — Pierre</h2>
        <div className="relative aspect-[16/10] w-[76vw] max-w-4xl overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/materiaux/marbre/marbre-noir-portoro.webp" alt="" className="absolute inset-0 h-full w-full object-cover grayscale" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/materiaux/marbre/marbre-noir-portoro.webp" alt="" className="absolute inset-0 h-full w-full object-cover"
            style={{ clipPath: `circle(${r}% at 50% 55%)` }} />
        </div>
        <p className="mt-6 text-xs uppercase tracking-[0.3em] text-neutral-500">Noir Portoro se révèle au scroll</p>
      </div>
    </div>
  );
}

function LivingPortrait() {
  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-black">
      <style>{`@keyframes mtcShimmer{0%{transform:scale(1.08) translate(0,0)}50%{transform:scale(1.14) translate(-1.5%,1%)}100%{transform:scale(1.08) translate(0,0)}}
      @keyframes mtcLight{0%{background-position:-120% 0}100%{background-position:220% 0}}`}</style>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/materiaux/marbre/marbre-calacatta-gold.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-90"
        style={{ animation: "mtcShimmer 18s ease-in-out infinite" }} />
      <div className="absolute inset-0" style={{
        background: "linear-gradient(105deg, transparent 40%, rgba(255,240,210,0.28) 50%, transparent 60%)",
        backgroundSize: "220% 100%", animation: "mtcLight 7s ease-in-out infinite",
      }} />
      <div className="relative z-10 text-center text-white drop-shadow">
        <p className="text-[11px] uppercase tracking-[0.35em]">Living Portrait — 6</p>
        <h2 className="mt-3 font-serif text-6xl italic">Calacatta Gold</h2>
        <p className="mt-3 text-white/85">La lumière voyage sur les veines, la pierre vit.</p>
      </div>
    </section>
  );
}

const CONF_STONES = [
  { name: "Noir Portoro", tex: "/materiaux/marbre/marbre-noir-portoro.webp", layer: "marble-marbre-noir-portoro" },
  { name: "Calacatta Gold", tex: "/materiaux/marbre/marbre-calacatta-gold.webp", layer: "marble-marbre-calacatta-gold" },
  { name: "Azul Macaubas", tex: "/materiaux/marbre/marbre-azul-macaubas.webp", layer: "marble-marbre-azul-macaubas" },
  { name: "Botticino", tex: "/materiaux/marbre/marbre-botticino.webp", layer: "marble-marbre-botticino" },
];

function GlassConfigurator() {
  const [sel, setSel] = useState(0);
  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-neutral-900 py-20">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/configurateur/photo-kitchen/bl5814/bl5814-original.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
      <img key={CONF_STONES[sel].layer}
        src={`https://mtc-layers.pages.dev/layers/kitchen/bl5814/${CONF_STONES[sel].layer}.webp`}
        alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30" />
      <h2 className="absolute top-10 z-10 font-serif text-4xl italic text-white drop-shadow">Configurateur — verre flottant (7)</h2>
      <div className="absolute bottom-10 left-1/2 z-10 flex w-[92vw] max-w-3xl -translate-x-1/2 flex-col items-center gap-4 rounded-3xl border border-white/25 bg-white/10 px-6 py-5 shadow-2xl backdrop-blur-xl">
        <div className="flex flex-wrap justify-center gap-3">
          {CONF_STONES.map((s, i) => (
            <button key={s.name} onClick={() => setSel(i)}
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs text-white transition ${sel === i ? "border-[#c75306] bg-[#c75306]" : "border-white/40 bg-white/10 hover:bg-white/25"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.tex} alt="" className="h-6 w-6 rounded-full object-cover" />
              {s.name}
            </button>
          ))}
        </div>
        <div className="flex w-full items-center justify-between text-white">
          <span className="text-sm">{CONF_STONES[sel].name} · Plan de travail + crédence</span>
          <Link href="/fr/devis" className="rounded-full bg-white px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-neutral-900">Demander un devis</Link>
        </div>
      </div>
    </section>
  );
}

export default function MotionTest() {
  return (
    <div>
      <section className="flex min-h-[70vh] flex-col items-center justify-center bg-[#f7f5f1] px-8 text-center">
        <p className="text-[11px] uppercase tracking-[0.35em] text-neutral-500">MotionSites idées — test complet</p>
        <h1 className="mt-4 font-serif text-5xl italic md:text-7xl">Scroll pour tester</h1>
        <p className="mt-4 max-w-xl text-neutral-600">2 Tunnel Projets · Spiral · Rotation Boutique · Flythrough Usine · Ink Reveal · 6 Living Portrait · 7 Configurateur verre</p>
      </section>
      <Tunnel />
      <Spiral />
      <Turntable />
      <Flythrough />
      <InkReveal />
      <LivingPortrait />
      <GlassConfigurator />
      <section className="flex min-h-[50vh] items-center justify-center bg-[#f7f5f1]">
        <p className="font-serif text-3xl italic">Fin du test — dis-moi lesquels garder.</p>
      </section>
    </div>
  );
}
