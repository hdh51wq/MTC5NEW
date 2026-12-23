"use client";

// Hero slabs intro test (2026-12-21, user idea): after loading,
// slabs enter from every frame edge to the centre, stack behind the
// first slab, fan out from its sides, then navbar + button appear
// and the centre slab keeps switching stones.

import { useEffect, useRef, useState } from "react";

const STONES = [
  { name: "Noir Portoro", img: "/materiaux/marbre/marbre-noir-portoro.webp" },
  { name: "Calacatta Gold", img: "/materiaux/marbre/marbre-calacatta-gold.webp" },
  { name: "Azul Macaubas", img: "/materiaux/marbre/marbre-azul-macaubas.webp" },
  { name: "Botticino", img: "/materiaux/marbre/marbre-botticino.webp" },
  { name: "Black Marquina", img: "/materiaux/marbre/marbre-black-marquina.webp" },
  { name: "Crema Marfil", img: "/materiaux/marbre/marbre-crema-marfil.webp" },
  { name: "Galaxy", img: "/materiaux/marbre/marbre-galaxy.webp" },
];

// Entry direction per slab (from each frame edge/corner).
const ENTRIES = [
  { x: 0, y: -120 },
  { x: -120, y: -60 },
  { x: 120, y: -60 },
  { x: -120, y: 60 },
  { x: 120, y: 60 },
  { x: 0, y: 120 },
  { x: -120, y: 0 },
];

export default function HeroSlabsTest() {
  const [phase, setPhase] = useState(0); // 0 enter, 1 fan, 2 done
  const [center, setCenter] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    timers.current.push(setTimeout(() => setPhase(1), 1600));
    timers.current.push(setTimeout(() => setPhase(2), 2600));
    const iv = setInterval(() => {
      setCenter((c) => (c + 1) % STONES.length);
    }, 3000);
    return () => {
      timers.current.forEach(clearTimeout);
      clearInterval(iv);
    };
  }, []);

  const order = STONES.map((_, i) => (i - center + STONES.length) % STONES.length);

  return (
    <div
      className="relative h-[100svh] w-full overflow-hidden bg-[#141210]"
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setTilt({
          x: ((e.clientY - r.top) / r.height - 0.5) * -8,
          y: ((e.clientX - r.left) / r.width - 0.5) * 12,
        });
      }}
    >
      {/* fake navbar */}
      <div
        className="absolute inset-x-0 top-0 z-30 flex items-center justify-between px-8 py-5 text-white transition-all duration-1000"
        style={{
          opacity: phase === 2 ? 1 : 0,
          transform: phase === 2 ? "translateY(0)" : "translateY(-24px)",
        }}
      >
        <span className="text-lg font-semibold tracking-[0.3em]">MTC</span>
        <span className="hidden gap-8 text-xs uppercase tracking-[0.2em] md:flex">
          <span>Collection</span>
          <span>Configurateur 3D</span>
          <span>Projets</span>
          <span>Contact</span>
        </span>
        <span className="bg-[#c75306] px-4 py-2 text-xs uppercase tracking-[0.2em]">
          Catalogue
        </span>
      </div>

      {/* slabs */}
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{ perspective: "1200px" }}
      >
        <div
          className="relative h-[62svh] w-[min(46svh,80vw)] transition-transform duration-300 ease-out"
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          }}
        >
          {STONES.map((stone, i) => {
            const pos = order[i]; // 0 = centre
            const side = pos === 0 ? 0 : pos <= 3 ? pos : pos - STONES.length;
            const entry = ENTRIES[i];
            const entered = phase >= 1 || i === 0;
            const fanned = phase >= 1;
            const x = !entered
              ? entry.x
              : fanned
                ? side * 46
                : 0;
            const y = !entered ? entry.y : 0;
            const rot = fanned ? side * 7 : 0;
            const scale = pos === 0 ? 1 : 0.92 - Math.abs(side) * 0.04;
            return (
              <div
                key={stone.name}
                className="absolute inset-0 overflow-hidden shadow-[0_40px_80px_rgba(0,0,0,0.6)]"
                style={{
                  zIndex: 20 - Math.abs(side),
                  transform: `translate(${x}%, ${y}%) rotateY(${rot}deg) scale(${scale})`,
                  transition:
                    "transform 1.1s cubic-bezier(0.22,1,0.36,1), opacity 0.8s",
                  transitionDelay: phase === 0 ? `${i * 0.12}s` : "0s",
                  opacity: entered || phase > 0 ? 1 : 0,
                  filter: pos === 0 ? "none" : "brightness(0.72)",
                }}
                onClick={() => setCenter(i)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={stone.img}
                  alt={stone.name}
                  className="h-full w-full object-cover"
                  draggable={false}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* name + button */}
      <div
        className="absolute inset-x-0 bottom-[6svh] z-30 flex flex-col items-center gap-4 transition-all duration-1000"
        style={{
          opacity: phase === 2 ? 1 : 0,
          transform: phase === 2 ? "translateY(0)" : "translateY(24px)",
        }}
      >
        <p className="text-sm uppercase tracking-[0.35em] text-white/90">
          {STONES[center].name}
        </p>
        <button className="bg-[#c75306] px-8 py-3 text-sm uppercase tracking-[0.2em] text-white transition hover:bg-[#a84305]">
          Parcourir la collection
        </button>
      </div>
    </div>
  );
}
