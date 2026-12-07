"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import ShopProductCard from "./ShopProductCard";
import {
  BOUTIQUE_PRODUCTS,
  type BoutiqueCategory,
} from "@/data/boutiqueProducts";

type CategoryFilter = "all" | BoutiqueCategory;

// Only the sinks are left in the boutique (all three products are
// salles-de-bain), so the filter leads with them — no empty Tables /
// Cuisines entries. The sort dropdown was removed 2026-11-30, and the
// column switch too: the grid is always 3 per row (2026-11-30).
// The Lagine media console (2026-11-30) is the first non-bathroom
// piece — its own "media-consoles" filter, after the sinks.
const CATEGORIES: CategoryFilter[] = [
  "all",
  "salles-de-bain",
  "media-consoles",
  "side-tables",
  "coffee-tables",
  "dining-tables",
  "consoles",
  "bathtubs",
  "desks",
];

/**
 * The shop page (Dlastone style): a minimal centred hero (serif title +
 * italic subtitle, no photo banner), a text-button filter bar, and a
 * fixed 3-per-row grid of finished stone pieces. Each card's photo
 * re-renders in the stone you pick.
 */
export default function BoutiquePageContent() {
  const t = useTranslations("boutique");
  const [category, setCategory] = useState<CategoryFilter>("all");

  const visible = useMemo(
    () =>
      BOUTIQUE_PRODUCTS.filter(
        (p) => category === "all" || p.category === category,
      ),
    [category],
  );

  return (
    <div className="min-h-screen bg-white">
      {/* Hero — minimal, centred, no photo banner (Dlastone). */}
      <header className="mx-auto max-w-5xl px-4 pb-10 pt-16 text-center sm:pt-20">
        <h1 className="font-display text-5xl font-bold text-stone-900 sm:text-6xl">
          {t("title")}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl font-display text-lg italic text-stone-500 sm:text-xl">
          {t("subtitle")}
        </p>
      </header>

      {/* Filter bar. */}
      <div className="border-y border-stone-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                aria-pressed={category === c}
                className={`text-xs uppercase tracking-[0.18em] transition ${
                  category === c
                    ? "font-bold text-stone-900"
                    : "font-normal text-stone-500 hover:text-stone-900"
                }`}
              >
                {t(`filter_${c}`)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Product grid — always 3 per row on desktop. */}
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {visible.length === 0 ? (
          <p className="py-20 text-center text-stone-500">{t("empty")}</p>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((p) => (
              <ShopProductCard key={p.id} product={p} />
            ))}
          </div>
        )}

        <p className="mx-auto mt-16 max-w-2xl text-center text-sm leading-relaxed text-stone-500">
          {t("note")}
        </p>
      </main>
    </div>
  );
}
