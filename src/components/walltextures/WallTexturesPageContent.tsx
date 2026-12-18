"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { WALL_TEXTURES } from "@/data/wallTextures";
import { useScrollHint } from "@/hooks/useScrollHint";

// Texture murale collection page (user, 2026-12-10) — modelled on
// Fired Earth's floor-tiles collection: a horizontal filter bar across
// the top (Colour, Size, Material, Look, Room, Tile Design, Finish,
// Product Type), then a 4-column grid of big cards. Each card shows a
// large lifestyle photo of the tile laid in a room, small variant
// swatches underneath, and the product name including size and
// material. One product to start; the user will say how many more.

type FilterKey = "colour" | "design" | "usage";

// Filters (2026-12-17, user): Pièce / Aspect / Finition / Type de
// produit removed; Usage added (Sol / Mural / Sol + Mural). A
// "sol-mural" product matches the Sol filter, the Mural filter and
// the Sol + Mural filter.
// Order (2026-12-17, user): Usage first, then Motif, then Couleur.
const FILTERS: { key: FilterKey; get: (p: (typeof WALL_TEXTURES)[number]) => string }[] = [
  { key: "usage", get: (p) => p.usage },
  { key: "design", get: (p) => p.design },
  { key: "colour", get: (p) => p.colour },
];

// No "Sol + Mural" option in the dropdown (2026-12-17, user);
// sol-mural products still match both Sol and Mural.
const USAGE_OPTIONS = ["sol", "mural"] as const;

function matchesFilter(key: FilterKey, value: string, selected: string) {
  if (selected === "all") return true;
  if (key === "usage") {
    return selected === "sol-mural"
      ? value === "sol-mural"
      : value === selected || value === "sol-mural";
  }
  return value === selected;
}

export default function WallTexturesPageContent() {
  const t = useTranslations("wallTextures");
  const locale = useLocale();
  const [filters, setFilters] = useState<Record<FilterKey, string>>({
    colour: "all",
    design: "all",
    usage: "all",
  });

  const [filterRowRef, showFilterHint] = useScrollHint<HTMLDivElement>();
  // Filter bar sits under the navbar when it is shown, at the very
  // top when it hides on scroll down (2026-12-18, user: both shown
  // together on scroll up, navbar must not cover the filter bar).
  const [navHidden, setNavHidden] = useState(false);
  useEffect(() => {
    const onNav = (e: Event) => {
      const detail = (e as CustomEvent<{ hidden: boolean }>).detail;
      if (detail) setNavHidden(detail.hidden);
    };
    window.addEventListener("mtc-nav-visibility", onNav);
    return () => window.removeEventListener("mtc-nav-visibility", onNav);
  }, []);

  const visible = useMemo(
    () =>
      WALL_TEXTURES.filter((p) =>
        FILTERS.every(
          ({ key, get }) => matchesFilter(key, get(p), filters[key]),
        ),
      ),
    [filters],
  );

  return (
    <div className="min-h-screen bg-white">
      {/* Hero (2026-12-18, user): full-width photo, title and
          subtitle centred over it, same as La Boutique. */}
      <header className="relative flex min-h-[72svh] items-center justify-center overflow-hidden text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/textures-murales/textures-hero.webp"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/35 to-black/45"
        />
        <div className="relative mx-auto max-w-5xl px-4 pb-16 pt-32 sm:pt-36">
          <h1 className="font-display text-5xl font-bold text-white drop-shadow-lg sm:text-7xl">
            {t("title")}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl font-display text-lg italic text-white/90 drop-shadow sm:text-2xl">
            {t("subtitle")}
          </p>
        </div>
      </header>

      {/* Filter bar — one horizontal line across the top (Fired Earth).
          Single row, scrolls horizontally on narrow screens instead of
          wrapping. */}
      <div
        className={`sticky z-20 border-y border-black/10 bg-white/95 backdrop-blur transition-[top] duration-300 ${
          navHidden
            ? "top-0 max-md:top-[env(safe-area-inset-top)]"
            : "top-[var(--header-h)] max-md:top-[calc(var(--header-h)+env(safe-area-inset-top))]"
        }`}
      >
        <div ref={filterRowRef} className="mx-auto flex max-w-[1600px] flex-nowrap items-center gap-x-4 overflow-x-auto px-4 py-3 max-md:pr-12">
          {FILTERS.map(({ key, get }) => {
            const options =
              key === "usage"
                ? [...USAGE_OPTIONS]
                : Array.from(
                    new Set(WALL_TEXTURES.map((p) => get(p)).filter(Boolean)),
                  );
            return (
              <label key={key} className="flex shrink-0 items-center gap-2 text-sm">
                <span className="text-[clamp(10px,1.15vw,16px)] font-bold uppercase tracking-[0.08em] text-brand-dark">
                  {t(`filters.${key}`)}
                </span>
                <select
                  value={filters[key]}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, [key]: e.target.value }))
                  }
                  className="rounded-full border border-black/15 bg-white px-2 py-1.5 text-[clamp(10px,1.15vw,16px)] uppercase tracking-[0.08em] text-brand-dark focus:border-brand-orange focus:outline-none"
                >
                  <option value="all">{t("all")}</option>
                  {options.map((opt) => (
                    <option key={opt} value={opt}>
                      {key === "usage" ? t(`filters.usageOptions.${opt}`) : opt}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
          <span className="ml-auto shrink-0 text-[clamp(10px,1.15vw,16px)] uppercase tracking-[0.08em] text-brand-dark/60">
            {visible.length}{" "}
            {visible.length === 1 ? t("results") : t("resultsPlural")}
          </span>
        </div>
        {/* Scroll hint (mobile): the filter row scrolls sideways in
            one line, so fade its right edge with a chevron instead
            of looking cut off. Wrapping made the sticky bar five
            rows tall. */}
        {showFilterHint && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-12 items-center justify-end bg-gradient-to-l from-white via-white/85 to-transparent pr-1 text-lg font-bold text-brand-orange max-md:flex">›</span>
        )}
      </div>

      {/* 4-column grid of big cards. */}
      <main className="mx-auto max-w-7xl px-4 py-8">
        {visible.length === 0 ? (
          <p className="py-16 text-center text-brand-dark/60">{t("empty")}</p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {visible.map((p) => (
              <Link
                key={p.slug}
                href={`/${locale}/textures-murales/${p.slug}`}
                className="group block"
              >
                <div className="relative aspect-square overflow-hidden rounded-2xl bg-stone-100">
                  <Image
                    src={p.heroImage}
                    alt={p.name}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  />
                </div>
                <h2 className="mt-3 font-display text-lg font-bold text-brand-dark group-hover:text-brand-orange">
                  {[p.name, p.size, p.material].filter(Boolean).join(" ")}
                </h2>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
