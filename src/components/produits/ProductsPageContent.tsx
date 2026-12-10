"use client";

import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { compareCatalogueProducts, HIDDEN_CATALOGUE_SLUGS, products } from "@/data/products";
import { PRODUCT_COLOR_SWATCHES, PRODUCT_COLOR_VALUES } from "@/data/productColors";
import {
  CATALOGUE_TYPE_ORDER,
  type ProductTypeValue,
} from "@/data/productTypes";
import type { Locale, Product, ProductColor } from "@/types/content";
import { localized } from "@/types/content";
import { useQuoteBasket } from "@/components/devis/QuoteBasketContext";
import { flyQuoteArrow } from "@/lib/flyQuoteArrow";
import CatalogueImageCarousel, {
  shouldUseBakedWatermark,
  shouldUseBlackWatermark,
  shouldUseDualWatermark,
  shouldUseWatermarkHalo,
} from "@/components/home/CatalogueImageCarousel";
import MarbleSlabViewer from "@/components/produits/MarbleSlabViewer";
import FadeInSection from "@/components/common/FadeInSection";

function normalizeSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();
}

function FilterIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M4 6h16M7 12h10m-7 6h4" />
    </svg>
  );
}

const CatalogueCard = memo(function CatalogueCard({
  product,
  locale,
  expanded,
  onToggle,
  inQuote,
  canAddToQuote,
  basketReady,
  onToggleQuote,
}: {
  product: Product;
  locale: Locale;
  expanded: boolean;
  onToggle: (id: string) => void;
  inQuote: boolean;
  canAddToQuote: boolean;
  basketReady: boolean;
  onToggleQuote: (product: Product) => void;
}) {
  const t = useTranslations("products");
  const name = localized(product.name, locale);
  const category = localized(product.category, locale);
  const description = localized(product.description, locale);
  const finish = localized(product.finish, locale);
  const handleToggle = useCallback(() => onToggle(product.id), [onToggle, product.id]);

  // 3D slab view (2026-11-25, user request): when the card is
  // expanded, a Photo / 3D switch appears over the media area. The
  // 3D view shows the stone as a flat 3D slab (drag to rotate). The
  // viewer mounts only in the expanded 3D view, so at most one
  // WebGL context ever exists; collapsing the card resets to Photo.
  const [view, setView] = useState<"photo" | "3d">("photo");
  useEffect(() => {
    if (!expanded) setView("photo");
  }, [expanded]);

  return (
    <article
      className={`relative overflow-hidden rounded-2xl bg-white shadow-sm ${expanded ? "md:col-span-2 lg:col-span-2" : "cursor-pointer"}`}
      onClick={() => {
        if (!expanded) handleToggle();
      }}
    >
      <div className="relative">
        {expanded ? (
          <div
            role="group"
            aria-label={`${t("viewPhoto")} / ${t("view3d")}`}
            className="absolute left-3 top-3 z-20 flex overflow-hidden rounded-full bg-white/90 shadow-md ring-1 ring-black/10"
          >
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setView("photo");
              }}
              aria-pressed={view === "photo"}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
                view === "photo"
                  ? "bg-brand-dark text-white"
                  : "text-brand-dark hover:bg-brand-dark/5"
              }`}
            >
              {t("viewPhoto")}
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setView("3d");
              }}
              aria-pressed={view === "3d"}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
                view === "3d"
                  ? "bg-brand-dark text-white"
                  : "text-brand-dark hover:bg-brand-dark/5"
              }`}
            >
              {t("view3d")}
            </button>
          </div>
        ) : null}
        {expanded && view === "3d" ? (
          <div className="relative aspect-[16/9] overflow-hidden bg-[#808080]">
            <MarbleSlabViewer image={product.image} name={name} />
          </div>
        ) : (
          <CatalogueImageCarousel
            images={product.images}
            alt={name}
            expanded={expanded}
            onToggle={handleToggle}
            // Watermark (2026-12-07, user request: on ALL stone
            // cards) — same as the Notre Collection popup: the
            // user's watermark image on every card, dual layer on
            // the white stones (see shouldUseDualWatermark).
            // OFF for the 14 baked-watermark stones: their card
            // photo already carries the user's own marks, so the
            // live overlay would double them.
            watermark={!shouldUseBakedWatermark(product.id)}
            watermarkDual={shouldUseDualWatermark(
              product.color,
              product.id,
            )}
            watermarkHalo={shouldUseWatermarkHalo(
              product.color,
              product.id,
            )}
            watermarkBlack={shouldUseBlackWatermark(product.id)}
          />
        )}
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            if (!inQuote && canAddToQuote && basketReady) {
              flyQuoteArrow(event.currentTarget);
            }
            onToggleQuote(product);
          }}
          disabled={!basketReady || (!inQuote && !canAddToQuote)}
          aria-pressed={inQuote}
          aria-label={`${inQuote ? t("addedToQuote") : canAddToQuote ? t("addToQuote") : t("maximumQuoteProducts")} — ${name}`}
          className={`lux-double-frame-keep absolute bottom-3 right-3 z-20 inline-flex min-h-11 max-w-[calc(100%-1.5rem)] items-center justify-center whitespace-normal px-4 py-2 text-center font-sans text-[12px] font-normal uppercase tracking-[0.24em] text-white shadow-lg transition-all hover:tracking-[0.3em] focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-brand-orange sm:text-[12px] ${
            inQuote
              ? "bg-brand-dark hover:bg-brand-orange"
              : canAddToQuote && basketReady
                ? "bg-brand-orange hover:bg-brand-dark"
                : "cursor-not-allowed bg-brand-dark/70"
          }`}
        >
          {inQuote ? t("addedToQuote") : canAddToQuote ? t("addToQuote") : t("maximumQuoteProducts")}
        </button>
      </div>

      <div className="p-4 md:p-5">
        <div className="mb-2 inline-block rounded-full bg-brand-orange px-3 py-0.5 font-serif text-xs text-white">
          {category}
        </div>
        <h3 className="mb-1 font-display text-base font-bold text-brand-dark md:text-lg">
          {name}
        </h3>
        <p className="font-serif text-sm leading-relaxed text-text-muted">
          {description}
        </p>
        <p className="mt-3 font-serif text-sm text-text-muted">
          <span className="font-semibold text-brand-dark">{t("finishLabel")}</span> {finish}
        </p>
      </div>
    </article>
  );
});

export default function ProductsPageContent({ locale }: { locale: Locale }) {
  const t = useTranslations("products");
  const tType = useTranslations("devis.productTypes");
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeType, setActiveType] = useState<ProductTypeValue | "all">("all");
  const [activeColor, setActiveColor] = useState<ProductColor | "all">("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const {
    ready: basketReady,
    isCatalogueProductSelected,
    canAddCatalogueProduct,
    toggleCatalogueProduct,
  } = useQuoteBasket();

  // Grouped by material (marbre, granit, onyx, quartzite, travertin),
  // A–Z inside each group — except Travertin, Quartzite, Onyx,
  // Granit and Marbre, which follow their display orders (see
  // src/data/products.ts). The filter narrows by name, colour and
  // material; empty groups are hidden.
  const filteredGroups = useMemo(() => {
    const query = normalizeSearch(searchTerm.trim());

    return CATALOGUE_TYPE_ORDER.filter(
      (type) => activeType === "all" || type === activeType,
    )
      .map((type) => {
        const items = products
          .filter((product) => !HIDDEN_CATALOGUE_SLUGS.includes(product.slug))
          .filter((product) => product.productType === type)
          .filter((product) => activeColor === "all" || product.color === activeColor)
          .filter(
            (product) =>
              !query ||
              normalizeSearch(localized(product.name, locale)).includes(query) ||
              normalizeSearch(product.slug).includes(query),
          )
          .sort((a, b) => compareCatalogueProducts(a, b, locale));

        return { type, products: items };
      })
      .filter((group) => group.products.length > 0);
  }, [activeColor, activeType, locale, searchTerm]);

  const toggleExpanded = useCallback((id: string) => {
    setExpandedId((previous) => (previous === id ? null : id));
  }, []);
  const handleToggleQuote = useCallback(
    (product: Product) => {
      toggleCatalogueProduct(product);
    },
    [toggleCatalogueProduct],
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-28 sm:px-6 md:pt-36 lg:px-8">
      <FadeInSection>
        <header className="mb-8 text-center md:mb-10">
          <h1 className="font-display text-3xl font-bold text-brand-dark sm:text-4xl md:text-5xl">
            {t("title")}
          </h1>
          <p className="mx-auto mt-3 max-w-3xl font-serif text-base leading-relaxed text-text-muted md:text-lg">
            {t("description")}
          </p>
        </header>
      </FadeInSection>

      <div className="mb-8">
        <button
          type="button"
          aria-expanded={filterOpen}
          aria-controls="products-filter-panel"
          onClick={() => setFilterOpen((current) => !current)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-brand-dark/15 bg-white px-5 py-2 font-sans text-sm font-semibold text-brand-dark shadow-sm transition-colors hover:border-brand-orange hover:text-brand-orange focus:outline-none focus:ring-2 focus:ring-brand-orange/40"
        >
          <FilterIcon />
          {t("filterButton")}
        </button>

        <div
          id="products-filter-panel"
          hidden={!filterOpen}
          className="mt-4 grid gap-4 rounded-2xl border border-brand-dark/10 bg-white p-4 shadow-sm md:p-5"
        >
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-brand-dark">{t("searchLabel")}</span>
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value);
                setExpandedId(null);
              }}
              placeholder={t("searchPlaceholder")}
              className="min-h-11 w-full rounded-xl border border-brand-dark/15 bg-brand-light px-4 py-2 font-serif text-sm text-brand-dark outline-none transition focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
            />
          </label>

          <div>
            <p className="mb-2 text-sm font-semibold text-brand-dark">
              {t("filterByColor")}
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("filterByColor")}>
              <button
                type="button"
                aria-pressed={activeColor === "all"}
                onClick={() => {
                  setActiveColor("all");
                  setExpandedId(null);
                }}
                className={`inline-flex min-h-10 items-center rounded-full border px-4 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-brand-orange/30 ${
                  activeColor === "all"
                    ? "border-brand-orange bg-brand-orange text-white"
                    : "border-brand-dark/15 bg-white text-brand-dark hover:border-brand-orange"
                }`}
              >
                {t("allColors")}
              </button>
              {PRODUCT_COLOR_VALUES.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-pressed={activeColor === color}
                  onClick={() => {
                    setActiveColor(color);
                    setExpandedId(null);
                  }}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-brand-orange/30 ${
                    activeColor === color
                      ? "border-brand-orange bg-brand-orange text-white"
                      : "border-brand-dark/15 bg-white text-brand-dark hover:border-brand-orange"
                  }`}
                >
                  <span
                    aria-hidden
                    className="inline-block size-3.5 shrink-0 rounded-full border border-brand-dark/20"
                    style={{ background: PRODUCT_COLOR_SWATCHES[color] }}
                  />
                  {t(`colors.${color}`)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold text-brand-dark">{t("filterByType")}</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("filterByType")}>
              <button
                type="button"
                aria-pressed={activeType === "all"}
                onClick={() => {
                  setActiveType("all");
                  setExpandedId(null);
                }}
                className={`min-h-10 rounded-full border px-4 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-brand-orange/30 ${
                  activeType === "all"
                    ? "border-brand-orange bg-brand-orange text-white"
                    : "border-brand-dark/15 bg-white text-brand-dark hover:border-brand-orange"
                }`}
              >
                {t("allTypes")}
              </button>
              {CATALOGUE_TYPE_ORDER.map((type) => (
                <button
                  key={type}
                  type="button"
                  aria-pressed={activeType === type}
                  onClick={() => {
                    setActiveType(type);
                    setExpandedId(null);
                  }}
                  className={`min-h-10 rounded-full border px-4 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-brand-orange/30 ${
                    activeType === type
                      ? "border-brand-orange bg-brand-orange text-white"
                      : "border-brand-dark/15 bg-white text-brand-dark hover:border-brand-orange"
                  }`}
                >
                  {tType(type)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {filteredGroups.length > 0 ? (
        <div className="space-y-10">
          {filteredGroups.map((group) => (
            <section key={group.type} aria-labelledby={`products-group-${group.type}`}>
              <div className="mb-4 flex items-center justify-between border-b border-brand-dark/10 pb-2">
                <h2
                  id={`products-group-${group.type}`}
                  className="font-display text-xl font-bold text-brand-dark md:text-2xl"
                >
                  {tType(group.type)}
                </h2>
                <span className="rounded-full bg-brand-dark/5 px-3 py-1 text-xs font-semibold text-text-muted">
                  {group.products.length}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-4 lg:gap-6">
                {group.products.map((product) => (
                  <CatalogueCard
                    key={product.id}
                    product={product}
                    locale={locale}
                    expanded={expandedId === product.id}
                    onToggle={toggleExpanded}
                    inQuote={isCatalogueProductSelected(product)}
                    canAddToQuote={canAddCatalogueProduct(product)}
                    basketReady={basketReady}
                    onToggleQuote={handleToggleQuote}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <p
          role="status"
          className="rounded-xl border border-dashed border-brand-dark/15 bg-white/60 px-4 py-8 text-center font-serif text-sm text-text-muted"
        >
          {t("noResults")}
        </p>
      )}
    </div>
  );
}
