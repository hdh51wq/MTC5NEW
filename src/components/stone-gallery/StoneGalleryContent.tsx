"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  BOUTIQUE_PRODUCTS,
  type BoutiqueCategory,
} from "@/data/boutiqueProducts";
import {
  GALLERY_PIECE_IDS,
  STONE_GALLERY,
  type StoneGalleryPhoto,
} from "@/data/stoneGallery";
import { stoneLifestylePhotos } from "@/data/stoneLifestyle";
import { lockBodyScroll } from "@/lib/scrollLock";
import { OPEN_CATALOGUE_SESSION_KEY } from "@/components/devis/QuoteBasketContext";
import { localized, type Locale, type Product } from "@/types/content";

// Stone Gallery page (2026-12-12, user): one black editorial page per
// stone, opened in a new tab from the "Explore … in the Stone
// Gallery" button on the product page, landing on #stone-gallery.
// Continuous black, off-white headings, mid-grey body text, dark
// hairlines, no accent colour in the body — the stone is the only
// colour. Bodoni serif titles, light sans body, letterspaced
// capitals for labels, huge vertical spacing, square corners.
// Prototype: Noir Portoro only (see src/data/stoneGallery.ts).
const CATEGORY_ORDER: BoutiqueCategory[] = [
  "salles-de-bain",
  "media-consoles",
  "side-tables",
  "coffee-tables",
  "dining-tables",
  "consoles",
  "bathtubs",
  "desks",
];

// Light stones take dark hero text — white text directly on a white
// marble would be invisible (user 2026-12-12).
const LIGHT_STONE_COLORS = new Set([
  "blanc",
  "beige",
  "creme",
  "crème",
  "ivoire",
  "jaune",
  "rose",
]);

export default function StoneGalleryContent({
  product,
  similar,
  locale,
}: {
  product: Product;
  similar: Product[];
  locale: Locale;
}) {
  const t = useTranslations("stoneGallery");
  const tDetail = useTranslations("products.detail");
  const tBoutique = useTranslations("boutique");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [hoveredTile, setHoveredTile] = useState<number | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  const name = localized(product.name, locale);
  const category = localized(product.category, locale);
  const description = localized(product.description, locale);
  const entry = STONE_GALLERY[product.slug];
  // Default gallery (rollout 2026-12-13): the 3 pieces photographed
  // in this exact stone — Boutique base photo + stone layer on top.
  // Lifestyle photos (user 2026-12-15): the 6 new photos replace the
  // gallery photos, 01 first and biggest, shown whole (portrait,
  // never cropped). Stones without them keep the previous gallery.
  const lifestylePhotos = stoneLifestylePhotos(product.slug);
  const photos: StoneGalleryPhoto[] =
    lifestylePhotos.length > 0
      ? lifestylePhotos.map((src) => ({ src }))
      : (entry?.photos ??
    GALLERY_PIECE_IDS.map((pieceId) => {
      const piece = BOUTIQUE_PRODUCTS.find((item) => item.id === pieceId);
      return piece
        ? {
            src: piece.layerUrl(product.slug),
            baseSrc: piece.baseImage,
            pieceId,
          }
        : null;
    }).filter((photo): photo is NonNullable<typeof photo> => Boolean(photo)));
  const heroDark = LIGHT_STONE_COLORS.has(product.color);

  const pieceById = (id: string) =>
    BOUTIQUE_PRODUCTS.find((piece) => piece.id === id);
  const pieceName = (id?: string) => {
    if (!id) return name;
    const piece = pieceById(id);
    if (!piece) return id;
    return locale === "fr" ? piece.nameFr : piece.nameEn;
  };
  const pieceHref = (id?: string) =>
    (id ? pieceById(id) : undefined)?.configuratorHref?.(locale) ?? `/${locale}/boutique`;

  // Pieces really available in this stone (their stone pool includes
  // it) — the 7 reduced-pool pieces drop out for stones outside
  // their 49, Noir Portoro included.
  const availableByCategory = CATEGORY_ORDER.map((cat) => ({
    category: cat,
    pieces: BOUTIQUE_PRODUCTS.filter(
      (piece) =>
        piece.category === cat && piece.stoneSlugs.includes(product.slug),
    ),
  })).filter((group) => group.pieces.length > 0);

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);
  const stepLightbox = useCallback(
    (delta: number) => {
      setLightboxIndex((index) => {
        if (index === null || photos.length === 0) return null;
        return (index + delta + photos.length) % photos.length;
      });
    },
    [photos.length],
  );

  useEffect(() => {
    if (lightboxIndex === null) return;
    const unlock = lockBodyScroll();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeLightbox();
      if (event.key === "ArrowRight") stepLightbox(1);
      if (event.key === "ArrowLeft") stepLightbox(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      unlock();
      window.removeEventListener("keydown", onKey);
    };
  }, [lightboxIndex, closeLightbox, stepLightbox]);

  const scrollCarousel = (delta: number) => {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollBy({ left: delta * el.clientWidth * 0.5, behavior: "smooth" });
  };

  const specRows: { label: string; value: string }[] = [
    { label: tDetail("materialLabel"), value: category },
    {
      label: tDetail("finishTitle"),
      // Noir Portoro: Lustré, 2,0 cm only (user 2026-12-13).
      value:
        product.slug === "marbre-noir-portoro"
          ? locale === "fr"
            ? "Lustré"
            : "Polished"
          : tDetail("finishName"),
    },
    {
      label: tDetail("thicknessTitle"),
      value:
        product.slug === "marbre-noir-portoro"
          ? locale === "fr"
            ? "2,0 cm"
            : "2.0 cm"
          : locale === "fr"
            ? "1,2 · 2,0 · 3,0 cm"
            : "1.2 · 2.0 · 3.0 cm",
    },
    { label: tDetail("formatTitle"), value: tDetail("formatValue") },
  ];

  return (
    <div className="min-h-screen bg-black font-light text-neutral-400 selection:bg-white selection:text-black">
      {/* Hero — near full-width close-up of the stone, breadcrumb,
          outlined type tag and the stone name centred on the marble.
          No dark overlay: the text sits directly on the stone. */}
      <section className="px-4 pt-24 md:px-10 md:pt-32">
        <div className="relative aspect-[4/5] w-full overflow-hidden sm:aspect-[16/10] lg:aspect-[21/9]">
          <Image
            src={product.image}
            alt={name}
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div
            className={`absolute inset-0 flex flex-col items-center justify-center px-6 text-center ${
              heroDark ? "text-neutral-900" : "text-white"
            }`}
            style={{
              textShadow: heroDark
                ? "0 1px 24px rgb(255 255 255 / 0.45)"
                : "0 1px 24px rgb(0 0 0 / 0.45)",
            }}
          >
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-normal uppercase tracking-[0.3em]"
            >
              <Link href={`/${locale}`} className="transition hover:opacity-60">
                {t("home")}
              </Link>
              <span aria-hidden>/</span>
              {/* La Collection opens the Notre Collection popup on
                  the homepage (user 2026-12-13), not the full
                  /produits page — same session-key trick as
                  "Retour à la collection" on the stone page. */}
              <Link
                href={`/${locale}/#produits`}
                onClick={() =>
                  window.sessionStorage.setItem(
                    OPEN_CATALOGUE_SESSION_KEY,
                    "1",
                  )
                }
                className="transition hover:opacity-60"
              >
                {t("collection")}
              </Link>
              <span aria-hidden>/</span>
              <span aria-current="page">{name}</span>
            </nav>
            <span
              className={`mt-8 inline-block border px-4 py-1.5 text-[11px] font-normal uppercase tracking-[0.35em] ${
                heroDark ? "border-neutral-900/60" : "border-white/70"
              }`}
            >
              {category}
            </span>
            <h1 className="mt-6 font-display text-5xl font-normal leading-none md:text-7xl lg:text-8xl">
              {name}
            </h1>
          </div>
        </div>
      </section>

      {/* Character + Specifications — two columns, big empty gap. */}
      <section className="mx-auto max-w-6xl px-6 py-28 md:py-40">
        <div className="grid gap-16 lg:grid-cols-[60%_33%] lg:justify-between">
          <div>
            <h2 className="text-[11px] font-normal uppercase tracking-[0.35em] text-neutral-500">
              {t("character")}
            </h2>
            <p className="mt-8 font-display text-3xl font-normal leading-snug text-neutral-100 md:text-4xl">
              {description}
            </p>
          </div>
          <div>
            <h2 className="text-[11px] font-normal uppercase tracking-[0.35em] text-neutral-500">
              {t("specifications")}
            </h2>
            <dl className="mt-8">
              {specRows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-baseline justify-between gap-6 border-b border-white/10 py-4"
                >
                  <dt className="text-[11px] font-normal uppercase tracking-[0.25em] text-neutral-500">
                    {row.label}
                  </dt>
                  <dd className="text-right text-base text-neutral-100">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* The gallery — 3 portrait photos, no title, no captions.
          Hover reveals the piece name; click opens the lightbox.
          The Explore button on the product page lands here. */}
      <section id="stone-gallery" className="scroll-mt-28 px-4 md:px-10">
        <div className={`grid gap-4 md:gap-6 ${photos.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
          {photos.map((photo, index) => (
            <button
              key={photo.src}
              type="button"
              onClick={() => setLightboxIndex(index)}
              aria-label={pieceName(photo.pieceId)}
              className={`group relative aspect-[3/4] overflow-hidden text-left focus:outline-none ${
                lifestylePhotos.length > 0
                  ? index === 0
                    ? "bg-neutral-900 sm:col-span-2 sm:row-span-2 sm:aspect-auto sm:h-full"
                    : "bg-neutral-900"
                  : ""
              }`}
            >
              {photo.baseSrc ? (
                <>
                  {/* Plain <img>: Boutique layers host is not in
                      next/image remotePatterns. */}
                  <img
                    src={photo.baseSrc}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                  <img
                    src={photo.src}
                    alt={pieceName(photo.pieceId)}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </>
              ) : (
                <Image
                  src={photo.src}
                  alt={pieceName(photo.pieceId)}
                  fill
                  unoptimized={photo.src.startsWith(
                    "https://mtc-stone-gallery.pages.dev",
                  )}
                  className={`${lifestylePhotos.length > 0 ? "object-contain" : "object-cover"} transition-transform duration-700 group-hover:scale-[1.03]`}
                  sizes="(max-width: 640px) 100vw, 66vw"
                />
              )}
              {photo.pieceId ? (
              <span className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/70 to-transparent px-5 pb-5 pt-16 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <span className="font-display text-xl text-white">
                  {pieceName(photo.pieceId)}
                </span>
                <span aria-hidden className="text-lg text-white">
                  ↗
                </span>
              </span>
              ) : null}
            </button>
          ))}
        </div>
      </section>

      {/* From Natural Stone to Furniture — centred, underlined text
          links only, no buttons. */}
      <section className="mx-auto max-w-3xl px-6 py-28 text-center md:py-40">
        <h2 className="font-display text-4xl font-normal text-neutral-100 md:text-5xl">
          {t("furnitureTitle")}
        </h2>
        <p className="mx-auto mt-8 max-w-xl text-base leading-relaxed">
          {t("furnitureText")}
        </p>
        <nav className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
          {CATEGORY_ORDER.map((cat) => (
            <Link
              key={cat}
              href={`/${locale}/boutique`}
              className="link-underline-draw text-sm text-neutral-200"
            >
              {tBoutique(`category_${cat}`)}
            </Link>
          ))}
          <Link
            href={`/${locale}/contact`}
            className="link-underline-draw text-sm text-neutral-200"
          >
            {t("bespoke")}
          </Link>
        </nav>
      </section>

      {/* Pieces available in this stone — text-only index grouped by
          category, underlined links, narrow centred column. */}
      <section className="mx-auto max-w-3xl px-6 pb-28 md:pb-40">
        <h2 className="text-center font-display text-4xl font-normal text-neutral-100 md:text-5xl">
          {t("piecesTitle", { name })}
        </h2>
        <div className="mt-16 space-y-12">
          {availableByCategory.map((group) => (
            <div key={group.category}>
              <h3 className="text-[11px] font-normal uppercase tracking-[0.35em] text-neutral-500">
                {tBoutique(`category_${group.category}`)}
              </h3>
              <div className="mt-5 flex flex-wrap gap-x-10 gap-y-3">
                {group.pieces.map((piece) => (
                  <Link
                    key={piece.id}
                    href={piece.configuratorHref?.(locale) ?? `/${locale}/boutique`}
                    className="link-underline-draw font-display text-xl text-neutral-200"
                  >
                    {locale === "fr" ? piece.nameFr : piece.nameEn}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* DISCOVER — full-bleed carousel of same-colour stones, 4
          tiles visible; cards rest grey and the colour fades in on
          hover. Tiles go back to the stones' product pages (user). */}
      <section className="border-t border-white/10 py-24 md:py-32">
        <div className="flex items-center justify-between px-6 md:px-10">
          <h2 className="text-[11px] font-normal uppercase tracking-[0.35em] text-neutral-500">
            {t("discover")}
          </h2>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => scrollCarousel(-1)}
              aria-label={t("previous")}
              className="flex h-10 w-10 items-center justify-center border border-white/20 text-neutral-200 transition hover:border-white hover:text-white"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel(1)}
              aria-label={t("next")}
              className="flex h-10 w-10 items-center justify-center border border-white/20 text-neutral-200 transition hover:border-white hover:text-white"
            >
              →
            </button>
          </div>
        </div>
        <div
          ref={carouselRef}
          className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2 md:px-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {similar.map((item, index) => {
            const itemName = localized(item.name, locale);
            // Cards rest under a grey filter; the colour fades in
            // on the hovered card (user 2026-12-12).
            const greyed = hoveredTile !== index;
            return (
              <Link
                key={item.id}
                href={`/${locale}/produits/${item.slug}`}
                data-no-transition
                onMouseEnter={() => setHoveredTile(index)}
                onMouseLeave={() => setHoveredTile(null)}
                className="group w-[70vw] shrink-0 snap-start sm:w-[40vw] lg:w-[calc(25vw-2.5rem)]"
              >
                <div className="relative aspect-[3/4] overflow-hidden">
                  {/* The stone texture itself (not a scene photo),
                      requested larger than the tile so the portrait
                      crop stays sharp instead of blurry. */}
                  <Image
                    src={item.image}
                    alt={itemName}
                    fill
                    className={`object-cover transition duration-700 ${
                      greyed ? "grayscale" : ""
                    }`}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 60vw, 40vw"
                  />
                </div>
                <p className="mt-4 font-display text-xl text-neutral-100">
                  <span className="link-underline-draw">{itemName}</span>
                </p>
                <p className="mt-1 text-[11px] font-normal uppercase tracking-[0.3em] text-neutral-500">
                  {localized(item.category, locale)}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Lightbox — near-fullscreen photo, prev/next, counter, link
          to the piece. */}
      {lightboxIndex !== null && photos[lightboxIndex] ? (
        <div
          className="fixed inset-0 z-[100] flex flex-col bg-black"
          role="dialog"
          aria-modal="true"
          aria-label={pieceName(photos[lightboxIndex].pieceId)}
        >
          <div className="flex items-center justify-between px-5 py-4 md:px-10">
            <span className="text-sm tracking-[0.25em] text-neutral-400">
              {lightboxIndex + 1} / {photos.length}
            </span>
            <button
              type="button"
              onClick={closeLightbox}
              aria-label={t("close")}
              className="flex h-10 w-10 items-center justify-center text-2xl leading-none text-white transition hover:opacity-60"
            >
              ×
            </button>
          </div>
          <div className="relative flex-1 px-5 md:px-24">
            {photos[lightboxIndex].baseSrc ? (
              <>
                <img
                  src={photos[lightboxIndex].baseSrc}
                  alt=""
                  className="absolute inset-0 h-full w-full object-contain"
                />
                <img
                  src={photos[lightboxIndex].src}
                  alt={pieceName(photos[lightboxIndex].pieceId)}
                  className="absolute inset-0 h-full w-full object-contain"
                />
              </>
            ) : (
              <Image
                src={photos[lightboxIndex].src}
                alt={pieceName(photos[lightboxIndex].pieceId)}
                fill
                unoptimized={photos[lightboxIndex].src.startsWith(
                  "https://mtc-stone-gallery.pages.dev",
                )}
                className="object-contain"
                sizes="100vw"
              />
            )}
            <button
              type="button"
              onClick={() => stepLightbox(-1)}
              aria-label={t("previous")}
              className="absolute left-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center text-3xl text-white transition hover:opacity-60 md:left-6"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => stepLightbox(1)}
              aria-label={t("next")}
              className="absolute right-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center text-3xl text-white transition hover:opacity-60 md:right-6"
            >
              →
            </button>
          </div>
          <div className="flex items-center justify-center gap-6 px-5 py-6">
            {photos[lightboxIndex].pieceId ? (
              <>
            <span className="font-display text-xl text-white">
              {pieceName(photos[lightboxIndex].pieceId)}
            </span>
            <Link
              href={pieceHref(photos[lightboxIndex].pieceId)}
              className="group inline-flex items-center gap-1 text-sm text-neutral-200"
            >
              <span className="link-underline-draw">{t("viewPiece")}</span> ↗
            </Link>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
