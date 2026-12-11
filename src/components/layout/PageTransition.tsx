"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { usePathname } from "@/lib/i18n/routing";
import { siteConfig } from "@/data/siteConfig";

// Page transition (2026-12-07, user request: "Rideau noir" on every
// page change, desktop + mobile). A black curtain in the style of the
// loading screen's ending: it sweeps up to cover the screen, the new
// page loads underneath it, then it slides up and away.
//
// How it works: the curtain never blocks navigation. Link clicks and
// router.push/replace run exactly as before — this component only
// watches for them (a capture-phase click listener for links, the
// pathname for everything else) and covers the swap with the curtain.
// That keeps the mobile menu, prefetching and the router's own
// behaviour untouched. Reduced-motion users get no curtain at all.
//
// It does NOT fire on: same-page hash jumps (homepage panels),
// query-only changes (configurator ?scene=), or same-page links.

const COVER_MS = 350;
const LIFT_MS = 450;
const LIFT_DELAY_MS = 120;
const COVER_FAILSAFE_MS = 2500;

const LABELS: Record<string, { fr: string; en: string }> = {
  "": { fr: "Accueil", en: "Home" },
  produits: { fr: "Produits", en: "Products" },
  boutique: { fr: "Quelques créations", en: "A Few Creations" },
  projets: { fr: "Projets", en: "Projects" },
  usine: { fr: "Usine", en: "Factory" },
  "a-propos": { fr: "À propos", en: "About" },
  contact: { fr: "Contact", en: "Contact" },
  devis: { fr: "Devis", en: "Quote" },
  catalogue: { fr: "Catalogue", en: "Catalogue" },
};

function stripLocale(path: string): string {
  return path.replace(/^\/(fr|en)(?=\/|$)/, "");
}

// The boutique page never gets the curtain (user 2026-12-10): entering
// /fr/boutique or /en/boutique goes straight to the page, no black
// screen. Every other page change keeps the curtain.
function isBoutiquePage(path: string): boolean {
  return stripLocale(path) === "/boutique";
}

function pageLabel(path: string, locale: string): string {
  const first = stripLocale(path).replace(/^\/+/, "").split("/")[0] ?? "";
  if (first.startsWith("configurateur")) {
    return locale === "en" ? "Configurator" : "Configurateur";
  }
  const entry = LABELS[first];
  if (entry) return locale === "en" ? entry.en : entry.fr;
  const pretty = first.replace(/-/g, " ");
  if (!pretty) return locale === "en" ? "Home" : "Accueil";
  return pretty.charAt(0).toUpperCase() + pretty.slice(1);
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

type Phase = "idle" | "covering" | "lifting";

// "Explorer" links (catalogue popup + similar colours, user
// 2026-12-09) skip the curtain: the click listener sets this flag
// when it sees data-no-transition on the anchor, and the pathname
// effect below honours it — otherwise the effect would start a cover
// of its own on the route change. The 1 s timeout clears a stale
// flag if the navigation never happens.
let skipNextCover = false;

export default function PageTransition() {
  const pathname = usePathname();
  const locale = useLocale();
  const [phase, setPhase] = useState<Phase>("idle");
  const [label, setLabel] = useState("");
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const navigatingRef = useRef(false);
  const coverStartRef = useRef(0);
  const liftTimerRef = useRef<number | null>(null);
  const failsafeTimerRef = useRef<number | null>(null);
  const firstRunRef = useRef(true);

  const clearTimers = () => {
    if (liftTimerRef.current !== null) {
      window.clearTimeout(liftTimerRef.current);
      liftTimerRef.current = null;
    }
    if (failsafeTimerRef.current !== null) {
      window.clearTimeout(failsafeTimerRef.current);
      failsafeTimerRef.current = null;
    }
  };

  useEffect(() => clearTimers, []);

  const beginCover = (path: string) => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    coverStartRef.current = Date.now();
    setLabel(pageLabel(path, localeRef.current));
    setPhase("covering");
    // Never leave the site behind a stuck black screen: if the route
    // does not change (failed navigation), lift anyway.
    failsafeTimerRef.current = window.setTimeout(() => {
      if (navigatingRef.current) scheduleLift();
    }, COVER_FAILSAFE_MS);
  };

  const scheduleLift = () => {
    if (liftTimerRef.current !== null) {
      window.clearTimeout(liftTimerRef.current);
    }
    // Wait until the curtain has fully covered before lifting, so a
    // fast (prefetched) navigation still reads as a curtain, not a flash.
    const elapsed = Date.now() - coverStartRef.current;
    const wait = Math.max(LIFT_DELAY_MS, COVER_MS - elapsed);
    liftTimerRef.current = window.setTimeout(() => {
      if (failsafeTimerRef.current !== null) {
        window.clearTimeout(failsafeTimerRef.current);
        failsafeTimerRef.current = null;
      }
      setPhase("lifting");
      liftTimerRef.current = window.setTimeout(() => {
        setPhase("idle");
        navigatingRef.current = false;
      }, LIFT_MS + 60);
    }, wait);
  };

  // Link clicks: cover the swap. No preventDefault / stopPropagation —
  // the link navigates exactly as before, the curtain just covers it.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const anchor = (
        event.target as HTMLElement | null
      )?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:")
      ) {
        return;
      }
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) {
        return;
      }
      // "Explorer" links go straight to the stone page with no
      // curtain (user 2026-12-09): skip the cover here and tell the
      // pathname effect to skip its own cover too.
      if (anchor.hasAttribute("data-no-transition")) {
        skipNextCover = true;
        window.setTimeout(() => {
          skipNextCover = false;
        }, 1000);
        return;
      }
      let url: URL;
      try {
        url = new URL(href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      // Same pathname = hash-only jump, configurator ?scene= change or
      // same-page link: no curtain.
      if (url.pathname === window.location.pathname) return;
      // Entering the boutique page: no curtain.
      if (isBoutiquePage(url.pathname)) return;
      if (prefersReducedMotion()) return;
      beginCover(url.pathname);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Back / forward buttons: the URL has already changed when popstate
  // fires; cover at once and let the pathname effect below lift.
  useEffect(() => {
    const onPopState = () => {
      if (prefersReducedMotion()) return;
      if (isBoutiquePage(window.location.pathname)) return;
      beginCover(window.location.pathname);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The route changed underneath the curtain (link click, back/forward,
  // or a programmatic router.push/replace): lift it. A programmatic
  // navigation with no click starts its own cover first.
  useEffect(() => {
    if (firstRunRef.current) {
      firstRunRef.current = false;
      return;
    }
    // An "Explorer" click asked for no curtain: the route changed,
    // but the cover stays down.
    if (skipNextCover) {
      skipNextCover = false;
      return;
    }
    // Entering the boutique page: no curtain (lift one if a cover is
    // somehow already up, so the page is never left behind black).
    if (isBoutiquePage(pathname)) {
      if (phase === "covering" && navigatingRef.current) scheduleLift();
      return;
    }
    if (phase === "covering" && navigatingRef.current) {
      scheduleLift();
      return;
    }
    if (phase === "idle" && !navigatingRef.current) {
      if (prefersReducedMotion()) return;
      beginCover(pathname);
      scheduleLift();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Locale switch (FR/EN) keeps the same locale-less pathname, so it
  // needs its own watch — same cover-then-lift as a route change.
  const firstLocaleRef = useRef(true);
  useEffect(() => {
    if (firstLocaleRef.current) {
      firstLocaleRef.current = false;
      return;
    }
    if (prefersReducedMotion()) return;
    if (isBoutiquePage(pathname)) return;
    beginCover(pathname);
    scheduleLift();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  // Always mounted: below the viewport at rest (translateY 100%), so
  // the sweep-in has somewhere to come from. pointer-events-none so it
  // never blocks clicks; clicks mid-transition are ignored by
  // navigatingRef instead.
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[9998] flex flex-col items-center justify-center bg-black"
      style={{
        transform:
          phase === "covering"
            ? "translateY(0)"
            : phase === "lifting"
              ? "translateY(-100%)"
              : "translateY(100%)",
        transition:
          phase === "covering"
            ? `transform ${COVER_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
            : phase === "lifting"
              ? `transform ${LIFT_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
              : "none",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={siteConfig.assets.logo}
        alt=""
        className="h-20 w-auto md:h-24"
      />
      <div className="mt-6 h-px w-12 bg-brand-orange" aria-hidden />
      <p className="mt-4 font-display text-2xl font-bold uppercase tracking-[0.2em] text-white md:text-3xl">
        {label}
      </p>
    </div>
  );
}
