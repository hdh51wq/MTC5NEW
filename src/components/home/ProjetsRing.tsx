"use client";

// AVEA-style projects ring (approved preview 2026-12-27,
// mtc-projects-ring-preview.vercel.app) replacing the tunnel in the
// Nos Projets panel. ProjetsShowcase kept in repo for revert.
// Wheel rule: while this panel is active the wheel rotates the ring
// (HomePanelManager yields); panels change via gauge, navbar,
// ArrowUp/ArrowDown, vertical touch swipe, or the prev/next section
// buttons below — the user is never trapped.

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { projects } from "@/data/projects";
import { localized, type Locale } from "@/types/content";

const N = projects.length;
// Index of the main (named) photo inside each project's images[] —
// the ring panel shows it, and it leads the project gallery.
const MAIN_INDEX: Record<string, number> = {
  "four-seasons": 5, sheraton: 1, oceana: 2, "attijari-bank": 0,
  biat: 4, lac: 2, "mendes-france": 1, mosquee: 7, rosaces: 3,
  tables: 2, zemni: 0,
};
// Aspect ratios aligned with images[] in src/data/projects.ts.
const ASPECTS: Record<string, number[]> = {
  "four-seasons": [1.286, 1.038, 1.533, 1.453, 1.579, 1.756, 1.672, 0.728, 1.5, 1.5, 1.5, 1.453, 1.448, 1.425, 1.448, 1.5, 1.5, 1.5, 0.667, 1.5, 1.465],
  sheraton: [1.826, 1.778], oceana: [1.499, 1.522, 1.5],
  "attijari-bank": [1.499], biat: [1.777, 1.777, 1.777, 1.777, 1.499],
  lac: [1.502, 1.499, 1.502], "mendes-france": [1.499, 1.499],
  mosquee: [1.5, 1.499, 1.499, 1.499, 1.499, 1.499, 1.499, 1.499],
  rosaces: [1.333, 0.749, 0.667, 1.333],
  tables: [1.501, 1.501, 1.501], zemni: [1.499],
};

type View = "showcase" | "list" | "slider";

export default function ProjetsRing({ isActive = true }: { isActive?: boolean }) {
  const locale = useLocale() as Locale;
  const fr = locale === "fr";
  const L = {
    titleA: fr ? "Nos" : "Our", titleB: fr ? "Projets" : "Projects",
    sub: fr ? "Réalisations en pierre naturelle" : "Natural stone projects",
    open: fr ? "OUVRIR LE PROJET" : "OPEN PROJECT",
    hint: fr ? "Scroll / Glisser pour tourner" : "Scroll / Drag to rotate",
    prevSection: fr ? "Section précédente" : "Previous section",
    nextSection: fr ? "Section suivante" : "Next section",
    close: fr ? "FERMER ✕" : "CLOSE ✕",
    prevProject: fr ? "PROJET PRÉCÉDENT" : "PREVIOUS PROJECT",
    nextProject: fr ? "PROJET SUIVANT ↓" : "NEXT PROJECT ↓",
    explore: fr ? "Défiler pour explorer" : "Scroll to explore",
    tunisia: fr ? "Tunisie" : "Tunisia",
  };

  const rootRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shadeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const markerRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>("showcase");
  const [active, setActive] = useState(0);
  const [openI, setOpenI] = useState<number | null>(null);
  const [projI, setProjI] = useState(0);
  const [innerCls, setInnerCls] = useState("");

  const s = useRef({
    cur: 0, target: 0, intro: 0, vel: 0,
    blend: { showcase: 1, list: 0, slider: 0 } as Record<View, number>,
    view: "showcase" as View, hoverCentre: false, autoPauseUntil: 0,
    drag: null as null | { x: number; t: number }, moved: 0,
    prog: 0, progT: 0, maxScroll: 1, startX: 0, transitioning: false,
    frames: [] as { x: number; w: number }[],
  });
  const activeRef = useRef(0);
  const openRef = useRef<number | null>(null);
  openRef.current = openI;
  const trackRef = useRef<HTMLDivElement>(null);
  const bandRef = useRef<HTMLDivElement>(null);
  const projTitleRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLElement>(null);
  const prevLabelRef = useRef<HTMLButtonElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const frameImgRefs = useRef<(HTMLImageElement | null)[]>([]);

  const wrap = (d: number) => { d = ((d % N) + N) % N; return d > N / 2 ? d - N : d; };
  const goTo = useCallback((i: number) => {
    s.current.target += wrap(i - s.current.target);
    s.current.autoPauseUntil = performance.now() + 4000;
  }, []);

  const gallery = (i: number) => {
    const p = projects[i]; const mi = MAIN_INDEX[p.id] ?? 0;
    const order = [mi, ...p.images.map((_, k) => k).filter((k) => k !== mi)];
    return order.map((k) => ({ src: p.images[k], ar: ASPECTS[p.id]?.[k] ?? 1.5 }));
  };

  const layoutProj = useCallback(() => {
    const st = s.current; const band = bandRef.current; if (!band) return;
    const mobile = window.innerWidth < 700;
    const bandH = band.clientHeight || window.innerHeight * (mobile ? 0.44 : 0.56);
    const items = gallery(projI);
    const widths = items.map(({ ar }) => bandH * Math.max(0.62, Math.min(mobile ? 1.25 : 1.45, ar)));
    st.frames = []; let x = mobile ? window.innerWidth * 0.06 : window.innerWidth * 0.52;
    st.startX = x;
    widths.forEach((w) => { st.frames.push({ x, w }); x += w + 6; });
    const endW = mobile ? window.innerWidth * 0.64 : window.innerWidth * 0.32;
    st.maxScroll = Math.max(window.innerWidth * 0.55, st.startX + (x - st.startX) + endW - window.innerWidth * 0.94);
    // set frame widths in DOM
    trackRef.current?.querySelectorAll<HTMLElement>(".pr-frame").forEach((el, k) => { el.style.width = widths[k] + "px"; });
  }, [projI]);

  const projFrame = useCallback((snap = false) => {
    const st = s.current;
    st.prog += (st.progT - st.prog) * (snap ? 1 : 0.075);
    const px = st.prog * st.maxScroll, W = window.innerWidth;
    if (trackRef.current) trackRef.current.style.transform = `translate3d(${st.startX - px}px,0,0)`;
    const t = Math.min(1, Math.max(0, st.prog) * 5);
    if (projTitleRef.current) {
      projTitleRef.current.style.transform = `translateX(${-t * 46}vw)`;
      projTitleRef.current.style.opacity = String(1 - t);
    }
    if (pctRef.current) pctRef.current.textContent = Math.round(Math.max(0, Math.min(1, st.prog)) * 100) + "%";
    if (prevLabelRef.current) prevLabelRef.current.style.opacity = st.prog < 0.04 ? "1" : String(Math.max(0, 1 - st.prog * 14));
    if (hintRef.current) hintRef.current.style.opacity = st.prog < 0.03 ? "1" : "0";
    st.frames.forEach((f, k) => {
      const img = frameImgRefs.current[k]; if (!img) return;
      const rel = Math.max(-1, Math.min(1, (f.x - px + f.w / 2 - W / 2) / W));
      img.style.transform = `scale(1.14) translateX(${rel * -16}px)`;
    });
  }, []);

  const gotoProject = useCallback((i: number) => {
    const st = s.current; if (st.transitioning) return;
    st.transitioning = true; setInnerCls("pr-leave");
    setTimeout(() => {
      setProjI(((i % N) + N) % N);
      st.prog = st.progT = 0;
      setInnerCls("pr-enter");
      requestAnimationFrame(() => requestAnimationFrame(() => {
        setInnerCls("pr-settle");
        setTimeout(() => { setInnerCls(""); st.transitioning = false; }, 650);
      }));
    }, 460);
  }, []);

  const openProject = (i: number) => {
    s.current.hoverCentre = false;
    pillRef.current?.classList.remove("pr-show");
    s.current.prog = s.current.progT = 0;
    setProjI(i); setOpenI(i);
  };
  const closeProject = useCallback(() => {
    setOpenI(null); goTo(projI);
    s.current.target = Math.round(s.current.target);
    s.current.intro = 0; s.current.autoPauseUntil = performance.now() + 2500;
  }, [goTo, projI]);

  // layout project when opened / changed / resized
  useEffect(() => {
    if (openI === null) return;
    layoutProj(); projFrame(true);
    const onR = () => { const k = s.current.progT; layoutProj(); s.current.progT = s.current.prog = k; projFrame(true); };
    window.addEventListener("resize", onR);
    return () => window.removeEventListener("resize", onR);
  }, [openI, projI, layoutProj, projFrame]);

  // main RAF loop, only while panel active
  useEffect(() => {
    if (!isActive) return;
    s.current.intro = 0;
    let raf = 0;
    const layout = (v: View, d: number) => {
      const W = window.innerWidth, mobile = W < 700;
      if (v === "showcase") {
        const step = (2 * Math.PI) / N, R = mobile ? W * 0.95 : Math.min(W * 0.5, 700), a = d * step;
        return { x: Math.sin(a) * R, y: mobile ? -30 : -10, z: (Math.cos(a) - 1) * R, ry: (a * 180) / Math.PI, sc: 1, o: 1, sh: Math.max(0, (1 - Math.cos(a)) / 2) * 0.55 };
      }
      if (v === "list") return { x: mobile ? 0 : W * 0.06, y: d * (mobile ? 270 : 390) - 10, z: -Math.abs(d) * 60, ry: 0, sc: 0.92, o: Math.max(0, 1 - Math.max(0, Math.abs(d) - 1.6) * 0.9), sh: Math.min(0.5, Math.abs(d) * 0.18) };
      return { x: d * (mobile ? W * 0.72 : 435), y: mobile ? -30 : -10, z: -Math.abs(d) * 40, ry: 0, sc: 1, o: Math.max(0, 1 - Math.max(0, Math.abs(d) - 3.2) * 0.8), sh: Math.min(0.45, Math.abs(d) * 0.14) };
    };
    const frame = () => {
      const st = s.current;
      st.intro = Math.min(1, st.intro + 0.011);
      const ie = 1 - Math.pow(1 - st.intro, 3);
      if (openRef.current === null && st.view === "showcase" && !st.drag && !st.hoverCentre && st.intro >= 1 && performance.now() > st.autoPauseUntil) st.target += 0.0016;
      st.vel = st.target - st.cur; st.cur += st.vel * 0.065;
      (Object.keys(st.blend) as View[]).forEach((v) => { st.blend[v] += ((v === st.view ? 1 : 0) - st.blend[v]) * 0.07; });
      const skew = Math.max(-7, Math.min(7, st.vel * -3.2)) * st.blend.showcase;
      panelRefs.current.forEach((el, i) => {
        if (!el) return;
        const d = wrap(i - st.cur);
        const Lc = { x: 0, y: 0, z: 0, ry: 0, sc: 0, o: 0, sh: 0 };
        (Object.keys(st.blend) as View[]).forEach((v) => {
          const l = layout(v, d), b = st.blend[v];
          (Object.keys(Lc) as (keyof typeof Lc)[]).forEach((k) => { Lc[k] += l[k] * b; });
        });
        const sc = Lc.sc * (0.04 + 0.96 * ie);
        el.style.transform = `translate3d(${Lc.x * ie}px,${Lc.y * ie}px,${Lc.z * ie}px) rotateY(${Lc.ry}deg) skewY(${skew}deg) scale(${sc})`;
        el.style.opacity = String(Lc.o * ie);
        el.style.zIndex = String(100 - Math.round(Math.abs(d) * 10));
        const sh = shadeRefs.current[i]; if (sh) sh.style.opacity = String(Lc.sh);
      });
      if (markerRef.current) markerRef.current.style.transform = `translate(-50%,-50%) rotate(${Math.max(-30, Math.min(30, st.vel * 14))}deg)`;
      const act = ((Math.round(st.cur) % N) + N) % N;
      if (act !== activeRef.current) { activeRef.current = act; setActive(act); }
      if (openRef.current !== null) projFrame();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [isActive, projFrame]);

  // wheel: ring rotation / project gallery (manager yields on this panel)
  useEffect(() => {
    const root = rootRef.current; if (!root || !isActive) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const st = s.current;
      const dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
      if (openRef.current !== null) {
        if (st.transitioning) return;
        st.progT += (dy * 1.8) / st.maxScroll;
        if (st.progT > 1.1) { st.progT = 1; gotoProject(projIRef.current + 1); }
        else if (st.progT < -0.1) { st.progT = 0; gotoProject(projIRef.current - 1); }
        st.progT = Math.max(-0.12, Math.min(1.12, st.progT));
      } else {
        st.target += Math.max(-1.4, Math.min(1.4, dy * 0.0022));
        st.autoPauseUntil = performance.now() + 4000;
        const w = st as typeof st & { snapTimer?: ReturnType<typeof setTimeout> };
        if (w.snapTimer) clearTimeout(w.snapTimer);
        w.snapTimer = setTimeout(() => { st.target = Math.round(st.target); }, 220);
      }
    };
    root.addEventListener("wheel", onWheel, { passive: false });
    return () => root.removeEventListener("wheel", onWheel);
  }, [isActive, gotoProject]);
  const projIRef = useRef(0); projIRef.current = projI;

  // keyboard left/right + overlay keys (manager handles up/down panels)
  useEffect(() => {
    if (!isActive) return;
    const onKey = (e: KeyboardEvent) => {
      const st = s.current;
      if (openRef.current !== null) {
        if (e.key === "Escape") closeProject();
        if (e.key === "ArrowRight" || e.key === "ArrowDown") st.progT = Math.min(1, st.progT + 0.09);
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") st.progT = Math.max(0, st.progT - 0.09);
      } else {
        if (e.key === "ArrowRight") st.target += 1;
        if (e.key === "ArrowLeft") st.target -= 1;
        st.autoPauseUntil = performance.now() + 4000;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isActive, closeProject]);

  const setViewAll = (v: View) => {
    setView(v); s.current.view = v;
    s.current.target = Math.round(s.current.target);
    s.current.autoPauseUntil = performance.now() + 4000;
  };

  const gotoSection = (dir: 1 | -1) =>
    window.dispatchEvent(new CustomEvent("mtc-goto-panel", { detail: { id: dir > 0 ? "conseils" : "configurateur" } }));

  const p = projects[active];
  const pp = projects[projI];
  const prevP = projects[(projI - 1 + N) % N];
  const nextP = projects[(projI + 1) % N];

  return (
    <div ref={rootRef} className="relative h-[100dvh] w-full overflow-hidden bg-white text-[#111]">
      <style>{`
        .pr-panel{position:absolute;left:50%;top:50%;width:min(330px,26vw);aspect-ratio:1/1;margin-left:calc(min(330px,26vw)/-2);margin-top:calc(min(330px,26vw)/-2);will-change:transform,opacity}
        @media(max-width:700px){.pr-panel{width:46vw;margin-left:-23vw;margin-top:-23vw}}
        #pr-pill{opacity:0;transition:opacity .2s}#pr-pill.pr-show{opacity:1}
        .pr-inner{position:absolute;inset:0;will-change:transform,opacity}
        .pr-leave{transition:transform .45s cubic-bezier(.6,0,.8,.4),opacity .45s;transform:translateX(-7vw);opacity:0}
        .pr-enter{transition:none;transform:translateX(7vw);opacity:0}
        .pr-settle{transition:transform .6s cubic-bezier(.2,.8,.2,1),opacity .6s;transform:none;opacity:1}
      `}</style>

      {/* title + view switcher (below navbar) */}
      <div className={`absolute left-5 md:left-9 top-[calc(var(--header-h)+1.2rem)] z-[15] transition-opacity duration-300 ${openI !== null ? "opacity-0 pointer-events-none" : ""}`}>
        <h2 className="font-display text-[clamp(30px,4vw,52px)] leading-[1.02]">
          {L.titleA} <em className="text-[#c46a1b]">{L.titleB}</em>
        </h2>
        <p className="mt-2 text-[11px] uppercase tracking-[0.28em] text-neutral-400">{L.sub}</p>
      </div>
      <nav className={`absolute left-5 md:left-auto md:right-24 top-[calc(var(--header-h)+5.2rem)] md:top-[calc(var(--header-h)+1.4rem)] z-[15] flex gap-4 md:gap-6 transition-opacity duration-300 ${openI !== null ? "opacity-0 pointer-events-none" : ""}`} aria-label="Views">
        {(["showcase", "list", "slider"] as View[]).map((v) => (
          <button key={v} onClick={() => setViewAll(v)}
            className={`text-[11px] md:text-[13px] font-semibold uppercase tracking-[0.14em] transition-colors hover:text-black ${view === v ? "text-black" : "text-[#b5b5b5]"}`}>
            {v}
          </button>
        ))}
      </nav>

      {/* stage */}
      <div className="absolute inset-0 cursor-grab active:cursor-grabbing" style={{ perspective: "1500px", touchAction: "pan-y" }}
        onPointerDown={(e) => { if (openI !== null) return; s.current.drag = { x: e.clientX, t: s.current.target }; s.current.moved = 0; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
        onPointerMove={(e) => {
          const st = s.current; const pw = panelRefs.current[0]?.offsetWidth ?? 330;
          st.hoverCentre = openI === null && Math.abs(e.clientX - window.innerWidth / 2) < pw / 2 && Math.abs(e.clientY - window.innerHeight / 2) < pw / 2;
          const pill = pillRef.current;
          if (pill) { pill.classList.toggle("pr-show", st.hoverCentre && !st.drag); pill.style.transform = `translate(${e.clientX + 16}px,${e.clientY + 18}px)`; }
          if (!st.drag) return;
          const dx = e.clientX - st.drag.x; st.moved = Math.max(st.moved, Math.abs(dx));
          st.target = st.drag.t - dx / (st.view === "list" ? 260 : 340);
          st.autoPauseUntil = performance.now() + 4000;
        }}
        onPointerLeave={() => { s.current.hoverCentre = false; pillRef.current?.classList.remove("pr-show"); }}
        onPointerUp={(e) => {
          const st = s.current; const wasDrag = st.moved > 7; st.drag = null;
          if (openI !== null) return;
          if (wasDrag) { st.target = Math.round(st.target); st.autoPauseUntil = performance.now() + 4000; return; }
          const el = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>("[data-pr-i]");
          const pw = panelRefs.current[0]?.offsetWidth ?? 330;
          const nearCentre = Math.abs(e.clientX - window.innerWidth / 2) < pw / 2 && Math.abs(e.clientY - window.innerHeight / 2) < pw / 2;
          if (nearCentre) openProject(activeRef.current);
          else if (el) goTo(Number(el.dataset.prI));
        }}>
        <div className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
          {projects.map((pr, i) => (
            <div key={pr.id} data-pr-i={i} ref={(el) => { panelRefs.current[i] = el; }} className="pr-panel">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pr.images[MAIN_INDEX[pr.id] ?? 0]} alt={localized(pr.title, locale)}
                loading={i < 3 ? "eager" : "lazy"} draggable={false}
                className="block h-full w-full select-none object-cover" />
              <div ref={(el) => { shadeRefs.current[i] = el; }} className="pointer-events-none absolute inset-0 bg-white" style={{ opacity: 0 }} />
            </div>
          ))}
        </div>
      </div>

      <div ref={markerRef} className="pointer-events-none absolute left-1/2 top-1/2 z-[18] h-[9px] w-[9px] border-[1.5px] border-white mix-blend-difference" />
      <div id="pr-pill" ref={pillRef} className="pointer-events-none fixed left-0 top-0 z-[70] whitespace-nowrap rounded-full bg-[#111] px-4 py-2 text-[10.5px] font-semibold tracking-[0.22em] text-white">{L.open}</div>

      {/* LIST names */}
      <div className={`absolute left-9 top-1/2 z-[15] hidden -translate-y-1/2 transition-opacity duration-500 md:block ${view === "list" && openI === null ? "opacity-100" : "pointer-events-none opacity-0"}`}>
        {projects.map((pr, i) => (
          <div key={pr.id} onClick={() => goTo(i)}
            className={`cursor-pointer py-1 text-[15px] font-semibold uppercase tracking-[0.12em] transition-colors hover:text-neutral-600 ${i === active ? "text-black" : "text-[#c9c9c9]"}`}>
            {localized(pr.title, locale)}
          </div>
        ))}
      </div>

      {/* meta */}
      <div className={`pointer-events-none absolute inset-x-0 bottom-16 z-[15] text-center transition-opacity duration-300 ${view === "list" || openI !== null ? "opacity-0" : ""}`}>
        <div className="text-[11px] tracking-[0.3em] text-neutral-400">P{String(active + 1).padStart(3, "0")} — {localized(p.category, locale).toUpperCase()}</div>
        <div className="mt-1 font-display text-[clamp(24px,3vw,38px)]">{localized(p.title, locale)}</div>
        <div className="mt-1 text-[11px] uppercase tracking-[0.26em] text-neutral-500">{p.location ? localized(p.location, locale) : L.tunisia}</div>
      </div>

      {/* footer: hint, counter, section escape buttons */}
      <div className={`absolute inset-x-0 bottom-0 z-20 flex items-center justify-between px-5 py-5 text-[11px] uppercase tracking-[0.26em] text-neutral-400 transition-opacity duration-300 md:pl-24 md:pr-52 ${openI !== null ? "opacity-0 pointer-events-none" : ""}`}>
        <button onClick={() => gotoSection(-1)} className="rounded-full border border-neutral-300 px-5 py-2.5 text-[15px] font-semibold text-black transition-colors hover:border-black">↑ <span className="hidden sm:inline">{L.prevSection}</span></button>
        <span className="hidden md:inline">{L.hint}</span>
        <span className="whitespace-nowrap font-semibold text-black">{String(active + 1).padStart(2, "0")} / {N}</span>
        <button onClick={() => gotoSection(1)} className="mr-36 rounded-full border border-neutral-300 px-5 py-2.5 text-[15px] font-semibold text-black transition-colors hover:border-black sm:mr-0"><span className="hidden sm:inline">{L.nextSection} </span>↓</button>
      </div>

      {/* AVEA project page overlay */}
      {openI !== null && (
        <section role="dialog" aria-modal="true" data-modal="true" aria-label={localized(pp.title, locale)}
          className="fixed inset-0 z-[90] cursor-grab overflow-hidden bg-white active:cursor-grabbing" style={{ touchAction: "none" }}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("button")) return;
            const st = s.current as typeof s.current & { pDrag?: { x: number; y: number; t: number }; pVel?: number; lastT?: number };
            st.pDrag = { x: e.clientX, y: e.clientY, t: st.progT }; st.pVel = 0; st.lastT = performance.now();
            (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={(e) => {
            const st = s.current as typeof s.current & { pDrag?: { x: number; y: number; t: number }; pVel?: number; lastT?: number };
            if (!st.pDrag || st.transitioning) return;
            const dx = e.clientX - st.pDrag.x, dy = e.clientY - st.pDrag.y;
            const d = Math.abs(dx) > Math.abs(dy) ? -dx : -dy;
            const nt = st.pDrag.t + d / st.maxScroll, now = performance.now();
            st.pVel = ((nt - st.progT) / Math.max(1, now - (st.lastT ?? now))) * 16; st.lastT = now; st.progT = nt;
            if (st.progT > 1.1) { st.progT = 1; gotoProject(projI + 1); }
            else if (st.progT < -0.1) { st.progT = 0; gotoProject(projI - 1); }
            st.progT = Math.max(-0.12, Math.min(1.12, st.progT));
          }}
          onPointerUp={() => {
            const st = s.current as typeof s.current & { pDrag?: unknown; pVel?: number };
            if (st.pDrag && !st.transitioning) st.progT = Math.max(0, Math.min(1, st.progT + (st.pVel ?? 0) * 6));
            st.pDrag = undefined;
          }}>
          <div className={`pr-inner ${innerCls}`}>
            <button ref={prevLabelRef} onClick={() => gotoProject(projI - 1)}
              className="absolute left-1/2 top-[calc(var(--header-h)+0.8rem)] z-[5] -translate-x-1/2 whitespace-nowrap text-[10px] md:text-[11px] font-semibold tracking-[0.26em] text-[#b5b5b5] transition-colors hover:text-black">
              ↑&nbsp; {L.prevProject} — {localized(prevP.title, locale).toUpperCase()}
            </button>
            <button onClick={closeProject} className="absolute right-5 top-[calc(var(--header-h)+0.8rem)] md:right-24 z-[6] text-[12px] font-semibold tracking-[0.22em] text-black">{L.close}</button>
            <div ref={projTitleRef} className="absolute left-5 right-5 top-[104px] z-[4] md:left-24 md:right-auto md:top-auto md:bottom-[22vh] md:w-[min(38vw,560px)]" style={{ willChange: "transform,opacity" }}>
              <div className="text-[11px] tracking-[0.3em] text-neutral-400">P{String(projI + 1).padStart(3, "0")} — {localized(pp.category, locale).toUpperCase()}</div>
              <h2 className="my-2 font-display text-4xl leading-[1.04] md:my-3 md:text-[clamp(38px,4.6vw,68px)]">{localized(pp.title, locale)}</h2>
              <div className="text-[11px] uppercase tracking-[0.26em] text-[#c46a1b]">{pp.location ? localized(pp.location, locale) : L.tunisia}</div>
              <p className="mt-3 line-clamp-3 max-w-[44ch] text-[14.5px] font-light leading-[1.65] text-neutral-600 md:mt-4 md:line-clamp-none md:text-[16.5px]">{localized(pp.description, locale)}</p>
            </div>
            <div ref={bandRef} className="absolute left-0 top-[62%] z-[2] h-[44vh] -translate-y-[54%] md:top-1/2 md:h-[56vh]">
              <div ref={trackRef} className="flex h-full gap-[6px] pr-[6px]" style={{ willChange: "transform" }}>
                {gallery(projI).map((g, k) => (
                  <div key={g.src} className="pr-frame h-full flex-none overflow-hidden bg-neutral-100" style={{ width: 400 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img ref={(el) => { frameImgRefs.current[k] = el; }} src={g.src}
                      alt={`${localized(pp.title, locale)} ${k + 1}`} loading={k > 2 ? "lazy" : "eager"} draggable={false}
                      className="block h-full w-full select-none object-cover" style={{ transform: "scale(1.14)", willChange: "transform" }} />
                  </div>
                ))}
                <div className="flex h-full w-[64vw] flex-none flex-col justify-center pl-[4vw] md:w-[32vw]">
                  <div className="text-[11px] font-semibold tracking-[0.26em] text-[#b5b5b5]">{L.nextProject}</div>
                  <div className="mt-3 font-display text-[clamp(30px,3.4vw,52px)] leading-[1.08]">{localized(nextP.title, locale)}</div>
                </div>
              </div>
            </div>
            <div ref={hintRef} className="absolute bottom-7 left-9 z-[5] hidden text-[11px] uppercase tracking-[0.26em] text-neutral-300 md:block">{L.explore}</div>
            <div className="absolute bottom-6 left-1/2 z-[5] -translate-x-1/2 text-[13px] font-semibold tracking-[0.3em] text-[#b5b5b5]"><b ref={pctRef} className="font-semibold text-black">0%</b></div>
          </div>
        </section>
      )}
    </div>
  );
}
