"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQuoteBasket } from "@/components/devis/QuoteBasketContext";
import { flyQuoteArrow } from "@/lib/flyQuoteArrow";
import {
  LectureBanner,
  SceneActions,
} from "@/components/configurator/SceneActions";
import {
  downloadSceneImage,
  isLectureSearch,
  plainSceneHref,
  readSceneSearch,
} from "@/lib/configurator/sceneShare";
import {
  boutiqueMarbles,
  configuratorMarbles,
  isInReducedPool,
  withoutBoutiqueProductExclusions,
} from "@/data/configuratorMarbles";
import {
  BOUTIQUE_DIMENSIONS,
  formatDimensionValue,
  type BoutiqueDimensionValue,
} from "@/data/boutiqueDimensions";
import BoutiqueDimensionsSelector from "@/components/configurator/BoutiqueDimensionsSelector";
import { BOUTIQUE_LAYERS_BASE } from "@/lib/admin/marbles";
import type { Locale, Product } from "@/types/content";
import { localized } from "@/types/content";
import SideTableSceneComposer from "@/components/configurator/SideTableSceneComposer";
import Boutique3DViewer from "@/components/configurator/Boutique3DViewer";

// ---------------------------------------------------------------------------
// Boutique configurator (2026-12-06) — one photo-only page per
// Boutique-only product (coffee tables, dining tables, consoles,
// bathtubs, desk): the user's own photo with the marble swapped in.
// All seventeen pieces offer all 91 catalogue stones — Gordion
// (new background, 2026-12-08) plus the sixteen AI re-renders of
// 2026-12-10 — with search + type chips like the other 91-stone
// scenes. The AI versions are full photos, not transparent layers: the composer
// draws the selected photo opaquely over the base, so picking a
// stone swaps the whole image. Same shared layout as the side-table
// configurators (narrow 440px scene column + wide panel), same
// composer (original photo + layer), same quote / download
// (watermarked) / share (lecture mode).
// PHOTO ONLY on purpose: no Photo/3D toggle and no "Voir chez vous"
// until the 3D model exists for the piece (user 2026-12-06) — the
// 3D viewer is simply never mounted here, so no AR button appears.
// ---------------------------------------------------------------------------

export type BoutiqueShowroomId =
  | "gordion"
  | "nicaea"
  | "kibyra"
  | "parion"
  | "assos"
  | "perge"
  | "limyra"
  | "priene"
  | "laodicea"
  | "xanthos"
  | "miletus"
  | "patara"
  | "aigai"
  | "sinope"
  | "ephesus"
  | "melitene"
  | "selge";

const PRODUCT_CONFIG: Record<
  BoutiqueShowroomId,
  {
    baseImage: string;
    /** Folder under layers/boutique holding this piece's layers. */
    layerFolder: string;
    size: number;
    titleKey: `${BoutiqueShowroomId}Title`;
    descriptionKey: `${BoutiqueShowroomId}Description`;
    altKey: `${BoutiqueShowroomId}Alt`;
    downloadSlug: string;
  }
> = {
  gordion: {
    baseImage: "/boutique/coffee-tables/gordion-original.webp",
    layerFolder: "coffee-tables/gordion",
    size: 1254,
    titleKey: "gordionTitle",
    descriptionKey: "gordionDescription",
    altKey: "gordionAlt",
    downloadSlug: "table-gordion",
  },
  nicaea: {
    baseImage: "/boutique/coffee-tables/nicaea-original.webp",
    layerFolder: "coffee-tables/nicaea",
    size: 1254,
    titleKey: "nicaeaTitle",
    descriptionKey: "nicaeaDescription",
    altKey: "nicaeaAlt",
    downloadSlug: "table-nicaea",
  },
  kibyra: {
    baseImage: "/boutique/coffee-tables/kibyra-original.webp",
    layerFolder: "coffee-tables/kibyra",
    size: 1254,
    titleKey: "kibyraTitle",
    descriptionKey: "kibyraDescription",
    altKey: "kibyraAlt",
    downloadSlug: "table-kibyra",
  },
  parion: {
    baseImage: "/boutique/coffee-tables/parion-original.webp",
    layerFolder: "coffee-tables/parion",
    size: 1254,
    titleKey: "parionTitle",
    descriptionKey: "parionDescription",
    altKey: "parionAlt",
    downloadSlug: "table-parion",
  },
  assos: {
    baseImage: "/boutique/coffee-tables/assos-original.webp",
    layerFolder: "coffee-tables/assos",
    size: 1254,
    titleKey: "assosTitle",
    descriptionKey: "assosDescription",
    altKey: "assosAlt",
    downloadSlug: "table-assos",
  },
  perge: {
    baseImage: "/boutique/dining-tables/perge-original.webp",
    layerFolder: "dining-tables/perge",
    size: 1254,
    titleKey: "pergeTitle",
    descriptionKey: "pergeDescription",
    altKey: "pergeAlt",
    downloadSlug: "table-perge",
  },
  limyra: {
    baseImage: "/boutique/dining-tables/limyra-original.webp",
    layerFolder: "dining-tables/limyra",
    size: 1254,
    titleKey: "limyraTitle",
    descriptionKey: "limyraDescription",
    altKey: "limyraAlt",
    downloadSlug: "table-limyra",
  },
  priene: {
    baseImage: "/boutique/dining-tables/priene-original.webp",
    layerFolder: "dining-tables/priene",
    size: 1254,
    titleKey: "prieneTitle",
    descriptionKey: "prieneDescription",
    altKey: "prieneAlt",
    downloadSlug: "table-priene",
  },
  laodicea: {
    baseImage: "/boutique/dining-tables/laodicea-original.webp",
    layerFolder: "dining-tables/laodicea",
    size: 1254,
    titleKey: "laodiceaTitle",
    descriptionKey: "laodiceaDescription",
    altKey: "laodiceaAlt",
    downloadSlug: "table-laodicea",
  },
  xanthos: {
    baseImage: "/boutique/consoles/xanthos-original.webp",
    layerFolder: "consoles/xanthos",
    size: 1254,
    titleKey: "xanthosTitle",
    descriptionKey: "xanthosDescription",
    altKey: "xanthosAlt",
    downloadSlug: "console-xanthos",
  },
  miletus: {
    baseImage: "/boutique/consoles/miletus-original.webp",
    layerFolder: "consoles/miletus",
    size: 2000,
    titleKey: "miletusTitle",
    descriptionKey: "miletusDescription",
    altKey: "miletusAlt",
    downloadSlug: "console-miletus",
  },
  patara: {
    baseImage: "/boutique/consoles/patara-original.webp",
    layerFolder: "consoles/patara",
    size: 1254,
    titleKey: "pataraTitle",
    descriptionKey: "pataraDescription",
    altKey: "pataraAlt",
    downloadSlug: "console-patara",
  },
  aigai: {
    baseImage: "/boutique/consoles/aigai-original.webp",
    layerFolder: "consoles/aigai",
    size: 1254,
    titleKey: "aigaiTitle",
    descriptionKey: "aigaiDescription",
    altKey: "aigaiAlt",
    downloadSlug: "console-aigai",
  },
  sinope: {
    baseImage: "/boutique/bathtubs/sinope-original.webp",
    layerFolder: "bathtubs/sinope",
    size: 1254,
    titleKey: "sinopeTitle",
    descriptionKey: "sinopeDescription",
    altKey: "sinopeAlt",
    downloadSlug: "bathtub-sinope",
  },
  ephesus: {
    baseImage: "/boutique/bathtubs/ephesus-original.webp",
    layerFolder: "bathtubs/ephesus",
    size: 1254,
    titleKey: "ephesusTitle",
    descriptionKey: "ephesusDescription",
    altKey: "ephesusAlt",
    downloadSlug: "bathtub-ephesus",
  },
  melitene: {
    baseImage: "/boutique/bathtubs/melitene-original.webp",
    layerFolder: "bathtubs/melitene",
    size: 1254,
    titleKey: "meliteneTitle",
    descriptionKey: "meliteneDescription",
    altKey: "meliteneAlt",
    downloadSlug: "bathtub-melitene",
  },
  selge: {
    baseImage: "/boutique/desks/selge-original.webp",
    layerFolder: "desks/selge",
    size: 1254,
    titleKey: "selgeTitle",
    descriptionKey: "selgeDescription",
    altKey: "selgeAlt",
    downloadSlug: "desk-selge",
  },
};

// The 8 stones each piece was rendered in (same list as the boutique
// swatches). Resolved through configuratorMarbles, like every other
// scene's picker — a slug missing from that pool is silently dropped.
const BOUTIQUE_SLUGS = [
  "marbre-calacatta",
  "marbre-noir-portoro",
  "marbre-panda",
  "marbre-rosso-levanto",
  "marbre-calacatta-macchia-vecchia",
  "marbre-vert-alpin",
  "marbre-marron-emperador",
  "marbre-jaune-imperador",
] as const;

const BOUTIQUE_MARBLES: Product[] = BOUTIQUE_SLUGS.map(
  (slug) => configuratorMarbles.find((product) => product.slug === slug)!,
).filter(Boolean);

// Pieces with all 91 stones live on Pages: Gordion (audited layers,
// 2026-12-08) plus the 16 AI re-renders of 2026-12-10 — all
// seventeen pieces in this showroom now offer the full pool.
const FULL_POOL_PRODUCTS: ReadonlySet<BoutiqueShowroomId> = new Set([
  "gordion",
  "aigai",
  "assos",
  "kibyra",
  "laodicea",
  "limyra",
  "miletus",
  "ephesus",
  "melitene",
  "nicaea",
  "parion",
  "patara",
  "perge",
  "priene",
  "selge",
  "sinope",
  "xanthos",
]);

// Pieces with the reduced stone pool (user 2026-12-10): no Granit /
// Onyx / Quartzite and none of the eleven excluded Marbre stones —
// the picker shows Marbre (minus the eleven) + Travertin only.
const REDUCED_POOL_PRODUCTS: ReadonlySet<BoutiqueShowroomId> = new Set([
  "gordion",
  "nicaea",
  "ephesus",
  "melitene",
  "sinope",
]);

// All 91 catalogue stones — the full configurator pool, in picker
// order (Marbre → Travertin → Onyx → Quartzite → Granit), including
// the 3 with no card home (Dark Emperador, Khadel Gris Clair,
// Travertin Navona Résine Transparente).
const FULL_POOL_MARBLES: Product[] = boutiqueMarbles;

// Type chips for the 91-stone pickers (same pattern as the living-room
// and bathroom scenes): no "Tous" chip, defaults to Marbre.
const FULL_POOL_TYPE_ORDER: Array<Product["productType"]> = [
  "marbre",
  "travertin",
  "onyx",
  "quartzite",
  "granit",
];

const FULL_POOL_TYPE_LABELS: Record<
  Product["productType"],
  { fr: string; en: string }
> = {
  marbre: { fr: "Marbre", en: "Marble" },
  granit: { fr: "Granit", en: "Granite" },
  travertin: { fr: "Travertin", en: "Travertine" },
  onyx: { fr: "Onyx", en: "Onyx" },
  patagonia: { fr: "Patagonia", en: "Patagonia" },
  quartzite: { fr: "Quartzite", en: "Quartzite" },
  autre: { fr: "Autre", en: "Other" },
};

const calacatta =
  BOUTIQUE_MARBLES.find((product) => product.slug === "marbre-calacatta") ??
  BOUTIQUE_MARBLES[0];

function marbleLayerFor(product: BoutiqueShowroomId, slug: string): string {
  return `${BOUTIQUE_LAYERS_BASE}/boutique/${PRODUCT_CONFIG[product].layerFolder}/marble-${slug}.webp`;
}

export default function BoutiqueShowroom({
  locale,
  product,
}: {
  locale: Locale;
  product: BoutiqueShowroomId;
}) {
  const t = useTranslations("configuratorBoutique");
  const toolT = useTranslations("configurator.tool");
  const displayLocale = useLocale() as Locale;
  const config = PRODUCT_CONFIG[product];

  // All seventeen pieces offer all 91 stones (Gordion + the 16 AI
  // re-renders of 2026-12-10) — except the five reduced-pool pieces,
  // which offer Marbre (minus the eleven excluded) + Travertin only.
  const hasFullPool = FULL_POOL_PRODUCTS.has(product);
  const baseMarbles = hasFullPool ? FULL_POOL_MARBLES : BOUTIQUE_MARBLES;
  const MARBLES = withoutBoutiqueProductExclusions(
    product,
    REDUCED_POOL_PRODUCTS.has(product)
      ? baseMarbles.filter(isInReducedPool)
      : baseMarbles,
  );

  // Search + type filter for the 91-stone pickers; the
  // 8-stone pickers keep their plain swatch flow.
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<
    "all" | Product["productType"]
  >("marbre");

  const typeCounts = useMemo(() => {
    const counts = new Map<Product["productType"], number>();
    for (const marble of MARBLES) {
      counts.set(marble.productType, (counts.get(marble.productType) ?? 0) + 1);
    }
    return counts;
  }, [MARBLES]);

  const pickerMarbles = useMemo(() => {
    if (!hasFullPool) return MARBLES;
    const q = query.trim().toLowerCase();
    const filtered = MARBLES.filter((marble) => {
      if (typeFilter !== "all" && marble.productType !== typeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        marble.name.fr.toLowerCase().includes(q) ||
        marble.name.en.toLowerCase().includes(q)
      );
    });
    // One continuous flow in catalogue order, like the other
    // 91-stone scenes — no group titles.
    return FULL_POOL_TYPE_ORDER.map((type) =>
      filtered.filter((marble) => marble.productType === type),
    ).flat();
  }, [MARBLES, hasFullPool, query, typeFilter]);

  // Default stone: the piece's own default from the boutique card
  // (Calacatta, except Kibyra / Laodicea / Xanthos / Aigai, whose
  // photo stone is Rosso Levanto).
  const defaultSlug =
    product === "kibyra" ||
    product === "laodicea" ||
    product === "xanthos" ||
    product === "aigai"
      ? "marbre-rosso-levanto"
      : "marbre-calacatta";
  const [selected, setSelected] = useState<Product>(
    BOUTIQUE_MARBLES.find((p) => p.slug === defaultSlug) ?? calacatta,
  );
  // Download + share (2026-11-23 pattern): the composer's canvas
  // (download exports it, watermarked); lecture mode is a shared
  // scene opened read-only (?lecture=1).
  const sceneWrapRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const [lecture, setLecture] = useState(false);
  const [downloading, setDownloading] = useState(false);
  // Photo / 3D view (2026-12-18, user: add 3D to the rest of the
  // products): procedural model per piece, mounts on first use.
  const [view, setView] = useState<"photo" | "3d">("photo");
  const [mounted3d, setMounted3d] = useState(false);
  const open3d = () => {
    setMounted3d(true);
    setView("3d");
  };

  // The dimension the user picked (catalogue size or custom W/D/H).
  // Shown in "Votre scène" and passed to the dimensions selector.
  const [dimension, setDimension] = useState<BoutiqueDimensionValue>({
    kind: "standard",
    size: BOUTIQUE_DIMENSIONS[product]?.[0] ?? "",
  });

  const {
    addBoutiquePiece,
    isBoutiquePieceInQuote,
    canAddBoutiquePiece,
  } = useQuoteBasket();
  const inQuote = isBoutiquePieceInQuote(product, selected, dimension);
  const canAdd = canAddBoutiquePiece(product, selected, dimension);
  const handleAdd = (event: React.MouseEvent<HTMLElement>) => {
    if (inQuote || !canAdd) return;
    addBoutiquePiece(product, selected, dimension);
    flyQuoteArrow(event.currentTarget);
  };

  // Share link: restore a shared scene from the URL and switch to
  // lecture (read-only) mode when ?lecture=1 is present. Only values
  // that exist in this piece's own list are applied.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const search = readSceneSearch();
    if (isLectureSearch(search)) setLecture(true);
    const slug = search.get("marbre");
    if (slug) {
      const match = MARBLES.find((p) => p.slug === slug);
      if (match) setSelected(match);
    }
  }, []);

  // Download: export the composer's canvas as a PNG with the company
  // logo + name watermarked in the corner.
  const handleDownload = async () => {
    const canvas = composerRef.current?.querySelector("canvas");
    if (!canvas) return;
    setDownloading(true);
    try {
      await downloadSceneImage(
        canvas,
        `marbrerie-tunis-carthage-${config.downloadSlug}-${selected.slug}.png`,
      );
    } finally {
      setDownloading(false);
    }
  };

  // Share: the current choice as a short query param; buildShareUrl
  // adds lecture=1 so the recipient opens it read-only.
  const shareParams: Record<string, string | undefined> = {
    marbre: selected.slug,
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 pb-8 pt-24 md:px-8 md:pt-28">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold text-brand-dark md:text-4xl">
            {t(config.titleKey)}
          </h1>
          {!lecture && (
            <p className="mt-2 font-serif text-base leading-relaxed text-brand-dark/75">
              {t(config.descriptionKey)}
            </p>
          )}
        </div>
      </div>

      {lecture ? (
        <LectureBanner
          labels={{
            title: t("lectureTitle"),
            text: t("lectureText"),
            createOwn: t("createOwnScene"),
          }}
          createHref={plainSceneHref()}
        />
      ) : null}

      <div
        className={
          lecture
            ? "mt-5 grid items-start gap-5"
            : // Shared layout (2026-11-25): a narrow scene column
              // (440px) and a wide panel. Column gap 30px.
              "mt-5 grid items-start gap-5 gap-x-[30px] lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]"
        }
      >
        <div className="lg:sticky lg:top-24">
          {/* The scene fills its (narrow) column. All seventeen
              photos are square, so the scene is square too. */}
          {/* Lecture (shared scene, 2026-12-02): the panel is gone,
              so the scene would stretch to the full container width
              and stand taller than the viewport. Cap it so it fits:
              height = viewport minus the header, title and banner
              (~18rem desktop, ~26rem on a phone where the banner
              wraps), width follows from the photo's aspect (square). */}
          <div
            className={`relative mx-auto w-full overflow-hidden rounded-3xl bg-[#1c1a18] shadow-xl${
              lecture
                ? " max-w-[calc(100dvh_-_18rem)] max-md:max-w-[calc(100dvh_-_26rem)]"
                : ""
            }`}
          >
            <div
              ref={sceneWrapRef}
              className="relative mx-auto aspect-square w-full transition-opacity duration-500"
            >
              <div
                ref={composerRef}
                className={view === "3d" ? "hidden" : "contents"}
              >
                <SideTableSceneComposer
                  baseImage={config.baseImage}
                  marbleLayer={marbleLayerFor(product, selected.slug)}
                  size={config.size}
                  alt={t(config.altKey)}
                />
              </div>
              {mounted3d ? (
                <div
                  className={`absolute inset-0 ${
                    view === "3d" ? "" : "hidden"
                  }`}
                >
                  <Boutique3DViewer
                    product={selected}
                    id={product}
                    active={view === "3d"}
                    fallbackImage={config.baseImage}
                    alt={t(config.altKey)}
                  />
                </div>
              ) : null}
            </div>
          </div>
          {!lecture ? (
            <div
              className="mt-3 flex gap-3"
              role="tablist"
              aria-label={t(config.titleKey)}
            >
              <button
                type="button"
                role="tab"
                aria-selected={view === "photo"}
                aria-label={t("viewPhoto")}
                title={t("viewPhoto")}
                onClick={() => setView("photo")}
                className={`block h-14 w-14 overflow-hidden rounded-lg transition ${
                  view === "photo"
                    ? "ring-[3px] ring-black"
                    : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={config.baseImage}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === "3d"}
                aria-label={t("view3d")}
                title={t("view3d")}
                onClick={open3d}
                className={`relative flex h-14 w-14 items-center justify-center rounded-lg bg-white transition ${
                  view === "3d"
                    ? "ring-[3px] ring-black"
                    : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="absolute inset-0 h-full w-full p-1 text-brand-dark/60"
                  aria-hidden="true"
                >
                  <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                  <path d="M21 3v5h-5" />
                </svg>
                <span className="relative text-[11px] font-bold text-brand-dark">
                  360
                </span>
              </button>
            </div>
          ) : null}
          {!lecture ? (
            <SceneActions
              onDownload={handleDownload}
              shareParams={shareParams}
              downloading={downloading}
              darkDownload
              labels={{
                download: t("downloadScene"),
                share: t("shareScene"),
                copied: t("linkCopied"),
              }}
            />
          ) : null}
        </div>

        {!lecture ? (
          <aside className="flex flex-col gap-5">
            <div className="rounded-2xl">
              <h2 className="font-display text-lg font-bold text-brand-dark">
                {t("marbleLabel")}
              </h2>
              {/* 91-stone pieces: search + type chips, like the
                  other 91-stone scenes. The other pieces (8 stones):
                  plain swatch flow, as before. */}
              {hasFullPool ? (
                <>
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={toolT("marbleSearchPlaceholder")}
                    aria-label={toolT("marbleSearchPlaceholder")}
                    className="mt-3 w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-sm text-brand-dark placeholder:text-brand-dark/40 focus:border-brand-orange focus:outline-none"
                  />
                  <div
                    className="mt-3 flex flex-wrap gap-2"
                    role="group"
                    aria-label={t("marbleLabel")}
                  >
                    {FULL_POOL_TYPE_ORDER.filter((type) =>
                      typeCounts.has(type),
                    ).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setTypeFilter(type)}
                        aria-pressed={typeFilter === type}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          typeFilter === type
                            ? "border-brand-orange bg-brand-orange text-white"
                            : "border-black/10 bg-white text-brand-dark/70 hover:border-brand-orange/50"
                        }`}
                      >
                        {FULL_POOL_TYPE_LABELS[type][displayLocale]} (
                        {typeCounts.get(type)})
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
              {pickerMarbles.length === 0 ? (
                <p className="mt-3 text-sm text-brand-dark/65">
                  {toolT("marbleNoResults")}
                </p>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {pickerMarbles.map((marble) => {
                  const active = marble.slug === selected.slug;
                  return (
                    <span key={marble.slug} className="group relative">
                      <button
                        type="button"
                        onClick={() => setSelected(marble)}
                        aria-pressed={active}
                        aria-label={localized(marble.name, displayLocale)}
                        title={localized(marble.name, displayLocale)}
                        className={`block h-[45px] w-[45px] overflow-hidden rounded-full transition ${
                          active
                            ? "ring-[3px] ring-black"
                            : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={marble.image}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </button>
                      <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden w-44 -translate-x-1/2 rounded-xl bg-white p-3 text-left shadow-xl ring-1 ring-black/10 group-hover:block">
                        <span className="block font-display text-sm font-bold text-brand-dark">
                          {localized(marble.name, displayLocale)}
                        </span>
                        <span className="block text-xs text-brand-dark/60">
                          {localized(marble.tag, displayLocale)}
                        </span>
                      </span>
                    </span>
                  );
                })}
                </div>
              )}
              {/* The selected stone's name under the swatches
                  (Dlastone detail line), since the round swatches
                  carry no name. */}
              <p className="mt-4 border-t border-black/10 pt-3">
                <span className="font-display text-lg font-bold text-brand-dark">
                  {localized(selected.name, displayLocale)}
                </span>
                <span className="block text-xs text-brand-dark/60">
                  {localized(selected.tag, displayLocale)}
                </span>
              </p>
              {/* DLA Stone dimensions selector (user, 2026-12-10) —
                  directly above the add-to-quote button. */}
              {BOUTIQUE_DIMENSIONS[product] ? (
                <BoutiqueDimensionsSelector
                  sizes={BOUTIQUE_DIMENSIONS[product]}
                  value={dimension}
                  onChange={setDimension}
                />
              ) : null}
              <div className="mt-4">
                <button
                  type="button"
                  disabled={inQuote || !canAdd}
                  onClick={handleAdd}
                  className="w-full rounded-full bg-black px-10 py-4 text-sm font-bold uppercase tracking-widest text-white transition hover:bg-black/80 disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
                >
                  {inQuote ? t("addedToQuote") : t("addToQuote")}
                </button>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-brand-dark/65">
                {t("marbleNote")}
              </p>
            </div>
            {/* "Votre scène" — the current pick, always visible. It
                reads the same state as the scene, so it updates live. */}
            <div className="rounded-2xl bg-white p-4 ring-1 ring-black/10">
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-brand-dark">
                {t("yourScene")}
              </h2>
              <dl className="mt-3 space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                    {t("marbleLabel")}
                  </dt>
                  <dd className="text-right font-display text-sm font-bold text-brand-dark">
                    {localized(selected.name, displayLocale)}
                  </dd>
                </div>
                {BOUTIQUE_DIMENSIONS[product] ? (
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                      Dimensions
                    </dt>
                    <dd className="text-right font-display text-sm font-bold text-brand-dark">
                      {formatDimensionValue(dimension)}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>
            <p className="text-xs leading-relaxed text-brand-dark/65">
              {product === "kibyra"
                ? t("kibyraSurfacesNote")
                : hasFullPool
                  ? REDUCED_POOL_PRODUCTS.has(product)
                    ? t("reducedSurfacesNote")
                    : t("gordionSurfacesNote")
                  : t("surfacesNote")}
            </p>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
