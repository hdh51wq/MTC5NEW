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
import SideTable3DViewer from "@/components/configurator/SideTable3DViewer";
import Boutique3DViewer from "@/components/configurator/Boutique3DViewer";

// ---------------------------------------------------------------------------
// Side-table configurator (2026-11-30) — one page per table
// (Herakleia, Knidos, Nysa, Smyrna, Claros), same shared layout as the other photographic showrooms:
// a narrow scene column (440px) and a wide panel. One surface only
// (the marble), all 91 stones since 2026-12-10. The composer draws the
// original photo, then the selected marble's layer on top
// (SideTableSceneComposer). Quote, download (watermarked) and share
// (lecture mode) work exactly like the other scenes.
// Herakleia, Knidos and Nysa have a real 3D model (Photo/3D toggle +
// "Voir chez vous"); Smyrna and Claros are PHOTO ONLY — their layers
// are full AI photos, no 3D model exists yet, so the 3D tile is
// hidden for them.
// ---------------------------------------------------------------------------

const TABLE_CONFIG: Record<
  SideTableId,
  {
    baseImage: string;
    size: number;
    titleKey:
      | "herakleiaTitle"
      | "knidosTitle"
      | "nysaTitle"
      | "smyrnaTitle"
      | "clarosTitle";
    descriptionKey:
      | "herakleiaDescription"
      | "knidosDescription"
      | "nysaDescription"
      | "smyrnaDescription"
      | "clarosDescription";
    altKey:
      | "herakleiaAlt"
      | "knidosAlt"
      | "nysaAlt"
      | "smyrnaAlt"
      | "clarosAlt";
    downloadSlug: string;
  }
> = {
  herakleia: {
    baseImage: "/boutique/tables/herakleia-original.webp",
    size: 1254,
    titleKey: "herakleiaTitle",
    descriptionKey: "herakleiaDescription",
    altKey: "herakleiaAlt",
    downloadSlug: "table-herakleia",
  },
  knidos: {
    baseImage: "/boutique/tables/knidos-original.webp",
    size: 1254,
    titleKey: "knidosTitle",
    descriptionKey: "knidosDescription",
    altKey: "knidosAlt",
    downloadSlug: "table-knidos",
  },
  nysa: {
    baseImage: "/boutique/tables/nysa-original.webp",
    size: 1024,
    titleKey: "nysaTitle",
    descriptionKey: "nysaDescription",
    altKey: "nysaAlt",
    downloadSlug: "table-nysa",
  },
  smyrna: {
    // New product (2026-12-10): no local original photo — the base
    // is the AI version in Light Travertine, served from the layers
    // host, same URL as the Boutique card's base image. 1600px.
    baseImage: `${BOUTIQUE_LAYERS_BASE}/boutique/tables/smyrna/marble-travertin-classique.webp`,
    size: 1600,
    titleKey: "smyrnaTitle",
    descriptionKey: "smyrnaDescription",
    altKey: "smyrnaAlt",
    downloadSlug: "table-smyrna",
  },
  claros: {
    // New product (2026-12-10): no local original photo — the base
    // is the AI version in Rosso Levanto, served from the layers
    // host (prefixed file name — the unprefixed one 404s). 1600px.
    baseImage: `${BOUTIQUE_LAYERS_BASE}/boutique/tables/claros/marble-marbre-rosso-levanto.webp`,
    size: 1600,
    titleKey: "clarosTitle",
    descriptionKey: "clarosDescription",
    altKey: "clarosAlt",
    downloadSlug: "table-claros",
  },
};

export type SideTableId =
  | "herakleia"
  | "knidos"
  | "nysa"
  | "smyrna"
  | "claros";

/** The tables with a real 3D model (Photo/3D toggle + "Voir chez
 * vous" inside the 3D view). Smyrna and Claros are photo-only until
 * a 3D model exists for them. */
export type SideTable3DId = "herakleia" | "knidos" | "nysa";

const HAS_3D: ReadonlySet<SideTableId> = new Set([
  "herakleia",
  "knidos",
  "nysa",
  "smyrna",
  "claros",
]);

/** Narrows a table id to the 3D tables, for the 3D viewer call site. */
function is3DTable(t: SideTableId): t is SideTable3DId {
  // Herakleia/Knidos/Nysa use SideTable3DViewer; Smyrna/Claros use
  // Boutique3DViewer (2026-12-18).
  return t === "herakleia" || t === "knidos" || t === "nysa";
}

// The 8 stones each table was rendered in (same list as the boutique
// swatches) — kept for the record; every table now offers all 92
// (see FULL_POOL_TABLES below). Resolved through configuratorMarbles,
// like every other scene's picker — a slug missing from that pool is
// silently dropped.
const TABLE_SLUGS = [
  "marbre-calacatta",
  "marbre-noir-portoro",
  "marbre-panda",
  "marbre-rosso-levanto",
  "marbre-calacatta-macchia-vecchia",
  "marbre-vert-alpin",
  "marbre-marron-emperador",
  "marbre-jaune-imperador",
] as const;

const TABLE_MARBLES: Product[] = TABLE_SLUGS.map(
  (slug) => configuratorMarbles.find((product) => product.slug === slug)!,
).filter(Boolean);

// All 5 tables offer all 91 stones (Herakleia, Knidos and Nysa
// since 2026-12-08; Smyrna and Claros since 2026-12-10). The full
// pool is in picker order (Marbre → Travertin → Onyx → Quartzite →
// Granit), including the 3 with no card home (Dark Emperador,
// Khadel Gris Clair, Travertin Navona Résine Transparente).
const FULL_POOL_MARBLES: Product[] = boutiqueMarbles;

// The tables with all 91 stones — all of them, since 2026-12-10.
const FULL_POOL_TABLES: ReadonlySet<SideTableId> = new Set([
  "herakleia",
  "knidos",
  "nysa",
  "smyrna",
  "claros",
]);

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
  TABLE_MARBLES.find((product) => product.slug === "marbre-calacatta") ??
  TABLE_MARBLES[0];

function marbleLayerFor(table: SideTableId, slug: string): string {
  return `${BOUTIQUE_LAYERS_BASE}/boutique/tables/${table}/marble-${slug}.webp`;
}

export default function SideTableShowroom({
  locale,
  table,
}: {
  locale: Locale;
  table: SideTableId;
}) {
  const t = useTranslations("configuratorSideTable");
  const toolT = useTranslations("configurator.tool");
  const displayLocale = useLocale() as Locale;
  const config = TABLE_CONFIG[table];

  // All 5 tables offer all 91 stones.
  const MARBLES = withoutBoutiqueProductExclusions(
    table,
    FULL_POOL_TABLES.has(table) ? FULL_POOL_MARBLES : TABLE_MARBLES,
  );

  // Search + type filter for the 91-stone pickers; the
  // 8-stone picker keeps its plain swatch flow.
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<
    "all" | Product["productType"]
  >("marbre");

  const typeCounts = useMemo(() => {
    const counts = new Map<Product["productType"], number>();
    for (const product of MARBLES) {
      counts.set(
        product.productType,
        (counts.get(product.productType) ?? 0) + 1,
      );
    }
    return counts;
  }, [MARBLES]);

  const pickerMarbles = useMemo(() => {
    if (!FULL_POOL_TABLES.has(table)) return MARBLES;
    const q = query.trim().toLowerCase();
    const filtered = MARBLES.filter((product) => {
      if (typeFilter !== "all" && product.productType !== typeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        product.name.fr.toLowerCase().includes(q) ||
        product.name.en.toLowerCase().includes(q)
      );
    });
    // One continuous flow in catalogue order, like the other
    // 91-stone scenes — no group titles.
    return FULL_POOL_TYPE_ORDER.map((type) =>
      filtered.filter((product) => product.productType === type),
    ).flat();
  }, [MARBLES, query, table, typeFilter]);

  const [selected, setSelected] = useState<Product>(calacatta);
  // Photo / 3D view (2026-11-30, user request — same as the sinks
  // and the dining table): the scene box switches between the composited photo and
  // the 360° model. The 3D viewer mounts on first activation and
  // stays mounted after that, so switching back is instant.
  const [view, setView] = useState<"photo" | "3d">("photo");
  const [mounted3d, setMounted3d] = useState(false);
  const open3d = () => {
    setMounted3d(true);
    setView("3d");
  };
  const showPhoto = () => setView("photo");
  // Download + share (2026-11-23 pattern): the composer's canvas
  // (download exports it, watermarked); lecture mode is a shared
  // scene opened read-only (?lecture=1).
  const sceneWrapRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const [lecture, setLecture] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // The dimension the user picked (catalogue size or custom W/D/H).
  const [dimension, setDimension] = useState<BoutiqueDimensionValue>({
    kind: "standard",
    size: BOUTIQUE_DIMENSIONS[table]?.[0] ?? "",
  });

  const {
    addBoutiquePiece,
    isBoutiquePieceInQuote,
    canAddBoutiquePiece,
  } = useQuoteBasket();
  const inQuote = isBoutiquePieceInQuote(table, selected, dimension);
  const canAdd = canAddBoutiquePiece(table, selected, dimension);
  const handleAdd = (event: React.MouseEvent<HTMLElement>) => {
    if (inQuote || !canAdd) return;
    addBoutiquePiece(table, selected, dimension);
    flyQuoteArrow(event.currentTarget);
  };

  // Share link: restore a shared scene from the URL and switch to
  // lecture (read-only) mode when ?lecture=1 is present. Only values
  // that exist in this table's own list are applied.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const search = readSceneSearch();
    if (isLectureSearch(search)) setLecture(true);
    const slug = search.get("marbre");
    if (slug) {
      const match = MARBLES.find((product) => product.slug === slug);
      if (match) setSelected(match);
    }
  }, []);

  // Download: export the composer's canvas as a PNG with the company
  // logo + name watermarked in the corner. The composer stays
  // mounted (hidden) in the 3D view, so the download always exports
  // the photo scene.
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
          {/* The scene fills its (narrow) column. All three table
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
              {/* Photo view: the composer stays mounted (hidden) in
                  the 3D view so the download still exports the photo
                  scene; the 3D viewer mounts on first activation
                  and stays mounted after that. */}
              <div
                ref={composerRef}
                className={view === "3d" ? "hidden" : "contents"}
              >
                <SideTableSceneComposer
                  baseImage={config.baseImage}
                  marbleLayer={marbleLayerFor(table, selected.slug)}
                  size={config.size}
                  alt={t(config.altKey)}
                />
              </div>
              {/* The 3D viewer only exists for the 3D tables —
                  is3DTable narrows the id so the viewer gets a
                  SideTable3DId. Smyrna/Claros never mount it (the
                  3D tile is hidden for them). */}
              {mounted3d ? (
                <div
                  className={`absolute inset-0 ${
                    view === "3d" ? "" : "hidden"
                  }`}
                >
                  {is3DTable(table) ? (
                    <SideTable3DViewer
                      product={selected}
                      table={table}
                      active={view === "3d"}
                      fallbackImage={config.baseImage}
                    />
                  ) : (
                    <Boutique3DViewer
                      product={selected}
                      id={table}
                      active={view === "3d"}
                      fallbackImage={config.baseImage}
                      alt={t(config.altKey)}
                    />
                  )}
                </div>
              ) : null}
            </div>
          </div>
          {/* View switcher as square tiles, OUTSIDE the scene — a row
              at the left below the scene, above the download/share
              buttons, same as the tables scenes. The 3D view is the
              real 3D model of the table (same marble); the photo view
              is the composited scene as before. Visible in both
              views. */}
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
                onClick={showPhoto}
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
              {/* No 3D model for Smyrna/Claros yet — photo only, so
                  the 3D tile is hidden for them. */}
              {HAS_3D.has(table) ? (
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
              ) : null}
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
              {/* Search + type chips for the 91-stone pickers;
                  the 8-stone picker keeps its plain
                  swatch flow. */}
              {FULL_POOL_TABLES.has(table) ? (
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
                  {pickerMarbles.map((product) => {
                  const active = product.slug === selected.slug;
                  return (
                    <span key={product.slug} className="group relative">
                      <button
                        type="button"
                        onClick={() => setSelected(product)}
                        aria-pressed={active}
                        aria-label={localized(product.name, displayLocale)}
                        title={localized(product.name, displayLocale)}
                        className={`block h-[45px] w-[45px] overflow-hidden rounded-full transition ${
                          active
                            ? "ring-[3px] ring-black"
                            : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={product.image}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </button>
                      <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden w-44 -translate-x-1/2 rounded-xl bg-white p-3 text-left shadow-xl ring-1 ring-black/10 group-hover:block">
                        <span className="block font-display text-sm font-bold text-brand-dark">
                          {localized(product.name, displayLocale)}
                        </span>
                        <span className="block text-xs text-brand-dark/60">
                          {localized(product.tag, displayLocale)}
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
              {BOUTIQUE_DIMENSIONS[table] ? (
                <BoutiqueDimensionsSelector
                  sizes={BOUTIQUE_DIMENSIONS[table]}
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
                {BOUTIQUE_DIMENSIONS[table] ? (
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
              {table === "herakleia"
                ? t("herakleiaSurfacesNote")
                : table === "knidos"
                  ? t("knidosSurfacesNote")
                  : table === "nysa"
                    ? t("nysaSurfacesNote")
                    : table === "smyrna"
                      ? t("smyrnaSurfacesNote")
                      : table === "claros"
                        ? t("clarosSurfacesNote")
                        : t("surfacesNote")}
            </p>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
