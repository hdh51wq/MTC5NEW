"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { getCatalogueGroups } from "@/lib/catalogue";
import { PRODUCT_COLOR_SWATCHES, PRODUCT_COLOR_VALUES } from "@/data/productColors";
import {
  CATALOGUE_TYPE_ORDER,
  type ProductTypeValue,
} from "@/data/productTypes";
import type { Locale, Product, ProductColor } from "@/types/content";
import { localized } from "@/types/content";
import ModalPortal from "@/components/common/ModalPortal";
import { useQuoteBasket } from "@/components/devis/QuoteBasketContext";
import { flyQuoteArrow } from "@/lib/flyQuoteArrow";
import CatalogueImageCarousel, {
  shouldUseBakedWatermark,
  shouldUseBlackWatermark,
  shouldUseDualWatermark,
  shouldUseWatermarkHalo,
} from "./CatalogueImageCarousel";
import MarbleSlabViewer from "@/components/produits/MarbleSlabViewer";
import { lockBodyScroll } from "@/lib/scrollLock";
import { CATALOGUE_CONTENT_TRANSITION, CATALOGUE_CONTENT_VARIANTS, CATALOGUE_FADE_TRANSITION, CATALOGUE_FADE_VARIANTS, CASCADE_GROUP_VARIANTS, CASCADE_ITEM_VARIANTS, CASCADE_PANEL_VARIANTS, CASCADE_TRANSITION } from "@/lib/motion";

// Search normalisation (restored from the old popup): accents stripped,
// lower-cased, so "calacatta" matches "Calacatta" and "crema" matches "Créma".
function normalizeSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();
}

function useProductCopy(product: Product) {
  const locale = useLocale() as Locale;

  return {
    name: localized(product.name, locale),
    category: localized(product.category, locale),
    description: localized(product.description, locale),
    finish: localized(product.finish, locale),
    tag: localized(product.tag, locale),
  };
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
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

// White Beauty bathroom photo (2026-12-05, user request): shown whole
// with object-contain (no crop) instead of cover-cropped. The carousel
// renders images in this set with object-contain on its black
// background — same treatment as the Usine portrait photos.
const WHITE_BEAUTY_PORTRAIT_IMAGES: ReadonlySet<string> = new Set([
  "/materiaux/marbre/marbre-white-beauty-salle-de-bain.webp",
]);

const CatalogueCard = memo(function CatalogueCard({
  product,
  expanded,
  onToggle,
  inQuote,
  canAddToQuote,
  basketReady,
  onToggleQuote,
  onNavigate,
}: {
  product: Product;
  expanded: boolean;
  onToggle: (id: string) => void;
  inQuote: boolean;
  canAddToQuote: boolean;
  basketReady: boolean;
  onToggleQuote: (product: Product) => void;
  onNavigate: () => void;
}) {
  const t = useTranslations("products");
  const locale = useLocale() as Locale;
  const copy = useProductCopy(product);
  const handleToggle = useCallback(() => onToggle(product.id), [onToggle, product.id]);

  // 3D slab view (2026-11-25, user request): same as the collection
  // page — when the card is expanded, a Photo / 3D switch appears
  // over the media area. Collapsing resets to Photo.
  const [view, setView] = useState<"photo" | "3d">("photo");
  useEffect(() => {
    if (!expanded) setView("photo");
  }, [expanded]);

  return (
    <motion.article
      data-catalogue-card={product.id}
      style={{ borderRadius: 16 }}
      className={`group relative overflow-hidden bg-white ${expanded ? "z-10 md:col-span-2 lg:col-span-2" : "cursor-pointer"}`}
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
          <div className="relative aspect-[4/3] overflow-hidden bg-[#808080]">
            <MarbleSlabViewer image={product.image} name={copy.name} />
          </div>
        ) : (
          <CatalogueImageCarousel
            images={product.images}
            alt={copy.name}
            expanded={expanded}
            onToggle={handleToggle}
            collapsedAspect="aspect-[1/1]"
            // White Beauty (2026-12-05, user request): the bathroom
            // photo is portrait (426×640), so in the normal 4/3 frame
            // object-cover cropped about half of it away. This card
            // alone opens taller than 4/3 so the photo shows nearly
            // whole — first 3/4, then shortened 20% to 15/16, then
            // 5% more to square 1/1 the same evening (still ~2/3 of
            // the photo's height visible, vs ~50% at 4/3). The texture
            // loses only its sides, which a texture can afford.
            expandedAspect={product.id === "marbre-white-beauty" ? "aspect-[1/1]" : "aspect-[4/3]"}
            portraitImages={product.id === "marbre-white-beauty" ? WHITE_BEAUTY_PORTRAIT_IMAGES : undefined}
            // Watermark (2026-12-07, user request): the user's
            // watermark image on every card in this popup.
            // Dual layer on the white stones (see
            // shouldUseDualWatermark: white stones except Alpinus
            // + Alpinus White, which stay white-only because the
            // dark marks read as scratches on their busy texture).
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
          aria-label={`${inQuote ? t("addedToQuote") : canAddToQuote ? t("addToQuote") : t("maximumQuoteProducts")} — ${copy.name}`}
          className={`absolute bottom-3 right-3 z-20 inline-flex min-h-11 max-w-[calc(100%-1.5rem)] items-center justify-center whitespace-normal rounded-full px-4 py-2 text-center font-sans text-xs font-semibold text-white shadow-lg transition-colors focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-brand-orange sm:text-sm ${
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

      <div className={`p-4 ${expanded ? "md:p-6" : ""}`}>
        <div className="mb-2 inline-block rounded-full bg-brand-orange px-3 py-0.5 font-serif text-xs text-white">
          {copy.category}
        </div>
        <h3
          className={`font-display font-bold text-brand-dark ${
            expanded ? "mb-3 text-xl md:text-2xl" : "mb-1 text-base md:text-lg"
          }`}
        >
          {copy.name}
        </h3>
        {!expanded ? (
          <p className="line-clamp-1 min-h-[1.625rem] font-serif text-sm leading-relaxed text-text-muted">
            {copy.description}
          </p>
        ) : null}
        <AnimatePresence initial={false}>
          {expanded ? (
            <motion.div
              key="expanded-product"
              layout="position"
              variants={CATALOGUE_CONTENT_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="exit"
              transition={CATALOGUE_CONTENT_TRANSITION}
            >
              <p className="mb-4 font-serif text-sm leading-relaxed text-text-muted md:text-base">
                {copy.description}
              </p>
              <p className="font-serif text-sm text-text-muted">
                <span className="font-semibold text-brand-dark">{t("finishLabel")}</span>{" "}
                {copy.finish}
              </p>
            </motion.div>
          ) : null}
        </AnimatePresence>
        {/* "Explorer" (2026-12-09, user — was "Voir la couleur"):
            opens the stone's product page, with NO black curtain
            (data-no-transition, see PageTransition). Styled like the
            Couleurs section's link (underlined, dark, orange on
            hover, → arrow). stopPropagation so it navigates instead
            of toggling the card open. */}
        <Link
          href={`/${locale}/produits/${product.slug}`}
          data-no-transition
          onClick={(event) => {
            event.stopPropagation();
            // Leaving the popup for the stone page: close it first, so
            // its scroll lock is released while the homepage is still
            // mounted (see src/lib/scrollLock.ts).
            onNavigate();
          }}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-dark underline underline-offset-4 transition-colors group-hover:text-brand-orange"
        >
          {t("couleurs.viewColor")}
          <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">
            →
          </span>
        </Link>
      </div>

      {expanded ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            handleToggle();
          }}
          className="absolute right-4 top-4 z-10 flex size-10 items-center justify-center rounded-full border border-white/70 bg-white/90 text-brand-dark shadow-sm transition-colors hover:bg-brand-orange hover:text-white active:bg-brand-orange active:text-white focus:outline-none focus:ring-2 focus:ring-brand-orange/60"
          aria-label="Collapse"
        >
          <CloseIcon />
        </button>
      ) : null}
    </motion.article>
  );
});

export default function ProductsCataloguePopup({
  open,
  onClose,
  onBack,
}: {
  open: boolean;
  onClose: () => void;
  /**
   * When the catalogue was opened from the "Explorer les produits"
   * chooser, going back returns to the chooser instead of closing.
   * Omitted when the catalogue was opened directly (no chooser to
   * return to) — then only the close button shows.
   */
  onBack?: () => void;
}) {
  const t = useTranslations("products");
  const tType = useTranslations("devis.productTypes");
  const locale = useLocale() as Locale;
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [activeType, setActiveType] = useState<ProductTypeValue | "all">("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeColor, setActiveColor] = useState<ProductColor | "all">("all");
  const [scrolledDown, setScrolledDown] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const {
    ready: basketReady,
    isCatalogueProductSelected,
    canAddCatalogueProduct,
    toggleCatalogueProduct,
  } = useQuoteBasket();

  // Couleurs layout (2026-12-08): the popup shows the same browse set
  // as the old Couleurs section — all 82 stones, grouped by material
  // in CATALOGUE_TYPE_ORDER with display-order sorting — via the shared
  // getCatalogueGroups helper. The MATIÈRES filter narrows by material;
  // the search box and colour filter (restored 2026-12-08, as in the
  // old popup) narrow by name and colour on top of it. Empty groups
  // are hidden, so the no-results state shows when nothing matches.
  const groups = useMemo(() => getCatalogueGroups(locale), [locale]);
  const visibleGroups = useMemo(() => {
    const query = normalizeSearch(searchTerm.trim());

    return groups
      .filter((group) => activeType === "all" || group.type === activeType)
      .map((group) => ({
        type: group.type,
        products: group.products
          .filter((product) => activeColor === "all" || product.color === activeColor)
          .filter(
            (product) =>
              !query ||
              normalizeSearch(localized(product.name, locale)).includes(query) ||
              normalizeSearch(product.slug).includes(query),
          ),
      }))
      .filter((group) => group.products.length > 0);
  }, [groups, activeColor, activeType, locale, searchTerm]);
  const countFor = (type: ProductTypeValue | "all") =>
    type === "all"
      ? groups.reduce((sum, group) => sum + group.products.length, 0)
      : (groups.find((group) => group.type === type)?.products.length ?? 0);

  const toggleExpanded = useCallback((id: string) => {
    setExpandedId((previous) => (previous === id ? null : id));
  }, []);

  // Grid columns follow the card grid: 1 col <768px, 2 cols md, 4 cols lg.
  const [gridCols, setGridCols] = useState(4);
  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      setGridCols(w >= 1024 ? 4 : w >= 768 ? 2 : 1);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Retour button (user request 2026-11-28): it fades OUT while the
  // expanded card is the FIRST or the LAST card of its row in the grid
  // (a row holds gridCols cards; the last card of a group is the last
  // of its row even when that row is not full), and fades back IN when
  // that card is closed or another card is opened.
  const hideBack = useMemo(() => {
    if (!expandedId) return false;
    for (const group of visibleGroups) {
      const index = group.products.findIndex((p) => p.id === expandedId);
      if (index === -1) continue;
      const firstInRow = index % gridCols === 0;
      const lastInRow =
        index % gridCols === gridCols - 1 ||
        index === group.products.length - 1;
      return firstInRow || lastInRow;
    }
    return false;
  }, [expandedId, visibleGroups, gridCols]);
  const handleToggleQuote = useCallback((product: Product) => {
    toggleCatalogueProduct(product);
  }, [toggleCatalogueProduct]);

  const handleClose = useCallback(() => {
    setExpandedId(null);
    setSearchTerm("");
    setActiveType("all");
    setActiveColor("all");
    setFilterOpen(false);
    onClose();
  }, [onClose]);

  // Reset button (2026-11-29, user request): clears every filter the
  // user set — search, colour and material — and closes any open card.
  const hasActiveFilters =
    searchTerm !== "" || activeType !== "all" || activeColor !== "all";
  const handleResetFilters = useCallback(() => {
    setSearchTerm("");
    setActiveType("all");
    setActiveColor("all");
    setExpandedId(null);
  }, []);

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    setScrolledDown(el.scrollTop > 500);
  }, []);

  const scrollToTop = useCallback(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (!expandedId) return;
    const container = scrollContainerRef.current;
    if (!container) return;

    const frame = window.requestAnimationFrame(() => {
      const card = Array.from(
        container.querySelectorAll<HTMLElement>("[data-catalogue-card]"),
      ).find((item) => item.dataset.catalogueCard === expandedId);
      if (!card) return;

      const containerRect = container.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      const targetScrollTop =
        container.scrollTop +
        cardRect.top -
        containerRect.top +
        cardRect.height / 2 -
        container.clientHeight / 2;

      container.scrollTo({
        top: Math.max(
          0,
          Math.min(targetScrollTop, container.scrollHeight - container.clientHeight),
        ),
        behavior: "smooth",
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [expandedId]);

  useEffect(() => {
    if (!open) {
      setExpandedId(null);
      setSearchTerm("");
      setActiveType("all");
      setActiveColor("all");
      setFilterOpen(false);
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") handleClose();
    };

    document.addEventListener("keydown", onKeyDown);
    const unlockScroll = lockBodyScroll();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      unlockScroll();
    };
  }, [open, handleClose]);

  return (
    <ModalPortal>
      <MotionConfig reducedMotion="user">
        <AnimatePresence initial={false}>
          {open ? (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="products-catalogue-popup-title"
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm md:p-6"
              initial="hidden"
              animate="visible"
              exit="exit"
              variants={CATALOGUE_FADE_VARIANTS}
              transition={CATALOGUE_FADE_TRANSITION}
              onClick={(event) => {
                if (event.target === event.currentTarget) handleClose();
              }}
            >
              <motion.div
                className="relative flex max-h-[92vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-brand-light shadow-xl md:rounded-3xl"
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={CASCADE_PANEL_VARIANTS}
                transition={CASCADE_TRANSITION}
                onClick={(event) => event.stopPropagation()}
              >
                {/* The popup's own close button hides while a card is open
                    (2026-11-29), so only the card's X is visible — one X at
                    a time. It comes back when the card closes. */}
                {!expandedId ? (
                  <button
                    type="button"
                    onClick={handleClose}
                    className="absolute right-4 top-4 z-30 flex size-11 items-center justify-center rounded-full border border-brand-dark/10 bg-white/90 text-brand-dark shadow-sm transition-colors hover:bg-brand-orange hover:text-white active:bg-brand-orange active:text-white focus:outline-none focus:ring-2 focus:ring-brand-orange/50 md:right-6 md:top-6"
                    aria-label="Close"
                  >
                    <CloseIcon />
                  </button>
                ) : null}

                {onBack ? (
                  <button
                    type="button"
                    onClick={onBack}
                    aria-hidden={hideBack}
                    tabIndex={hideBack ? -1 : undefined}
                    className={`absolute left-4 top-4 z-30 inline-flex h-11 items-center gap-2 rounded-full border border-brand-dark/10 bg-white/90 px-4 font-sans text-sm font-semibold text-brand-dark shadow-sm transition-all duration-300 hover:bg-brand-orange hover:text-white active:bg-brand-orange active:text-white focus:outline-none focus:ring-2 focus:ring-brand-orange/50 md:left-6 md:top-6 ${
                      hideBack ? "pointer-events-none opacity-0" : "opacity-100"
                    }`}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <polyline points="15 18 9 12 15 6" />
                    </svg>
                    {t("back")}
                  </button>
                ) : null}

                <motion.div
                  ref={scrollContainerRef}
                  onScroll={handleScroll}
                  variants={CASCADE_GROUP_VARIANTS}
                  className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-8 md:py-6"
                >
                  <motion.header variants={CASCADE_ITEM_VARIANTS} className="mb-5 border-b border-black/5 px-12 pb-5 text-center md:mb-6 md:px-6 md:pb-6">
                    <h2
                      id="products-catalogue-popup-title"
                      className="font-display text-2xl font-bold text-brand-dark md:text-4xl"
                    >
                      {t("modalTitle")}
                    </h2>
                    <p className="mt-2 font-serif text-sm text-text-muted md:text-base">
                      {t("modalSubtitle")}
                    </p>
                  </motion.header>

                  {/* Search + colour filter (restored 2026-12-08 — the
                      old popup's collapsible panel, search + colour
                      only; the material filter lives in the left
                      column, Couleurs layout). */}
                  <motion.div variants={CASCADE_ITEM_VARIANTS} className="mb-6">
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
                        <span className="text-sm font-semibold text-brand-dark">
                          {t("searchLabel")}
                        </span>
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

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          disabled={!hasActiveFilters}
                          className="inline-flex min-h-10 items-center rounded-full border border-brand-dark/15 bg-white px-5 py-2 font-sans text-sm font-semibold text-brand-dark shadow-sm transition-colors hover:border-brand-orange hover:text-brand-orange focus:outline-none focus:ring-2 focus:ring-brand-orange/30 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-brand-dark/15 disabled:hover:text-brand-dark"
                        >
                          {t("resetFilters")}
                        </button>
                      </div>
                    </div>
                  </motion.div>

                  {/* Couleurs layout (2026-12-08): MATIÈRES filter in a
                      left column, stone groups scrolling vertically. */}
                  <motion.div variants={CASCADE_ITEM_VARIANTS}>
                    <div className="lg:grid lg:grid-cols-[220px_1fr] lg:gap-8 xl:grid-cols-[240px_1fr]">
                      <aside className="mb-8 lg:mb-0">
                        <div className="lg:sticky lg:top-0">
                          <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-brand-dark">
                            {t("couleurs.filterLabel")}
                          </h3>
                          <ul className="flex flex-wrap gap-2 lg:flex-col lg:flex-nowrap lg:gap-1">
                            {(["all", ...CATALOGUE_TYPE_ORDER] as const).map((type) => (
                              <li key={type}>
                                <button
                                  type="button"
                                  aria-pressed={activeType === type}
                                  onClick={() => {
                                    setActiveType(type);
                                    setExpandedId(null);
                                  }}
                                  className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-brand-orange/30 lg:w-full lg:justify-between lg:rounded-xl lg:px-3 ${
                                    activeType === type
                                      ? "border-brand-orange bg-brand-orange text-white"
                                      : "border-brand-dark/15 bg-white text-brand-dark hover:border-brand-orange"
                                  }`}
                                >
                                  <span>
                                    {type === "all"
                                      ? t("couleurs.allStones")
                                      : tType(type)}
                                  </span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                                      activeType === type
                                        ? "bg-white/20 text-white"
                                        : "bg-brand-dark/5 text-text-muted"
                                    }`}
                                  >
                                    {countFor(type)}
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </aside>

                      <div className="space-y-9 pb-2">
                        {visibleGroups.length > 0 ? (
                          visibleGroups.map((group) => (
                            <section key={group.type} aria-labelledby={`products-group-${group.type}`}>
                              <div className="mb-4 flex items-center justify-between border-b border-brand-dark/10 pb-2">
                                <h3
                                  id={`products-group-${group.type}`}
                                  className="font-display text-xl font-bold text-brand-dark md:text-2xl"
                                >
                                  {tType(group.type)}
                                </h3>
                                <span className="rounded-full bg-brand-dark/5 px-3 py-1 text-xs font-semibold text-text-muted">
                                  {group.products.length}
                                </span>
                              </div>

                              <div className="grid auto-rows-auto grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-4 lg:gap-6">
                                {group.products.map((product) => (
                                  <CatalogueCard
                                    key={product.id}
                                    product={product}
                                    expanded={expandedId === product.id}
                                    onToggle={toggleExpanded}
                                    inQuote={isCatalogueProductSelected(product)}
                                    canAddToQuote={canAddCatalogueProduct(product)}
                                    basketReady={basketReady}
                                    onToggleQuote={handleToggleQuote}
                                    onNavigate={handleClose}
                                  />
                                ))}
                              </div>
                            </section>
                          ))
                        ) : (
                          <p role="status" className="rounded-xl border border-dashed border-brand-dark/15 bg-white/60 px-4 py-8 text-center font-serif text-sm text-text-muted">
                            {t("noResults")}
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                </motion.div>

                {/* Back to top — appears once the visitor has scrolled
                    down (Couleurs layout). */}
                <button
                  type="button"
                  onClick={scrollToTop}
                  aria-label={t("couleurs.backToTop")}
                  tabIndex={scrolledDown ? 0 : -1}
                  className={`absolute bottom-6 right-6 z-10 inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-dark px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition-all duration-300 hover:bg-brand-orange focus:outline-none focus:ring-2 focus:ring-brand-orange/50 ${
                    scrolledDown
                      ? "translate-y-0 opacity-100"
                      : "pointer-events-none translate-y-3 opacity-0"
                  }`}
                >
                  <span aria-hidden>↑</span>
                  {t("couleurs.backToTop")}
                </button>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </MotionConfig>
    </ModalPortal>
  );
}
