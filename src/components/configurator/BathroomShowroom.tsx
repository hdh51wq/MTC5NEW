"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import NextImage from "next/image";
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
import { configuratorMarbles } from "@/data/configuratorMarbles";
import { BLOB_LAYERS_BASE } from "@/lib/admin/marbles";
import { BATHROOM_WOODS, type BathroomWood } from "@/data/bathroomWoods";
import type { Locale, Product } from "@/types/content";
import { localized } from "@/types/content";
import BathroomSceneComposer from "@/components/configurator/BathroomSceneComposer";

// ---------------------------------------------------------------------------
// Bathroom scene 3 (2026-11-20) — the first multi-surface scene.
// The bathroom-3 photo (1080x1350, portrait) has FOUR independent
// surfaces, each with its own picker, from the user's v3 mask:
//   - Murs (red):          marble, walls + mirror doors
//   - Sol (green):         marble, floor
//   - Plan de travail (blue): marble, vanity countertop
//   - Meuble (yellow):     wood, vanity cabinet + shelf
// The three marble surfaces each take their own marble (the pickers
// are independent — changing the walls never resets the floor or
// the countertop), and the cabinet takes one of the 6 user-supplied
// wood finishes. The composer draws the original photo, then the
// four transparent layers on top (BathroomSceneComposer).
// The catalogue starts with the 3 heroes (Calacatta, Gris Bardiglio,
// Onyx Miel) per surface; expanding to the full 62 is just adding
// slugs to BATHROOM_SLUGS (the picker already has search + type
// filters, like the kitchen). The wood list is fixed at 6 — those
// are the user's own finishes, not catalogue stones.
// Mask + layer work lives in ~/workspace/sam-bathroom-3/.
// ---------------------------------------------------------------------------

// Bathroom 3 picker, catalogue (browse) order, 2026-12-07 —
// 89 stones (the 3 with no card home are out).
// NOTE: every slug here must also exist in CONFIGURATOR_MARBLE_SLUGS
// (src/data/configuratorMarbles.ts) — the picker resolves this list
// through configuratorMarbles and .filter(Boolean) silently drops any
// slug missing from that pool (the 2026-11-22 living-room 62-vs-92 incident).
const BATHROOM_SLUGS = [
  "marbre-calacatta-micheal-angelo",
  "marbre-calacatta",
  "marbre-calacatta-vagli",
  "marbre-calacatta-gold",
  "marbre-statuaire",
  "marbre-calacatta-macchia-vecchia",
  "marbre-laza",
  "marbre-gioa-blanc",
  "marbre-gioa-classique",
  "marbre-galaxy",
  "marbre-blanc-veine",
  "marbre-volakas",
  "marbre-blanc-de-blanc",
  "marbre-thasos",
  "marbre-botticino",
  "marbre-crema-marfil",
  "marbre-serpagenti",
  "marbre-thela-beige",
  "marbre-khadel-gris",
  "marbre-khadel-clair",
  "marbre-bronze-armani",
  "marbre-brown-forest",
  "marbre-marron-emperador",
  "marbre-marron-imperador-light",
  "marbre-tabacco",
  "marbre-azul-macaubas",
  "marbre-calacatta-caldia",
  "marbre-green-forest",
  "marbre-gris-bardiglio",
  "marbre-grey-foussana",
  "marbre-jaune-de-valence",
  "marbre-jaune-imperador",
  "marbre-jaune-sienna",
  "marbre-jurassic",
  "marbre-kyknos",
  "marbre-noir-aziza",
  "marbre-black-marquina",
  "marbre-noir-portoro",
  "marbre-noir-portoro-2",
  "marbre-panda",
  "marbre-rose-portugal",
  "marbre-rosso-levanto",
  "marbre-rouge-alicante",
  "marbre-thela-gris",
  "marbre-vert-alpin",
  "marbre-vert-antigua",
  "marbre-vert-guatemala",
  "marbre-vert-ming",
  "marbre-white-beauty",
  "marbre-zebrino",
  "granit-black-cosmic",
  "granit-black-galaxy",
  "granit-labrador-noir",
  "granit-labrador-bleu",
  "granit-orissa-bleu",
  "granit-bleu-sodalite",
  "granit-noir-absolu",
  "granit-gris-perla",
  "granit-jaune-topaze",
  "granit-baltic-brown",
  "granit-rosa-porrino",
  "granit-labrador-bleu-1",
  "granit-labrador-noir-2",
  "onyx-blanc",
  "onyx-blanc-cristal",
  "onyx-bleu",
  "onyx-fantastique",
  "onyx-mangue",
  "onyx-miel",
  "onyx-orange",
  "onyx-orange-rainbow",
  "onyx-rose",
  "onyx-vert",
  "onyx-vert-pakistan",
  "onyx-vert-2",
  "onyx-vert-perse",
  "quartzite-alpinus-2",
  "quartzite-alpinus",
  "quartzite-crystalus",
  "quartzite-taj-mahal",
  "patagonia",
  "travertin-romain-classique-ciment",
  "travertin-romain-classique-resine-transparente",
  "travertin-classique",
  "travertin-navona-2",
  "travertin-navona",
  "travertin-noce",
];

const REFERENCE_IMAGE =
  "/configurateur/photo-bathroom/bathroom-3/bathroom-3-original.webp";

// Layer URLs — Vercel Blob (2026-11-20 23:47). All 13 stones live
// in the store under ONE pattern:
//   layers/bathroom3/final-{walls,floor,countertop}-marble-{slug}.webp
// The 3 heroes were re-uploaded under the batch-1 naming scheme so
// the pattern is uniform (the heroes originally lived under
// final-{surface}-marbre-{slug}.webp — same files, different name;
// that mismatch is what the earlier 404s were). The store holds
// 335 files / 17 MB of the 1 GB free limit, so storage is not a
// constraint. The embedded base64 module (bathroomMarbleLayers.ts,
// 2.8 MB) was deleted with this switch. The cabinet layers stay in
// public/ (they load fine there).
// Versioned layers (2026-11-22): the Labrador Bleu + Noir 2 small-grain
// fixes live under -v2 paths (Blob serves a 30-day cache — a corrected
// layer is never overwritten at the same URL).
const BATHROOM3_LAYER_VERSIONS: Record<string, string> = {
  "granit-labrador-bleu": "-v2",
  "granit-labrador-noir-2": "-v2",
  // 2026-12-19: Noir Portoro recreated (cream pools/black islands like
  // the slab, walls matching countertop, gold veins -10%) and
  // Botticino zoomed out a lot with white fossil points removed.
  "marbre-noir-portoro": "-v3", // v3: from scratch, walls+floor one block (no tiles)
    "marbre-botticino": "-v2",
  // 2026-12-19: travertine resine black points smaller; granites zoomed out.
  "travertin-romain-classique-resine-transparente": "-v2",
  "travertin-navona-2": "-v2",
  "granit-gris-perla": "-v2",
  "granit-jaune-topaze": "-v2",
  "granit-baltic-brown": "-v2",
  "granit-rosa-porrino": "-v2",
};
const wallsLayerFor = (slug: string) =>
  `${BLOB_LAYERS_BASE}/bathroom3/final-walls-marble-${slug}${BATHROOM3_LAYER_VERSIONS[slug] ?? ""}.webp`;
const floorLayerFor = (slug: string) =>
  `${BLOB_LAYERS_BASE}/bathroom3/final-floor-marble-${slug}${BATHROOM3_LAYER_VERSIONS[slug] ?? ""}.webp`;
const countertopLayerFor = (slug: string) =>
  `${BLOB_LAYERS_BASE}/bathroom3/final-countertop-marble-${slug}${BATHROOM3_LAYER_VERSIONS[slug] ?? ""}.webp`;

const MARBLE_TYPE_ORDER: Array<Product["productType"]> = [
  "marbre",
  "travertin",
  "onyx",
  // Quartzite added 2026-11-22 with the 30 new stones. The picker groups
  // by this list — a type missing here is counted in "Tous" but never
  // shown in any group (the bl5814 92-vs-88 incident). No quartzite
  // slugs in this scene's list yet, so no visible change until rollout.
  "quartzite",
  "granit",
  "patagonia",
  "autre",
];

const MARBLE_TYPE_LABELS: Record<
  Product["productType"],
  { fr: string; en: string }
> = {
  marbre: { fr: "Marbre", en: "Marble" },
  granit: { fr: "Granit", en: "Granite" },
  travertin: { fr: "Travertin", en: "Travertine" },
  onyx: { fr: "Onyx", en: "Onyx" },
  patagonia: { fr: "Patagonia", en: "Patagonia" },
  // No quartzite layers in the configurator yet (catalogue only);
  // the key exists because the Record type covers every product type.
  quartzite: { fr: "Quartzite", en: "Quartzite" },
  autre: { fr: "Autre", en: "Other" },
};

type SurfaceId = "walls" | "floor" | "countertop" | "cabinet";

// ---------------------------------------------------------------------------
// One marble surface section: search + type chips + grouped grid +
// an add-to-quote button for that surface's selected marble. The
// search/filter state lives here, so the three marble sections are
// fully independent (each keeps its own query and chip).
// ---------------------------------------------------------------------------
function MarbleSurfaceSection({
  title,
  note,
  marbles,
  selected,
  onSelect,
  sectionRef,
  highlighted,
  displayLocale,
  hidden,
}: {
  title: string;
  note: string;
  marbles: Product[];
  selected: Product;
  onSelect: (product: Product) => void;
  sectionRef: React.RefObject<HTMLDivElement | null>;
  highlighted: boolean;
  displayLocale: Locale;
  // Oval-layout port (2026-11-25, user request): the section is
  // shown only when its tab is active — hidden (not unmounted),
  // so its search/filter state survives a tab switch.
  hidden: boolean;
}) {
  const t = useTranslations("configurator.tool");
  const [query, setQuery] = useState("");
  // Oval-layout port (2026-11-25): no "Tous" chip — the list
  // defaults to Marbre, like the tables and kitchen scenes.
  const [typeFilter, setTypeFilter] = useState<
    "all" | Product["productType"]
  >("marbre");

  const typeCounts = useMemo(() => {
    const counts = new Map<Product["productType"], number>();
    for (const product of marbles) {
      counts.set(product.productType, (counts.get(product.productType) ?? 0) + 1);
    }
    return counts;
  }, [marbles]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = marbles.filter((product) => {
      if (typeFilter !== "all" && product.productType !== typeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        product.name.fr.toLowerCase().includes(q) ||
        product.name.en.toLowerCase().includes(q)
      );
    });
    return MARBLE_TYPE_ORDER.map((type) => ({
      type,
      items: filtered.filter((product) => product.productType === type),
    })).filter((group) => group.items.length > 0);
  }, [marbles, query, typeFilter]);

  const {
    addCatalogueProduct,
    isCatalogueProductSelected,
    canAddCatalogueProduct,
  } = useQuoteBasket();
  const inQuote = isCatalogueProductSelected(selected);
  const canAdd = canAddCatalogueProduct(selected);
  const handleAdd = (event: React.MouseEvent<HTMLElement>) => {
    if (inQuote || !canAdd) return;
    addCatalogueProduct(selected);
    flyQuoteArrow(event.currentTarget);
  };

  return (
    <div
      ref={sectionRef}
      className={`rounded-2xl transition-all duration-500 ${
        highlighted ? "-m-3 bg-brand-orange/5 p-3 ring-2 ring-brand-orange" : ""
      }${hidden ? " hidden" : ""}`}
    >
      <h2 className="font-display text-lg font-bold text-brand-dark">
        {title}
      </h2>
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t("marbleSearchPlaceholder")}
        aria-label={t("marbleSearchPlaceholder")}
        className="mt-3 w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-sm text-brand-dark placeholder:text-brand-dark/40 focus:border-brand-orange focus:outline-none"
      />
      <div
        className="mt-3 flex flex-wrap gap-2"
        role="group"
        aria-label={title}
      >
        {/* Oval-layout port (2026-11-25): no "Tous" chip — the list
            defaults to Marbre, like the tables and kitchen scenes. */}
        {MARBLE_TYPE_ORDER.filter((type) => typeCounts.has(type)).map(
          (type) => (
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
              {MARBLE_TYPE_LABELS[type][displayLocale]} (
              {typeCounts.get(type)})
            </button>
          ),
        )}
      </div>
      {groups.length === 0 ? (
        <p className="mt-3 text-sm text-brand-dark/65">
          {t("marbleNoResults")}
        </p>
      ) : (
        /* Oval-layout port (2026-11-25): one continuous flow of round
           swatches across the wide panel, like the tables and kitchen
           scenes — no group titles. Search and type chips above still
           filter the flow. */
        <div className="mt-4 flex flex-wrap gap-2.5">
          {groups.flatMap((group) => group.items).map((product) => {
            const active = product.slug === selected.slug;
            return (
              <span key={product.slug} className="group relative">
                <button
                  type="button"
                  onClick={() => onSelect(product)}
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
      {/* Oval-layout port (2026-11-25): the selected stone's name under
          the swatches (Dlastone detail line), since the round swatches
          carry no name. */}
      <p className="mt-4 border-t border-black/10 pt-3">
        <span className="font-display text-lg font-bold text-brand-dark">
          {localized(selected.name, displayLocale)}
        </span>
        <span className="block text-xs text-brand-dark/60">
          {localized(selected.tag, displayLocale)}
        </span>
      </p>
      <div className="mt-4">
        {/* Oval-layout port (2026-11-25): solid black button with white
            text, instead of the orange ghost button. Same label, size
            and disabled behaviour. */}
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
        {note}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The cabinet wood section: a 3-col grid of the 6 user-supplied wood
// finishes. No search (6 options) and no quote button — wood is a
// cabinet finish, not an MTC catalogue stone.
// ---------------------------------------------------------------------------
function WoodSurfaceSection({
  title,
  note,
  selected,
  onSelect,
  sectionRef,
  highlighted,
  displayLocale,
  hidden,
}: {
  title: string;
  note: string;
  selected: BathroomWood;
  onSelect: (wood: BathroomWood) => void;
  sectionRef: React.RefObject<HTMLDivElement | null>;
  highlighted: boolean;
  displayLocale: Locale;
  // Oval-layout port (2026-11-25, user request): the section is
  // shown only when its tab is active — hidden (not unmounted).
  hidden: boolean;
}) {
  return (
    <div
      ref={sectionRef}
      className={`rounded-2xl transition-all duration-500 ${
        highlighted ? "-m-3 bg-brand-orange/5 p-3 ring-2 ring-brand-orange" : ""
      }${hidden ? " hidden" : ""}`}
    >
      <h2 className="font-display text-lg font-bold text-brand-dark">
        {title}
      </h2>
      {/* Oval-layout port (2026-11-25): round circles instead of
          square tiles — a wood shows its thumb inside the circle. */}
      <div className="mt-3 flex flex-wrap gap-3">
        {BATHROOM_WOODS.map((wood) => {
          const active = wood.id === selected.id;
          return (
            <button
              key={wood.id}
              type="button"
              onClick={() => onSelect(wood)}
              aria-pressed={active}
              aria-label={localized(wood.name, displayLocale)}
              title={localized(wood.name, displayLocale)}
              className="flex w-16 flex-col items-center gap-1.5"
            >
              <span
                className={`block h-12 w-12 overflow-hidden rounded-full transition ${
                  active
                    ? "ring-[3px] ring-black"
                    : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
                }`}
                aria-hidden="true"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={wood.textureUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </span>
              <span className="text-center text-[11px] leading-tight text-brand-dark/70">
                {localized(wood.name, displayLocale)}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-brand-dark/65">
        {note}
      </p>
    </div>
  );
}

export default function BathroomShowroom({ locale }: { locale: Locale }) {
  const t = useTranslations("configuratorBathroom");
  const tTool = useTranslations("configurator.tool");
  const activeLocale = useLocale() as Locale;
  const displayLocale = locale ?? activeLocale;

  const marbles = useMemo(
    () =>
      BATHROOM_SLUGS.map((slug) =>
        configuratorMarbles.find((product) => product.slug === slug),
      ).filter((product): product is Product => Boolean(product)),
    [],
  );

  const calacatta =
    marbles.find((product) => product.slug === "marbre-calacatta") ??
    marbles[0];
  const [wallsMarble, setWallsMarble] = useState<Product>(calacatta);
  const [floorMarble, setFloorMarble] = useState<Product>(calacatta);
  const [countertopMarble, setCountertopMarble] =
    useState<Product>(calacatta);
  const [wood, setWood] = useState<BathroomWood>(BATHROOM_WOODS[0]);
  // Oval-layout port (2026-11-25, user request): one list at a time —
  // Murs / Sol / Plan de travail / Meuble — like the tables and
  // kitchen scenes. No 3D model on this scene.
  const [bathTab, setBathTab] = useState<SurfaceId>("walls");
  // Download + share (2026-11-23): the scene wrapper holds the
  // composer's canvas (download exports it, watermarked); lecture
  // mode is a shared scene opened read-only (?lecture=1).
  const sceneWrapRef = useRef<HTMLDivElement>(null);
  const [lecture, setLecture] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // Hotspots (2026-11-20, verified against the user's v3 mask):
  // walls (1000,700) = 92.6%/51.9%, floor (540,1300) = 50%/96.3%,
  // countertop (540,850) = 50%/63%, cabinet (700,1080) = 64.8%/80%.
  // Clicking one scrolls to + highlights its panel section.
  const [activeSurface, setActiveSurface] = useState<SurfaceId | null>(
    null,
  );
  const [highlighted, setHighlighted] = useState<SurfaceId | null>(null);
  // Hotspot labels (2026-11-23, user request): the name pill above
  // each dot is visible on arrival; clicking a hotspot hides THAT
  // hotspot's label (only its dot stays) until the page is refreshed
  // — the hidden set lives in component state, so a refresh (a fresh
  // mount) brings the names back.
  const [hiddenLabels, setHiddenLabels] = useState<Set<SurfaceId>>(
    new Set(),
  );
  const wallsSectionRef = useRef<HTMLDivElement>(null);
  const floorSectionRef = useRef<HTMLDivElement>(null);
  const countertopSectionRef = useRef<HTMLDivElement>(null);
  const cabinetSectionRef = useRef<HTMLDivElement>(null);
  const highlightTimerRef = useRef<number | undefined>(undefined);

  const focusSurface = (surface: SurfaceId) => {
    setActiveSurface(surface);
    // Oval-layout port (2026-11-25): the hotspot also opens the
    // matching panel tab.
    setBathTab(surface);
    const ref =
      surface === "walls"
        ? wallsSectionRef
        : surface === "floor"
          ? floorSectionRef
          : surface === "countertop"
            ? countertopSectionRef
            : cabinetSectionRef;
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    setHighlighted(surface);
    window.clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlighted(null);
    }, 2000);
  };

  useEffect(() => {
    return () => window.clearTimeout(highlightTimerRef.current);
  }, []);

  // Share link (2026-11-23): restore a shared scene from the URL and
  // switch to lecture (read-only) mode when ?lecture=1 is present.
  // Only values that exist in this scene's own lists are applied.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const search = readSceneSearch();
    if (isLectureSearch(search)) setLecture(true);
    const findMarble = (slug: string | null) =>
      slug
        ? configuratorMarbles.find((product) => product.slug === slug)
        : undefined;
    const walls = findMarble(search.get("murs"));
    if (walls) setWallsMarble(walls);
    const floor = findMarble(search.get("sol"));
    if (floor) setFloorMarble(floor);
    const plan = findMarble(search.get("plan"));
    if (plan) setCountertopMarble(plan);
    const meu = search.get("meu");
    if (meu) {
      const match = BATHROOM_WOODS.find((item) => item.id === meu);
      if (match) setWood(match);
    }
  }, []);

  // Download (2026-11-23): export the composer's canvas as a PNG
  // with the company logo + name watermarked in the corner.
  const handleDownload = async () => {
    const canvas = sceneWrapRef.current?.querySelector("canvas");
    if (!canvas) return;
    setDownloading(true);
    try {
      await downloadSceneImage(
        canvas,
        `marbrerie-tunis-carthage-salle-de-bain-${wallsMarble.slug}.png`,
      );
    } finally {
      setDownloading(false);
    }
  };

  // Share (2026-11-23): the current choices as short query params;
  // buildShareUrl adds lecture=1 so the recipient opens it read-only.
  const shareParams: Record<string, string | undefined> = {
    murs: wallsMarble.slug,
    sol: floorMarble.slug,
    plan: countertopMarble.slug,
    meu: wood.id,
  };

  const HOTSPOTS: Array<{
    id: SurfaceId;
    left: string;
    top: string;
    label: string;
  }> = [
    {
      id: "walls",
      left: "92.6%",
      top: "51.9%",
      label: t("wallsLabel"),
    },
    {
      id: "floor",
      left: "50%",
      top: "96.3%",
      label: t("floorLabel"),
    },
    {
      id: "countertop",
      left: "50%",
      top: "63%",
      label: t("countertopLabel"),
    },
    {
      id: "cabinet",
      left: "64.8%",
      top: "80%",
      label: t("cabinetLabel"),
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 pb-8 pt-24 md:px-8 md:pt-28">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold text-brand-dark md:text-4xl">
            {t("title")}
          </h1>
          {!lecture && (
            <p className="mt-2 font-serif text-base leading-relaxed text-brand-dark/75">
              {t("description")}
            </p>
          )}
          {/* Oval-layout port (2026-11-25): the intro paragraph is
              hidden, like the tables and kitchen scenes — H1 + short
              description stay. */}
        </div>
        {!lecture && (
          <figure className="w-32 shrink-0">
            <NextImage
              src={REFERENCE_IMAGE}
              alt={t("referenceAlt")}
              width={128}
              height={160}
              className="h-40 w-full rounded-xl object-cover shadow-md"
            />
            <figcaption className="mt-1.5 text-center text-xs text-brand-dark/60">
              {t("referenceCaption")}
            </figcaption>
          </figure>
        )}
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
            : // Oval-layout port (2026-11-25, user request): a narrow
              // scene column (440px) and a wide panel, like the
              // tables and kitchen scenes. Column gap 30px.
              "mt-5 grid items-start gap-5 gap-x-[30px] lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]"
        }
      >
        <div className="lg:sticky lg:top-24">
          {/* Oval-layout port (2026-11-25): the scene fills its
              (narrow) column — the old viewport cap is gone. The
              photo is portrait (1080×1350), so it fills the column
              width and stands ~550px tall. */}
          {/* Lecture (shared scene, 2026-12-02): the panel is gone,
              so the scene would stretch to the full container width
              and stand taller than the viewport. Cap it so it fits:
              height = viewport minus the header, title and banner
              (~18rem desktop, ~26rem on a phone where the banner
              wraps), width follows from the photo's aspect (1080/1350). */}
          <div
            className={`relative mx-auto w-full overflow-hidden rounded-3xl bg-[#1c1a18] shadow-xl${
              lecture
                ? " max-w-[calc((100dvh_-_18rem)_*_0.8)] max-md:max-w-[calc((100dvh_-_26rem)_*_0.8)]"
                : ""
            }`}
          >
            <div
              ref={sceneWrapRef}
              className="relative mx-auto aspect-[1080/1350] w-full transition-opacity duration-500"
            >
              <BathroomSceneComposer
                baseImage={REFERENCE_IMAGE}
                wallsLayer={wallsLayerFor(wallsMarble.slug)}
                floorLayer={floorLayerFor(floorMarble.slug)}
                countertopLayer={countertopLayerFor(countertopMarble.slug)}
                cabinetLayer={wood.layerUrl}
                alt={t("referenceAlt")}
              />
              {!lecture ? (
              <div className="absolute inset-0 z-10" aria-hidden={false}>
                {HOTSPOTS.map((spot) => {
                  const active = activeSurface === spot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => {
                        setHiddenLabels((prev) => new Set(prev).add(spot.id));
                        focusSurface(spot.id);
                      }}
                      aria-pressed={active}
                      aria-label={
                        displayLocale === "fr"
                          ? `Voir les options : ${spot.label}`
                          : `Show options: ${spot.label}`
                      }
                      title={spot.label}
                      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-2 transition"
                      style={{ left: spot.left, top: spot.top }}
                    >
                      {!hiddenLabels.has(spot.id) ? (
                        <span
                          className={`absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm ${
                            active ? "bg-brand-orange" : "bg-black/55"
                          }`}
                        >
                          {spot.label}
                        </span>
                      ) : null}
                      <span className="relative flex h-[9px] w-[9px] shrink-0">
                        {!active ? (
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                        ) : null}
                        <span
                          className={`relative inline-flex h-[9px] w-[9px] rounded-full shadow ring-1 ring-black/40 ${
                            active ? "bg-brand-orange" : "bg-white"
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
              ) : null}
            </div>
          </div>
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
          {/* Oval-layout port (2026-11-25, user request): one list at
              a time — Murs / Sol / Plan de travail / Meuble — like the
              tables and kitchen scenes. */}
          <div
            className="flex gap-5 border-b border-black/10"
            role="tablist"
            aria-label={t("title")}
          >
            {(
              [
                { id: "walls", label: t("wallsLabel") },
                { id: "floor", label: t("floorLabel") },
                { id: "countertop", label: t("countertopLabel") },
                { id: "cabinet", label: t("cabinetLabel") },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={bathTab === tab.id}
                onClick={() => setBathTab(tab.id)}
                className={`-mb-px border-b-2 pb-2 font-display text-sm font-bold uppercase tracking-[0.18em] transition ${
                  bathTab === tab.id
                    ? // Active tab underline (2026-11-24, user
                      // request): orange, the logo colour.
                      "border-brand-orange text-brand-dark"
                    : "border-transparent text-brand-dark/45 hover:text-brand-dark"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <MarbleSurfaceSection
            title={t("wallsLabel")}
            note={t("wallsNote")}
            marbles={marbles}
            selected={wallsMarble}
            onSelect={setWallsMarble}
            sectionRef={wallsSectionRef}
            highlighted={highlighted === "walls"}
            displayLocale={displayLocale}
            hidden={bathTab !== "walls"}
          />
          <MarbleSurfaceSection
            title={t("floorLabel")}
            note={t("floorNote")}
            marbles={marbles}
            selected={floorMarble}
            onSelect={setFloorMarble}
            sectionRef={floorSectionRef}
            highlighted={highlighted === "floor"}
            displayLocale={displayLocale}
            hidden={bathTab !== "floor"}
          />
          <MarbleSurfaceSection
            title={t("countertopLabel")}
            note={t("countertopNote")}
            marbles={marbles}
            selected={countertopMarble}
            onSelect={setCountertopMarble}
            sectionRef={countertopSectionRef}
            highlighted={highlighted === "countertop"}
            displayLocale={displayLocale}
            hidden={bathTab !== "countertop"}
          />
          <WoodSurfaceSection
            title={t("cabinetLabel")}
            note={t("cabinetNote")}
            selected={wood}
            onSelect={setWood}
            sectionRef={cabinetSectionRef}
            highlighted={highlighted === "cabinet"}
            displayLocale={displayLocale}
            hidden={bathTab !== "cabinet"}
          />
          {/* Oval-layout port (2026-11-25): "Votre scène" — the current
              picks (or the defaults) for Murs / Sol / Plan de travail
              / Meuble, always visible whatever tab is open. It reads
              the same state as the scene, so it updates live. */}
          <div className="rounded-2xl bg-white p-4 ring-1 ring-black/10">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-brand-dark">
              {t("yourScene")}
            </h2>
            <dl className="mt-3 space-y-2">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                  {t("wallsLabel")}
                </dt>
                <dd className="text-right font-display text-sm font-bold text-brand-dark">
                  {localized(wallsMarble.name, displayLocale)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                  {t("floorLabel")}
                </dt>
                <dd className="text-right font-display text-sm font-bold text-brand-dark">
                  {localized(floorMarble.name, displayLocale)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                  {t("countertopLabel")}
                </dt>
                <dd className="text-right font-display text-sm font-bold text-brand-dark">
                  {localized(countertopMarble.name, displayLocale)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                  {t("cabinetLabel")}
                </dt>
                <dd className="text-right font-display text-sm font-bold text-brand-dark">
                  {localized(wood.name, displayLocale)}
                </dd>
              </div>
            </dl>
          </div>
          <p className="text-xs leading-relaxed text-brand-dark/65">
            {t("surfacesNote")}
          </p>
        </aside>
        ) : null}
      </div>
    </div>
  );
}
