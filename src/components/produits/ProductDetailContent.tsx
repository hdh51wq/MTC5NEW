"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  OPEN_CATALOGUE_SESSION_KEY,
  useQuoteBasket,
} from "@/components/devis/QuoteBasketContext";
import { flyQuoteArrow } from "@/lib/flyQuoteArrow";
import MarbleSlabViewer from "@/components/produits/MarbleSlabViewer";
import StoneStories from "@/components/produits/StoneStories";
import { hasStoneGallery } from "@/data/stoneGallery";
import {
  shouldUseBakedWatermark,
  shouldUseBlackWatermark,
  shouldUseDualWatermark,
  shouldUseWatermarkHalo,
} from "@/components/home/CatalogueImageCarousel";
import { PRODUCT_SCENES } from "@/data/productScenes";
import { stoneLifestylePhotos } from "@/data/stoneLifestyle";
import { localized, type Locale, type Product } from "@/types/content";

/**
 * Per-stone product page (2026-12-08): one template for every stone,
 * in the Noir Portoro Cosentino-style test-page layout — gallery,
 * specs, full-slab 3D section, similar colours. Only real product
 * data is shown (finish / material / colour); no thickness or format
 * is invented — the catalogue carries none.
 */
// Thickness label (2026-12-08): "1,2 cm" in French, "1.2 cm" in English.
function thicknessLabel(value: number, locale: Locale): string {
  const text = value.toFixed(1);
  return `${locale === "fr" ? text.replace(".", ",") : text} cm`;
}

export default function ProductDetailContent({
  product,
  similar,
}: {
  product: Product;
  similar: Product[];
}) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const t = useTranslations("products");
  const tType = useTranslations("devis.productTypes");
  const [selectedImage, setSelectedImage] = useState(0);
  // Thickness (2026-12-08): the test page's 1,2 / 2,0 / 3,0 cm
  // buttons; 2,0 cm is the default and drives the 3D slab depth.
  const [thickness, setThickness] = useState(2.0);
  // "Demander un devis" height (2026-12-09, user): the floating pill
  // sits exactly at the stone name's level. The name's height moves
  // with the layout (on mobile it sits below the photo), so it is
  // measured from the h1 itself on mount, load and resize; 232px is
  // the desktop starting value. The pill is FIXED (stays visible at
  // the stone name's height while scrolling, right edge) — its
  // position is set inline below, because .lux-double-frame in
  // globals.css sets position: relative, and that unlayered rule
  // beats Tailwind's `fixed`/`absolute` utilities.
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [quoteTop, setQuoteTop] = useState(232);
  useEffect(() => {
    const measure = () => {
      const el = titleRef.current;
      if (!el) return;
      setQuoteTop(
        Math.round(
          el.getBoundingClientRect().top +
            window.scrollY +
            el.offsetHeight / 2,
        ),
      );
    };
    measure();
    window.addEventListener("load", measure);
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("load", measure);
      window.removeEventListener("resize", measure);
    };
  }, []);
  // Footer hide (2026-12-15, user): the floating "Demander un devis"
  // pill and "← Retour à la collection" disappear while the footer
  // section is on screen, and come back when scrolling up.
  const [footerVisible, setFooterVisible] = useState(false);
  useEffect(() => {
    const footer = document.getElementById("site-footer");
    if (!footer) return;
    const observer = new IntersectionObserver(
      ([entry]) => setFooterVisible(entry.isIntersecting),
      { threshold: 0.05 },
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);
  const {
    ready: basketReady,
    isCatalogueProductSelected,
    canAddCatalogueProduct,
    toggleCatalogueProduct,
  } = useQuoteBasket();

  const name = localized(product.name, locale);
  const category = localized(product.category, locale);
  const description = localized(product.description, locale);
  const inQuote = isCatalogueProductSelected(product);
  const canAddToQuote = canAddCatalogueProduct(product);
  // "Demander un devis" (2026-12-09, user): the in-page button and
  // the floating button share this — put the stone in the quote
  // basket when possible, then open the devis form with it selected.
  const requestQuote = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!inQuote && canAddToQuote && basketReady) {
      flyQuoteArrow(event.currentTarget);
      toggleCatalogueProduct(product);
    }
    router.push(`/${locale}/devis`);
  };
  // Gallery (2026-12-08): the test page's 3 photos — kitchen scene,
  // table scene, slab — in that order; stones without a verified
  // scene photo show the catalogue texture(s) alone.
  // Watermark (2026-12-08, user: it appears ALWAYS, not only in the
  // Notre Collection popup): the 14 baked -wm photos stay in the
  // gallery — they carry the marks — and the live overlay is added
  // on the main image for the other stones (see showGalleryWatermark
  // below), plus on every Couleurs similaires card.
  const scene = PRODUCT_SCENES[product.slug];
  // Lifestyle photos (user 2026-12-15): the 6 new photos come first
  // (01 hero first), the existing slab photo(s) stay after them; the
  // old kitchen/table scene photos are replaced. Stones without
  // lifestyle photos keep the previous gallery unchanged.
  const lifestylePhotos = stoneLifestylePhotos(product.slug);
  const galleryImages = (
    lifestylePhotos.length > 0
      ? [...lifestylePhotos, product.images[0]]
      : [scene?.kitchen, scene?.table, ...product.images]
  ).filter((src): src is string => Boolean(src));
  const mainIsLifestyle = lifestylePhotos.includes(
    galleryImages[selectedImage] ?? "",
  );
  const mainImage = galleryImages[selectedImage] ?? product.image;
  // Live watermark on the main gallery image: only when the photo
  // shown is a catalogue texture — the kitchen/table scene photos
  // and the baked -wm photos (already marked) stay as they are.
  const showGalleryWatermark =
    product.images.includes(mainImage) &&
    mainImage.startsWith("/materiaux/") &&
    !mainImage.includes("-wm.webp");

  return (
    <div className="min-h-screen bg-brand-light selection:bg-brand-orange/20 selection:text-brand-dark">
      {/* Floating "Demander un devis" (2026-12-09, user — like the
          reference screenshot): fixed at the RIGHT edge, exactly at
          the stone name's level (top comes from the h1 measurement
          above). It STAYS visible while scrolling — it does not move
          away with the page (user 2026-12-10 23:00: "Scrolls with
          the page fix it"). NOTE: `position: fixed` is set INLINE
          on the button, not only via the class — the
          `.lux-double-frame` rule in globals.css sets
          `position: relative` and beats Tailwind's `fixed`
          utility, which is why the pill sat on the left edge in
          normal flow until 2026-12-10 ?v=217. It is the only quote
          button on stone pages — the in-page one was removed — so
          it shows on mobile too, smaller. */}
      <button
        type="button"
        onClick={requestQuote}
        style={{ top: quoteTop, position: "fixed" }}
        className={`lux-btn lux-double-frame lux-double-frame-orange absolute right-2 z-40 flex -translate-y-1/2 cursor-pointer items-center justify-center gap-2 shadow-xl transition-all focus:outline-none focus:ring-2 focus:ring-brand-orange/50 sm:right-4 sm:gap-3 ${footerVisible ? "pointer-events-none opacity-0" : "opacity-100"}`}
      >
        {t("detail.requestQuote")}
        <span
          aria-hidden
          className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-current text-sm leading-none sm:h-7 sm:w-7 sm:text-base"
        >
          →
        </span>
      </button>
      {/* "Retour à la collection" (2026-12-09, user): fixed at the
          same place it always was — top-left under the navbar, at
          the container's left edge — and always visible, scrolling
          down and up, never hidden. The fixed wrapper takes no
          space in the flow, so the h-5 spacer below keeps the
          layout exactly as it was. Same click as before: the
          homepage with the Collection popup open (session key +
          #produits, see 2026-12-08). */}
      <div
        className={`pointer-events-none fixed inset-x-0 top-24 z-30 transition-opacity duration-300 md:top-32 ${footerVisible ? "opacity-0" : "opacity-100"}`}
      >
        <div className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8">
          <Link
            href={`/${locale}/#produits`}
            onClick={() =>
              window.sessionStorage.setItem(OPEN_CATALOGUE_SESSION_KEY, "1")
            }
            className={`arrow-link arrow-link--back ${footerVisible ? "pointer-events-none" : "pointer-events-auto"}`}
          >
            <span aria-hidden className="arrow-link__arrow">←</span>
            <span>{t("detail.backToCollection")}</span>
          </Link>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 pt-24 md:px-6 md:pt-32 lg:px-8">
        <div aria-hidden className="h-5" />

        {/* Gallery + info */}
        <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] lg:gap-14">
          {/* Thumbnails in a rail on the LEFT of the main image
              (user 2026-12-12), not underneath it. */}
          <div className="flex items-start gap-3">
            {galleryImages.length > 1 ? (
              <div className="flex shrink-0 flex-col gap-3">
                {galleryImages.map((src, index) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    aria-pressed={selectedImage === index}
                    aria-label={`${name} — ${index + 1}`}
                    className={`relative ${lifestylePhotos.length > 0 ? "aspect-[3/4] bg-stone-100" : "aspect-[4/3]"} w-16 overflow-hidden rounded-lg ring-2 transition sm:w-20 lg:w-24 ${
                      selectedImage === index
                        ? "ring-brand-orange"
                        : "opacity-70 ring-transparent hover:opacity-100"
                    }`}
                  >
                    {/* Lifestyle photos load direct from Cloudflare
                        (already WebP): the Vercel image optimizer hit
                        100% of its free quota on 2026-12-20 and
                        uncached transformations error. */}
                    <Image
                      src={src}
                      alt=""
                      fill
                      unoptimized={lifestylePhotos.includes(src)}
                      className={lifestylePhotos.length > 0 ? "object-contain" : "object-cover"}
                      sizes="96px"
                    />
                  </button>
                ))}
              </div>
            ) : null}
            <div
              className={`relative min-w-0 flex-1 overflow-hidden rounded-2xl bg-white ${
                mainIsLifestyle
                  ? "mx-auto aspect-[3/4] w-full max-w-[540px]"
                  : "aspect-[4/3]"
              }`}
            >
              <Image
                src={mainImage}
                alt={name}
                fill
                unoptimized={mainIsLifestyle}
                className={mainIsLifestyle ? "object-contain" : "object-cover"}
                sizes="(max-width: 1024px) 100vw, 55vw"
                quality={90}
                priority
              />
              {/* Watermark, same layers as the catalogue cards
                  (CatalogueImageCarousel): halo, white marks, dark
                  copy — only on catalogue textures, never on scene
                  photos or the baked -wm photos. */}
              {showGalleryWatermark &&
              shouldUseWatermarkHalo(product.color, product.id) ? (
                <div aria-hidden className="pointer-events-none absolute inset-0 z-10 mix-blend-screen">
                  <img
                    src={shouldUseBlackWatermark(product.id) ? "/watermark-black.jpg" : "/watermark.jpg"}
                    alt=""
                    className="h-full w-full object-cover"
                    style={{ filter: "invert(1) brightness(1.6) blur(3px)" }}
                  />
                </div>
              ) : null}
              {showGalleryWatermark ? (
                <div aria-hidden className="pointer-events-none absolute inset-0 z-10 mix-blend-screen">
                  <img
                    src={shouldUseBlackWatermark(product.id) ? "/watermark-black.jpg" : "/watermark.jpg"}
                    alt=""
                    className="h-full w-full object-cover invert"
                  />
                </div>
              ) : null}
              {showGalleryWatermark &&
              shouldUseDualWatermark(product.color, product.id) ? (
                <div aria-hidden className="pointer-events-none absolute inset-0 z-10 mix-blend-multiply">
                  <img
                    src={shouldUseBlackWatermark(product.id) ? "/watermark-black.jpg" : "/watermark.jpg"}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : null}
              {/* Gallery arrows (2026-12-16, user): same button as
                  the Finitions cards — white at rest, turns orange
                  on hover/click with the colour transition.
                  Desktop + mobile, wraps around. */}
              {galleryImages.length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label={t("detail.previousPhoto")}
                    onClick={() =>
                      setSelectedImage(
                        (i) => (i - 1 + galleryImages.length) % galleryImages.length,
                      )
                    }
                    className="absolute left-3 top-1/2 z-20 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 text-brand-dark shadow-sm transition-colors hover:bg-brand-orange hover:text-white active:bg-brand-orange active:text-white focus:outline-none focus:ring-2 focus:ring-brand-orange/60"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={t("detail.nextPhoto")}
                    onClick={() =>
                      setSelectedImage((i) => (i + 1) % galleryImages.length)
                    }
                    className="absolute right-3 top-1/2 z-20 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 text-brand-dark shadow-sm transition-colors hover:bg-brand-orange hover:text-white active:bg-brand-orange active:text-white focus:outline-none focus:ring-2 focus:ring-brand-orange/60"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <span className="absolute bottom-3 right-3 z-20 rounded-full bg-black/55 px-2.5 py-0.5 text-xs font-semibold text-white">
                    {selectedImage + 1} / {galleryImages.length}
                  </span>
                </>
              ) : null}
            </div>
          </div>

          <div>
            <span className="mb-3 inline-block rounded-full bg-brand-orange px-3 py-1 font-serif text-xs text-white">
              {category}
            </span>
            <h1
              ref={titleRef}
              className="font-display text-3xl font-bold text-brand-dark md:text-5xl"
            >
              {name}
            </h1>
            {/* Stories (2026-12-12, user): 4 Instagram-style story
                circles under the stone name, each opening a video of
                the piece in this stone. Prototype on Noir Portoro —
                only stones with a Stone Gallery entry show them. */}
            {hasStoneGallery(product.slug) ? (
              <StoneStories stoneSlug={product.slug} locale={locale} />
            ) : null}
            <p className="mt-4 font-serif text-base leading-relaxed text-text-muted md:text-lg">
              {description}
            </p>
            {/* Stone Gallery entry (2026-12-12, user): under the
                description, opens the stone's black gallery page in
                a new tab, landing straight on the gallery section. */}
            {hasStoneGallery(product.slug) ? (
              <a
                href={`/${locale}/stone-gallery/${product.slug}#stone-gallery`}
                target="_blank"
                rel="noopener noreferrer"
                className="group mt-5 inline-flex items-center gap-3 whitespace-nowrap text-[15px] font-semibold text-brand-dark"
              >
                {/* Company logo left of the link, orange line always
                    drawn (user 2026-12-13) — no hover needed. */}
                <img src="/logo.png" alt="" className="h-9 w-auto shrink-0" />
                <span className="link-underline-draw link-underline-draw--active">{t("detail.exploreGallery", { name })}</span>
                <span aria-hidden>→</span>
              </a>
            ) : null}

            {/* Specs (2026-12-08 Cosentino style, reworked 2026-12-09,
                user): Finitions disponibles beside Épaisseurs, Format
                underneath spanning both columns; "Ressources
                professionnelles" removed (with it the Fichier HD download
                and the BIM button). The thickness rows are dash + value
                with the active one gold and bold, and they still drive
                the 3D slab depth. The values are the test page's shared
                placeholders: the catalogue carries no per-stone thickness
                or format, so the same Suede finish and 327 x 159 cm format
                show for every stone until the client supplies real values.
                Moved 2026-12-10 (user): it now sits directly under the
                description text in the right column, not under the stone's
                image — same content and layout, only the place changed. */}
            <div className="mt-10 md:mt-12">
              <h2 className="mb-8 text-sm font-semibold uppercase tracking-[0.18em] text-brand-dark">
                {t("detail.specsTitle")}
              </h2>
              <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:gap-14">
                <div>
                  <h3 className="border-b border-black pb-3 text-[13px] font-medium uppercase tracking-[0.06em] text-brand-dark">
                    {t("detail.finishTitle")}
                  </h3>
                  <p className="mt-5 text-[15px] font-bold uppercase tracking-wide text-brand-dark">
                    {product.slug === "marbre-noir-portoro"
                      ? locale === "fr"
                        ? "Lustré"
                        : "Polished"
                      : t("detail.finishName")}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-text-muted">
                    {product.slug === "marbre-noir-portoro"
                      ? locale === "fr"
                        ? "Surface polie et brillante qui fait ressortir les veines dorées"
                        : "Polished, glossy surface that brings out the golden veins"
                      : t("detail.finishDesc")}
                  </p>
                </div>
                <div>
                  <h3 className="border-b border-black pb-3 text-[13px] font-medium uppercase tracking-[0.06em] text-brand-dark">
                    {t("detail.thicknessTitle")}
                  </h3>
                  <div className="mt-5 space-y-3">
                    {(product.slug === "marbre-noir-portoro" ? [2.0] : [1.2, 2.0, 3.0]).map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setThickness(value)}
                        aria-pressed={thickness === value}
                        className={`flex items-center gap-3 text-[15px] transition-colors focus:outline-none focus:ring-2 focus:ring-brand-orange/30 ${
                          thickness === value
                            ? "font-bold text-brand-dark"
                            : "font-normal text-brand-dark hover:text-brand-orange"
                        }`}
                      >
                        <span
                          aria-hidden
                          className={`h-[2px] w-7 shrink-0 ${
                            thickness === value ? "bg-[#B08D3C]" : "bg-black"
                          }`}
                        />
                        {thicknessLabel(value, locale)}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <h3 className="border-b border-black pb-3 text-[13px] font-medium uppercase tracking-[0.06em] text-brand-dark">
                    {t("detail.formatTitle")}
                  </h3>
                  <p className="mt-5 text-[15px] text-brand-dark">
                    {t("detail.formatValue")}
                  </p>
                </div>
              </div>
            </div>


            {/* "Demander un devis" (2026-12-09, user): replaces the
                old "Ajouter au devis" button on stone pages — orange
                pill with a circled arrow, like the reference. It
                puts this stone in the quote basket when possible,
                then opens the devis form with it already selected. */}
            {/* "Demander un devis" lives only as the floating button
                (2026-12-09, user) — the in-page button was removed. */}
          </div>
        </div>
      </div>

      {/* Full-slab 3D section (Neolith concept from the Noir Portoro
          test page): full-width beige band, centred title, gold
          underline, finish line, MTC's real 3D slab. The viewer shows
          its own "Glisser pour tourner" hint. */}
      <section className="mt-16 bg-[#EAE3D3] py-14 md:mt-20 md:py-20">
        <div className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8">
          <div className="mb-8 text-center md:mb-10">
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-brand-dark md:text-4xl">
              {tType(product.productType)} — {name}
            </h2>
            <div className="mx-auto mt-4 h-px w-16 bg-[#B08D3C]" aria-hidden />
            <p className="mt-4 font-serif text-base text-text-muted">
              {t("detail.finishWord")}{" "}
              {product.slug === "marbre-noir-portoro"
                ? locale === "fr"
                  ? "Lustré"
                  : "Polished"
                : t("detail.finishName")}{" "}
              ·{" "}
              {thicknessLabel(thickness, locale)}
            </p>
          </div>
          <div className="relative h-[70vh] min-h-[480px] overflow-hidden rounded-2xl shadow-xl">
            <MarbleSlabViewer
              image={product.image}
              name={name}
              thicknessCm={thickness}
            />
          </div>
        </div>
      </section>

      {/* Similar colours — same material group, hidden stones excluded */}
      {similar.length > 0 ? (
        <div className="mx-auto max-w-7xl px-4 py-14 md:px-6 md:py-20 lg:px-8">
          <h2 className="mb-8 font-display text-2xl font-bold text-brand-dark md:text-3xl">
            {t("detail.similarTitle")} {name}
          </h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            {similar.map((item) => {
              const itemName = localized(item.name, locale);
              // Watermark (2026-12-08, user: always, not only the
              // popup): the card shows the same first photo as the
              // catalogue card — the baked -wm version for the 14
              // baked stones — and the live overlay for the rest.
              const itemImage = item.images[0] ?? item.image;
              const itemWatermarked = !shouldUseBakedWatermark(item.id);
              return (
                <Link
                  key={item.id}
                  href={`/${locale}/produits/${item.slug}`}
                  data-no-transition
                  className="group block"
                >
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-white">
                    <Image
                      src={itemImage}
                      alt={itemName}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                      sizes="(max-width: 768px) 50vw, 25vw"
                    />
                    {itemWatermarked &&
                    shouldUseWatermarkHalo(item.color, item.id) ? (
                      <div aria-hidden className="pointer-events-none absolute inset-0 z-10 mix-blend-screen">
                        <img
                          src={shouldUseBlackWatermark(item.id) ? "/watermark-black.jpg" : "/watermark.jpg"}
                          alt=""
                          className="h-full w-full object-cover"
                          style={{ filter: "invert(1) brightness(1.6) blur(3px)" }}
                        />
                      </div>
                    ) : null}
                    {itemWatermarked ? (
                      <div aria-hidden className="pointer-events-none absolute inset-0 z-10 mix-blend-screen">
                        <img
                          src={shouldUseBlackWatermark(item.id) ? "/watermark-black.jpg" : "/watermark.jpg"}
                          alt=""
                          className="h-full w-full object-cover invert"
                        />
                      </div>
                    ) : null}
                    {itemWatermarked &&
                    shouldUseDualWatermark(item.color, item.id) ? (
                      <div aria-hidden className="pointer-events-none absolute inset-0 z-10 mix-blend-multiply">
                        <img
                          src={shouldUseBlackWatermark(item.id) ? "/watermark-black.jpg" : "/watermark.jpg"}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : null}
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold leading-snug text-brand-dark transition-colors group-hover:text-brand-orange md:text-lg">
                    {itemName}
                  </h3>
                  <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-orange">
                    {t("couleurs.viewColor")}
                    <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">
                      →
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
