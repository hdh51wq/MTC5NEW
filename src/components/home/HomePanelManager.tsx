"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
// Geode hero (Design 3, 2026-12-26) replaces HeroRock — kept in repo for revert.
const HeroGeode = dynamic(() => import("@/components/hero/HeroGeode"));
import VideoShowcase from "./VideoShowcase";
import UsineShowcase from "./UsineShowcase";
import ProductsPreview from "./ProductsPreview";
import ConfiguratorTeaser from "./ConfiguratorTeaser";
// AVEA ring replaces ProjetsShowcase tunnel (kept in repo for revert).
const ProjetsRing = dynamic(() => import("./ProjetsRing"));
import ConseilsSection, { FaqSection } from "./ConseilsSection";
import Footer from "@/components/layout/Footer";
import PanelIndicator, { PanelInfo } from "./PanelIndicator";
import { lockBodyScroll } from "@/lib/scrollLock";

export const HOME_PANELS: PanelInfo[] = [
  { id: "accueil", nameKey: "accueil", defaultLabel: "Accueil", isLight: true },
  { id: "video", nameKey: "video", defaultLabel: "Vidéo", isLight: false },
  { id: "usine", nameKey: "usine", defaultLabel: "L'usine", isLight: true },
  { id: "produits", nameKey: "produits", defaultLabel: "Nos Produits", isLight: true },
  // Couleurs section removed 2026-12-08 (user verdict): Notre Collection
  // is a popup again, not a homepage panel.
  { id: "configurateur", nameKey: "configurateur", defaultLabel: "Configurateur 3D", isLight: true },
  { id: "projets", nameKey: "projets", defaultLabel: "Nos Projets", isLight: true },
  { id: "conseils", nameKey: "blog", defaultLabel: "Blog & Conseil", isLight: true },
  // FAQ split out of the conseils panel 2026-12-10 (user request):
  // "Nos conseils et astuces" and "Questions fréquentes" are two
  // panels now. The navbar "Blog & Conseil" link still points at
  // #conseils; the FAQ panel is reached by scrolling one panel down.
  // nameKey "faq" has no nav-dictionary entry — PanelIndicator falls
  // back to defaultLabel ("Questions fréquentes").
  { id: "faq", nameKey: "faq", defaultLabel: "Questions fréquentes", isLight: true },
  { id: "footer", nameKey: "footer", defaultLabel: "Contact & Liens", isLight: true },
];

const TOTAL_PANELS = HOME_PANELS.length;
// Panel indices derived from the ids — never hard-code literals here.
// (2026-12-08: inserting Couleurs at index 4 left the three sections below
// pointing at the old indices 4/5/6, so their content stayed invisible.)
const CONFIGURATEUR_INDEX = HOME_PANELS.findIndex((p) => p.id === "configurateur");
const PRODUITS_INDEX = HOME_PANELS.findIndex((p) => p.id === "produits");
const PROJETS_INDEX = HOME_PANELS.findIndex((p) => p.id === "projets");
const CONSEILS_INDEX = HOME_PANELS.findIndex((p) => p.id === "conseils");
const FAQ_INDEX = HOME_PANELS.findIndex((p) => p.id === "faq");
const FOOTER_INDEX = HOME_PANELS.findIndex((p) => p.id === "footer");
const TRANSITION_DURATION = 0.85; // seconds
const LOCK_TIME_MS = 850; // ms fallback unlock timeout
// Quiet window after the last wheel event: the lock only releases once the
// scroll gesture has been silent this long, so one flick (trackpad /
// free-spinning mouse momentum keeps sending wheel events) moves one panel.
const GESTURE_QUIET_MS = 350;

// Read the target panel from the URL hash. NOTE: this must NOT be used
// as the useState initializer — during SSR/hydration `window` is
// undefined (or React reuses the server state), so the initializer
// always yields 0 and a hash landing stays on Accueil. Instead the
// hash is applied in a useLayoutEffect below, before first paint,
// with an instant (duration-0) jump so the user never sees a slide.
function getInitialPanelIndex(): number {
  if (typeof window === "undefined") return 0;
  const hash = window.location.hash.replace("#", "");
  if (!hash) return 0;
  const idx = HOME_PANELS.findIndex((p) => p.id === hash);
  return idx !== -1 ? idx : 0;
}

export default function HomePanelManager() {
  const [activePanelIndex, setActivePanelIndex] = useState(0);
  const activePanelIndexRef = useRef(0);
  // When true, the slider jumps instantly (transition duration 0) —
  // used only for the initial hash landing, before first paint.
  const [isInitialJump, setIsInitialJump] = useState(false);
  const isLockedRef = useRef(false);
  const lockTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lockUntilRef = useRef(0);

  const touchStartY = useRef<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartTime = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const conseilsPanelRef = useRef<HTMLDivElement>(null);
  const projetsPanelRef = useRef<HTMLDivElement>(null);
  const produitsPanelRef = useRef<HTMLDivElement>(null);
  const faqPanelRef = useRef<HTMLDivElement>(null);
  const footerPanelRef = useRef<HTMLDivElement>(null);

  // Tall panels with their own internal scroll (conseils, faq, footer):
  // wheel / touch / keyboard gestures scroll the content first and
  // only move to the next panel once the content is at its edge.
  const getScrollablePanelEl = useCallback((): HTMLElement | null => {
    const panelId = HOME_PANELS[activePanelIndexRef.current]?.id;
    if (panelId === "produits") return produitsPanelRef.current;
    if (panelId === "projets") return projetsPanelRef.current;
    if (panelId === "conseils") return conseilsPanelRef.current;
    if (panelId === "faq") return faqPanelRef.current;
    if (panelId === "footer") return footerPanelRef.current;
    return null;
  }, []);

  // Apply the URL hash panel instantly, before first paint. Runs on the
  // client after hydration (useLayoutEffect), so the first paint already
  // shows the right panel with no slide animation. This is what makes
  // anchor navigation from another page (e.g. /contact -> /#produits)
  // land on the right section instead of Accueil / the footer.
  useLayoutEffect(() => {
    const index = getInitialPanelIndex();
    if (index === 0 || index === activePanelIndexRef.current) return;
    setIsInitialJump(true);
    activePanelIndexRef.current = index;
    setActivePanelIndex(index);
    // Re-enable the normal slide transition after this instant jump.
    requestAnimationFrame(() => setIsInitialJump(false));
  }, []);

  // Keep activePanelIndexRef in sync with state
  useEffect(() => {
    activePanelIndexRef.current = activePanelIndex;
  }, [activePanelIndex]);

  // Clean up lock timer on unmount
  useEffect(() => {
    return () => {
      if (lockTimerRef.current) {
        clearTimeout(lockTimerRef.current);
      }
    };
  }, []);

  const isModalOpen = useCallback(() => {
    if (typeof document === "undefined") return false;
    return (
      document.querySelector('[role="dialog"]') !== null ||
      document.querySelector('[aria-modal="true"]') !== null ||
      document.querySelector('nav[aria-label="Mobile"]') !== null ||
      document.querySelector('[data-modal="true"]') !== null
    );
  }, []);

  const goToPanel = useCallback((targetIndex: number) => {
    const nextIndex = ((targetIndex % TOTAL_PANELS) + TOTAL_PANELS) % TOTAL_PANELS;

    if (activePanelIndexRef.current === nextIndex) return;

    // Lock transitions to prevent event flooding / skipping.
    // One scroll gesture moves one panel only: the lock releases at the
    // earliest 850 ms after the move, and wheel events arriving while
    // locked (trackpad / mouse momentum) push the release out — see the
    // wheel handler, which re-arms this timer on every locked event.
    isLockedRef.current = true;
    lockUntilRef.current = Date.now() + LOCK_TIME_MS;
    if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    lockTimerRef.current = setTimeout(() => {
      isLockedRef.current = false;
      lockTimerRef.current = null;
    }, LOCK_TIME_MS);

    if (nextIndex === PRODUITS_INDEX && produitsPanelRef.current) {
      produitsPanelRef.current.scrollTop = 0;
    }
    if (nextIndex === PROJETS_INDEX && projetsPanelRef.current) {
      projetsPanelRef.current.scrollTop = 0;
    }

    // Reset conseils scroll position when moving to the conseils panel
    if (nextIndex === CONSEILS_INDEX && conseilsPanelRef.current) {
      conseilsPanelRef.current.scrollTop = 0;
    }

    // Reset faq scroll position when moving to the faq panel
    if (nextIndex === FAQ_INDEX && faqPanelRef.current) {
      faqPanelRef.current.scrollTop = 0;
    }

    // Reset footer scroll position when moving to footer panel
    if (nextIndex === TOTAL_PANELS - 1 && footerPanelRef.current) {
      footerPanelRef.current.scrollTop = 0;
    }

    activePanelIndexRef.current = nextIndex;
    setActivePanelIndex(nextIndex);

    const panel = HOME_PANELS[nextIndex];
    if (panel && typeof window !== "undefined") {
      if (window.location.hash !== `#${panel.id}`) {
        window.history.replaceState(null, "", `#${panel.id}`);
      }
      window.dispatchEvent(
        new CustomEvent("mtc-panel-change", {
          detail: {
            index: nextIndex,
            id: panel.id,
            isLight: panel.isLight,
          },
        }),
      );
    }
  }, []);

  const goToNext = useCallback(() => {
    if (isLockedRef.current || isModalOpen()) return;
    goToPanel(activePanelIndexRef.current + 1);
  }, [goToPanel, isModalOpen]);

  const goToPrev = useCallback(() => {
    if (isLockedRef.current || isModalOpen()) return;
    goToPanel(activePanelIndexRef.current - 1);
  }, [goToPanel, isModalOpen]);

  // Custom navigation event listener & hash changes after mount.
  // The initial panel is already set synchronously from the hash (see
  // getInitialPanelIndex), so there is no post-mount jump here.
  useEffect(() => {
    const handleInitialHash = () => {
      const hash = window.location.hash.replace("#", "");
      if (!hash) return;
      const index = HOME_PANELS.findIndex((p) => p.id === hash);
      if (index !== -1) {
        goToPanel(index);
      }
    };

    const onCustomGoto = (e: Event) => {
      const customEvent = e as CustomEvent<{ id?: string; index?: number }>;
      if (typeof customEvent.detail?.index === "number") {
        goToPanel(customEvent.detail.index);
      } else if (customEvent.detail?.id) {
        const idx = HOME_PANELS.findIndex((p) => p.id === customEvent.detail.id);
        if (idx !== -1) {
          goToPanel(idx);
        }
      }
    };

    window.addEventListener("mtc-goto-panel", onCustomGoto);
    window.addEventListener("hashchange", handleInitialHash);

    // Initial broadcast of the actual active panel for Navbar / UI
    // (previously hardcoded to index 0, which desynced the navbar's
    // active item from the panel shown after a hash landing).
    const initialPanel = HOME_PANELS[activePanelIndexRef.current] ?? HOME_PANELS[0];
    window.dispatchEvent(
      new CustomEvent("mtc-panel-change", {
        detail: {
          index: activePanelIndexRef.current,
          id: initialPanel.id,
          isLight: initialPanel.isLight,
        },
      }),
    );

    return () => {
      window.removeEventListener("mtc-goto-panel", onCustomGoto);
      window.removeEventListener("hashchange", handleInitialHash);
    };
  }, [goToPanel]);

  // Mouse wheel listener
  useEffect(() => {
    let accumulatedDelta = 0;
    let resetTimer: NodeJS.Timeout | null = null;

    const onWheel = (e: WheelEvent) => {
      if (isModalOpen()) return;
      // Nos Projets ring: wheel rotates the ring (component handles it);
      // leave this panel via gauge / navbar / ArrowUp-Down / buttons.
      if (HOME_PANELS[activePanelIndexRef.current]?.id === "projets") return;
      // L'usine strip: wheel moves the cards first (component handles
      // it); at the last card it asks for the next panel itself.
      if (HOME_PANELS[activePanelIndexRef.current]?.id === "usine") return;

      if (isLockedRef.current) {
        e.preventDefault();
        // One gesture = one panel: while wheel events keep arriving
        // (trackpad / free-spinning mouse momentum), keep the lock alive
        // — release it only once the gesture has been quiet for
        // GESTURE_QUIET_MS, and never before the slide has finished.
        const now = Date.now();
        const releaseIn = Math.max(lockUntilRef.current - now, GESTURE_QUIET_MS);
        if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
        lockTimerRef.current = setTimeout(() => {
          isLockedRef.current = false;
          lockTimerRef.current = null;
        }, releaseIn);
        return;
      }

      // Normalize the wheel delta to pixels: some devices and synthetic
      // scrolls report lines (deltaMode 1) or pages (deltaMode 2) instead
      // of pixels, which made one gesture count as many panels (or
      // almost nothing) depending on the source.
      const deltaY =
        e.deltaMode === 1
          ? e.deltaY * 40
          : e.deltaMode === 2
            ? e.deltaY * window.innerHeight
            : e.deltaY;
      if (deltaY === 0) return;

      // Check if active panel has internal scrollable content
      // (footer) and let the gesture scroll it first.
      const scrollEl = getScrollablePanelEl();

      if (scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight + 4) {
        if (deltaY > 0) {
          // Scrolling down
          const atBottom = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 6;
          if (!atBottom) {
            // Allow native internal scroll inside the panel
            return;
          }
        } else if (deltaY < 0) {
          // Scrolling up
          const atTop = scrollEl.scrollTop <= 6;
          if (!atTop) {
            // Allow native internal scroll inside the panel
            return;
          }
        }
      }

      // Prevent default document vertical scroll
      e.preventDefault();

      // One gesture, one direction: a fast flick (trackpad / free-spinning
      // wheel) can end with tiny deltas in the opposite direction as it
      // settles. If the incoming delta flips sign against what has been
      // accumulated so far, drop the old accumulation instead of letting
      // the recoil build a move backwards.
      if (
        accumulatedDelta !== 0 &&
        Math.sign(deltaY) !== Math.sign(accumulatedDelta)
      ) {
        accumulatedDelta = 0;
      }
      accumulatedDelta += deltaY;

      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        accumulatedDelta = 0;
      }, 200);

      const threshold = 25;
      if (accumulatedDelta >= threshold) {
        accumulatedDelta = 0;
        goToNext();
      } else if (accumulatedDelta <= -threshold) {
        accumulatedDelta = 0;
        goToPrev();
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("wheel", onWheel);
      if (resetTimer) clearTimeout(resetTimer);
    };
  }, [goToNext, goToPrev, isModalOpen, getScrollablePanelEl]);

  // Touch swipe listener (Mobile & Tablet)
  useEffect(() => {
    const onTouchStart = (e: TouchEvent) => {
      if (isModalOpen() || !e.touches[0]) return;
      touchStartY.current = e.touches[0].clientY;
      touchStartX.current = e.touches[0].clientX;
      touchStartTime.current = Date.now();
    };

    const onTouchMove = (e: TouchEvent) => {
      if (isModalOpen() || touchStartY.current === null || touchStartX.current === null || !e.touches[0]) {
        return;
      }
      const diffY = Math.abs(e.touches[0].clientY - touchStartY.current);
      const diffX = Math.abs(e.touches[0].clientX - touchStartX.current);

      const scrollEl = getScrollablePanelEl();

      if (scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight + 4) {
        const swipingUp = e.touches[0].clientY < touchStartY.current; // scrolling downwards
        const atBottom = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 6;
        const atTop = scrollEl.scrollTop <= 6;

        if ((swipingUp && !atBottom) || (!swipingUp && !atTop)) {
          // Allow internal scrolling in the panel
          return;
        }
      }

      if (diffY > diffX && diffY > 10) {
        // Vertical swipe, prevent native overscroll
        if (e.cancelable) {
          e.preventDefault();
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (
        isModalOpen() ||
        touchStartY.current === null ||
        !e.changedTouches[0] ||
        isLockedRef.current
      ) {
        touchStartY.current = null;
        touchStartX.current = null;
        return;
      }

      const deltaY = e.changedTouches[0].clientY - touchStartY.current;
      const deltaTime = Date.now() - touchStartTime.current;

      touchStartY.current = null;
      touchStartX.current = null;

      const scrollEl = getScrollablePanelEl();

      if (scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight + 4) {
        if (deltaY < 0) {
          // Swiping up (trying to advance to next panel)
          const atBottom = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 10;
          if (!atBottom) return;
        } else {
          // Swiping down (trying to go to previous panel)
          const atTop = scrollEl.scrollTop <= 10;
          if (!atTop) return;
        }
      }

      // Minimum swipe distance of 40px and within 650ms
      if (Math.abs(deltaY) > 40 && deltaTime < 650) {
        if (deltaY < 0) {
          goToNext();
        } else {
          goToPrev();
        }
      }
    };

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [goToNext, goToPrev, isModalOpen, getScrollablePanelEl]);

  // Keyboard navigation listener (Accessibility)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isModalOpen()) return;

      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const scrollEl = getScrollablePanelEl();

      if (scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight + 4) {
        // Shift+Space scrolls up in every browser — same here.
        const isDownKey =
          e.key === "ArrowDown" ||
          e.key === "PageDown" ||
          (e.key === " " && !e.shiftKey);
        const isUpKey =
          e.key === "ArrowUp" ||
          e.key === "PageUp" ||
          (e.key === " " && e.shiftKey);
        if (isDownKey) {
          const atBottom = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 10;
          if (!atBottom) {
            scrollEl.scrollBy({ top: 120, behavior: "smooth" });
            e.preventDefault();
            return;
          }
        } else if (isUpKey) {
          const atTop = scrollEl.scrollTop <= 10;
          if (!atTop) {
            scrollEl.scrollBy({ top: -120, behavior: "smooth" });
            e.preventDefault();
            return;
          }
        }
      }

      switch (e.key) {
        case "ArrowDown":
        case "PageDown":
          e.preventDefault();
          goToNext();
          break;
        case " ":
          e.preventDefault();
          if (e.shiftKey) goToPrev();
          else goToNext();
          break;
        case "ArrowUp":
        case "PageUp":
          e.preventDefault();
          goToPrev();
          break;
        case "Home":
          e.preventDefault();
          goToPanel(0);
          break;
        case "End":
          e.preventDefault();
          goToPanel(TOTAL_PANELS - 1);
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goToNext, goToPrev, goToPanel, isModalOpen, getScrollablePanelEl]);

  // Lock body scroll on homepage (ref-counted with the popups —
  // see src/lib/scrollLock.ts. Plain save/restore leaked "hidden"
  // onto the next page when navigating away from an open popup.)
  useEffect(() => lockBodyScroll(), []);

  const activePanel = HOME_PANELS[activePanelIndex];

  return (
    <div
      ref={containerRef}
      // NOTE: `overflow-clip`, NOT `overflow-hidden`. The browser's native
      // anchor scroll (on a hash landing like /#produits) can scroll an
      // `overflow: hidden` element: it set this container's scrollTop to
      // (offsetTop - 80) = 2914, which shifted the slider by an extra
      // -2914 on top of its own `top`, so panel 3 sat at -2914 instead
      // of 0. `overflow: clip` clips the same way but creates NO scroll
      // container, so the anchor scroll cannot move it (scrollTop stays 0).
      className="fixed inset-0 h-[100dvh] w-full overflow-clip bg-brand-dark select-none"
      role="region"
      aria-label="Présentation en panneaux pleine page"
    >
      {/* Side Dots Navigation Indicator */}
      <PanelIndicator
        panels={HOME_PANELS}
        activeIndex={activePanelIndex}
        onSelect={goToPanel}
        isLightActive={activePanel?.isLight}
      />

      {/* Main Panels Vertical Slider Container.
          NOTE: the slider is positioned with `top` (a layout property),
          NOT with `transform`. Five attempts using translateY (Framer
          Motion `y` in % and vh, plain CSS translateY in dvh, absolute
          pin) all failed the same way: state, computed position
          (absolute), computed top (0px) and computed transform
          (matrix(1,0,0,1,0,-2994)) were ALL correct, yet the slider's
          visual top was -5908 and panel 3's on-screen top -2914 — an
          extra -2914 offset that no computed style explains (likely a
          compositor / will-change layer promoted while the home content
          was still `invisible` under the loading screen). Positioning
          via `top` is computed in layout, so it cannot be offset by a
          stale compositor layer. The scroll lock is released by
          goToPanel's 850 ms fallback timer. */}
      <div
        ref={sliderRef}
        className="absolute top-0 left-0 w-full h-full flex flex-col"
        style={{
          top: `-${activePanelIndex * 100}dvh`,
          transition: isInitialJump
            ? "none"
            : `top ${TRANSITION_DURATION}s cubic-bezier(0.22, 1, 0.36, 1)`,
        }}
      >
        {/* Panel 0: Hero */}
        <section
          id="accueil"
          className="w-full h-[100dvh] min-h-[100dvh] max-h-[100dvh] shrink-0 relative overflow-hidden flex items-center justify-center"
          aria-hidden={activePanelIndex !== 0}
        >
          <HeroGeode isActive={activePanelIndex === 0} />
        </section>

        {/* Panel 1: Video Showcase */}
        <section
          id="video"
          className="w-full h-[100dvh] min-h-[100dvh] max-h-[100dvh] shrink-0 relative overflow-hidden flex items-center justify-center bg-black"
          aria-hidden={activePanelIndex !== 1}
        >
          <VideoShowcase isActive={activePanelIndex === 1} />
        </section>

        {/* Panel 2: Usine Showcase */}
        <section
          id="usine"
          className="w-full h-[100dvh] min-h-[100dvh] max-h-[100dvh] shrink-0 relative overflow-hidden flex items-center justify-center bg-brand-dark"
          aria-hidden={activePanelIndex !== 2}
        >
          <UsineShowcase isActive={activePanelIndex === 2} />
        </section>

        {/* Panel 3: Products Preview */}
        <section
          id="produits"
          ref={produitsPanelRef}
          className="w-full h-[100dvh] min-h-[100dvh] max-h-[100dvh] shrink-0 relative overflow-hidden overflow-x-hidden bg-neutral-950 flex flex-col overscroll-contain"
          aria-hidden={activePanelIndex !== 3}
        >
          <ProductsPreview isActive={activePanelIndex === 3} />
        </section>

        {/* Panel 4: Configurator Teaser */}
        <section
          id="configurateur"
          className="w-full h-[100dvh] min-h-[100dvh] max-h-[100dvh] shrink-0 relative overflow-hidden flex items-center justify-center bg-brand-dark"
          aria-hidden={activePanelIndex !== CONFIGURATEUR_INDEX}
        >
          <ConfiguratorTeaser isActive={activePanelIndex === CONFIGURATEUR_INDEX} />
        </section>

        {/* Panel 5: Projets Showcase */}
        <section
          id="projets"
          ref={projetsPanelRef}
          className="w-full h-[100dvh] min-h-[100dvh] max-h-[100dvh] shrink-0 relative overflow-hidden overflow-x-hidden bg-white flex flex-col overscroll-contain"
          aria-hidden={activePanelIndex !== PROJETS_INDEX}
        >
          <ProjetsRing isActive={activePanelIndex === PROJETS_INDEX} />
        </section>

        {/* Panel 6: Conseils */}
        <section
          id="conseils"
          ref={conseilsPanelRef}
          className="w-full h-[100dvh] min-h-[100dvh] max-h-[100dvh] shrink-0 relative overflow-y-auto overflow-x-hidden bg-white flex flex-col select-text overscroll-contain max-md:pb-[calc(6rem+env(safe-area-inset-bottom))]"
          aria-hidden={activePanelIndex !== CONSEILS_INDEX}
        >
          <ConseilsSection isActive={activePanelIndex === CONSEILS_INDEX} />
        </section>

        {/* Panel 7: Questions fréquentes (split from conseils 2026-12-10) */}
        <section
          id="faq"
          ref={faqPanelRef}
          className="w-full h-[100dvh] min-h-[100dvh] max-h-[100dvh] shrink-0 relative overflow-y-auto overflow-x-hidden bg-white flex flex-col select-text overscroll-contain"
          aria-hidden={activePanelIndex !== FAQ_INDEX}
        >
          <FaqSection isActive={activePanelIndex === FAQ_INDEX} />
        </section>

        {/* Panel 8: Footer */}
        <section
          id="footer"
          ref={footerPanelRef}
          // NOTE (2026-12-10): no `justify-end` here. With justify-end an
          // overflowing footer (taller than a short viewport) packed to
          // the bottom, so its top — the "Liens utiles" /
          // "Contactez-nous" headings — slid up behind the fixed navbar
          // and could never be scrolled to. `mt-auto` on the wrapper
          // below bottom-aligns the footer when it fits, and collapses
          // to 0 when it overflows, so the top stays reachable. `pt-20`
          // keeps that top below the fixed navbar (~72px). On desktop
          // the footer fills the whole panel (fillHeight: map and logo
          // stretch/shrink with the viewport, one fixed section, no
          // internal scroll); on mobile it keeps scrolling as before.
          className="w-full h-[100dvh] min-h-[100dvh] max-h-[100dvh] shrink-0 relative overflow-y-auto overflow-x-hidden bg-white flex flex-col select-text overscroll-contain pt-20 max-md:pt-[calc(5rem+env(safe-area-inset-top))] max-md:pb-[calc(6rem+env(safe-area-inset-bottom))] lg:overflow-y-hidden"
          aria-hidden={activePanelIndex !== FOOTER_INDEX}
        >
          <div className="w-full mt-auto lg:mt-0 lg:flex-1 lg:min-h-0">
            <Footer fillHeight />
          </div>
        </section>
      </div>
    </div>
  );
}
