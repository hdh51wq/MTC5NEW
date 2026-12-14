"use client";

import { useMemo, useState } from "react";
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

type FilterKey =
  | "colour"
  | "size"
  | "material"
  | "look"
  | "room"
  | "design"
  | "finish"
  | "type";

// Size/material filters removed (user 2026-12-13: hide size, remove
// material for the 74 motifs).
const FILTERS: { key: FilterKey; get: (p: (typeof WALL_TEXTURES)[number]) => string }[] = [
  { key: "colour", get: (p) => p.colour },
  { key: "look", get: (p) => p.look },
  { key: "room", get: (p) => p.room },
  { key: "design", get: (p) => p.design },
  { key: "finish", get: (p) => p.finish },
  { key: "type", get: (p) => p.type },
];

export default function WallTexturesPageContent() {
  const t = useTranslations("wallTextures");
  const locale = useLocale();
  const [filters, setFilters] = useState<Record<FilterKey, string>>({
    colour: "all",
    size: "all",
    material: "all",
    look: "all",
    room: "all",
    design: "all",
    finish: "all",
    type: "all",
  });

  const [filterRowRef, showFilterHint] = useScrollHint<HTMLDivElement>();

  const visible = useMemo(
    () =>
      WALL_TEXTURES.filter((p) =>
        FILTERS.every(
          ({ key, get }) => filters[key] === "all" || get(p) === filters[key],
        ),
      ),
    [filters],
  );

  return (
    <div className="min-h-screen bg-white">
      {/* Hero — minimal, centred, no photo banner (Dlastone). */}
      <header className="mx-auto max-w-5xl px-4 pb-8 pt-16 text-center sm:pt-20">
        <h1 className="font-display text-5xl font-bold text-stone-900 sm:text-6xl">
          {t("title")}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl font-display text-lg italic text-stone-500 sm:text-xl">
          {t("subtitle")}
        </p>
      </header>

      {/* Filter bar — one horizontal line across the top (Fired Earth).
          Single row, scrolls horizontally on narrow screens instead of
          wrapping. */}
      <div className="sticky top-0 z-20 border-y border-black/10 bg-white/95 backdrop-blur max-md:top-[calc(var(--header-h)+env(safe-area-inset-top))]">
        <div ref={filterRowRef} className="mx-auto flex max-w-[1600px] flex-nowrap items-center gap-x-4 overflow-x-auto px-4 py-3 max-md:pr-12">
          {FILTERS.map(({ key, get }) => {
            const options = Array.from(
              new Set(WALL_TEXTURES.map((p) => get(p)).filter(Boolean)),
            );
            return (
              <label key={key} className="flex shrink-0 items-center gap-2 text-sm">
                <span className="font-display text-xs font-bold uppercase tracking-wide text-brand-dark">
                  {t(`filters.${key}`)}
                </span>
                <select
                  value={filters[key]}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, [key]: e.target.value }))
                  }
                  className="rounded-full border border-black/15 bg-white px-2 py-1.5 text-xs text-brand-dark focus:border-brand-orange focus:outline-none"
                >
                  <option value="all">{t("all")}</option>
                  {options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
          <span className="ml-auto shrink-0 text-sm text-brand-dark/60">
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
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-stone-100">
                  <Image
                    src={p.heroImage}
                    alt={p.name}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  />
                </div>
                {/* Variant swatches underneath the photo. */}
                <div className="mt-3 flex items-center gap-1.5">
                  {p.variants.map((v) => (
                    <span
                      key={v.name}
                      title={v.name}
                      className="relative h-6 w-6 overflow-hidden rounded-full ring-1 ring-black/15"
                    >
                      <Image
                        src={v.image}
                        alt={v.name}
                        fill
                        className="object-cover"
                        sizes="24px"
                      />
                    </span>
                  ))}
                </div>
                <h2 className="mt-2 font-display text-lg font-bold text-brand-dark group-hover:text-brand-orange">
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
