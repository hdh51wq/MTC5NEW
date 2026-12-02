"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
import { BATHROOM_WOODS, type BathroomWood } from "@/data/bathroomWoods";
import { BLOB_LAYERS_BASE } from "@/lib/admin/marbles";
import type { Locale, Product } from "@/types/content";
import { localized } from "@/types/content";
import Bathroom1SceneComposer from "@/components/configurator/Bathroom1SceneComposer";

// ---------------------------------------------------------------------------
// Bathroom 1 (2026-11-21) — the dark shower bathroom, three surfaces.
// The photo (1600x1600) shows a black marble shower room: back
// shower wall, left wall, right wall and floor in black marble, a
// white marble vanity countertop with a white vessel sink, a wooden
// floating vanity + open shelf, an arched gold-framed mirror, brass
// fixtures, a skylight ceiling and a door at the left edge.
// THREE surfaces from the user's v2 mask:
//   - Murs et sol (red): walls + floor + mirror glass (1,807,950 px)
//   - Plan de travail (blue): vanity countertop (80,699 px)
//   - Meuble (yellow): wooden vanity + open shelf (227,374 px)
// The two marble surfaces each take their own marble (independent
// pickers); the cabinet takes one of the 6 user-supplied wood
// finishes (Aubrac, Salers, Limousin, Mokka, Périgord, Piemont —
// the same woods as the bathroom-3 cabinet, wired 2026-11-21).
// The dark shower tray stays dark (unpainted in the mask).
// The catalogue starts with the 3 heroes (Calacatta, Gris
// Bardiglio, Onyx Miel), tested 2026-11-21 with the v2 mask;
// expanding to the full 62 is just adding slugs to
// BATHROOM1_SLUGS (the pickers already have search + type
// filters, like the bathroom-3 and living-room pages).
// Mask + layer work lives in ~/workspace/sam-bathroom/.
// ---------------------------------------------------------------------------

const BATHROOM1_SLUGS = [
  "marbre-calacatta",
  "marbre-gris-bardiglio",
  "onyx-miel",
  // Batch 1 (2026-11-21): the next 15 marbre in catalogue order,
  // taking the bathroom to 18 stones (17 marbre + 1 onyx).
  "marbre-noir-aziza",
  "marbre-azul-macaubas",
  "marbre-black-marquina",
  "marbre-blanc-de-blanc",
  "marbre-blanc-veine",
  "marbre-botticino",
  "marbre-bronze-armani",
  "marbre-crema-marfil",
  "marbre-dark-emperador",
  "marbre-galaxy",
  "marbre-gioa-blanc",
  "marbre-gioa-classique",
  "marbre-green-guatemala",
  "marbre-grey-foussana",
  "marbre-jaune-imperador",
  // Batch 2 (2026-11-21): the next 15 marbre in catalogue order,
  // taking the bathroom to 33 stones (32 marbre + 1 onyx).
  "marbre-jaune-sienna",
  "marbre-khadel-clair",
  "marbre-khadel-gris-clair",
  "marbre-khadel-gris",
  "marbre-kyknos",
  "marbre-marron-emperador",
  "marbre-marron-imperador-light",
  "marbre-noce",
  "marbre-noir-portoro",
  "marbre-noir-portoro-2",
  "marbre-rose-portugal",
  "marbre-rouge-alicante",
  "marbre-serpagenti",
  "marbre-statuaire",
  "marbre-thasos",
  // Batch 3 (2026-11-21): the last 4 marbre + all 12 granit,
  // taking the bathroom to 49 stones (36 marbre + 12 granit + 1 onyx).
  "marbre-thela-beige",
  "marbre-thela-gris",
  "marbre-vert-guatemala",
  "marbre-zebrino",
  "granit-baltic-brown",
  "granit-black-cosmic",
  "granit-black-galaxy",
  "granit-gris-perla",
  "granit-jaune-topaze",
  "granit-labrador-bleu",
  "granit-labrador-bleu-1",
  "granit-labrador-noir",
  "granit-labrador-noir-2",
  "granit-noir-absolu",
  "granit-orissa-bleu",
  "granit-rosa-porrino",
  // Batch 4 (2026-11-21): the last 13 stones — 6 travertin, 6 onyx, Patagonia —
  // completing the bathroom at 62 stones (36 marbre + 12 granit + 6 travertin + 7 onyx + 1 Patagonia).
  "travertin-navona",
  "travertin-navona-2",
  "travertin-navona-resine-transparente",
  "travertin-noce",
  "travertin-romain-classique-ciment",
  "travertin-romain-classique-resine-transparente",
  "onyx-blanc",
  "onyx-bleu",
  "onyx-fantastique",
  "onyx-rose",
  "onyx-vert-pakistan",
  "onyx-vert-perse",
  "patagonia",
  // Batch 5 (2026-11-22, user-approved): the 30 new stones from the
  // 2026-11-22 catalogue expansion, taking the bathroom to 92 stones
  // (54 marbre + 13 granit + 7 travertin + 13 onyx + 4 quartzite + 1 Patagonia).
  // NOTE: a new stone needs its slug here AND in CONFIGURATOR_MARBLE_SLUGS
  // (src/data/configuratorMarbles.ts) — the picker resolves this list
  // through configuratorMarbles and .filter(Boolean) silently drops any
  // slug the lookup pool cannot resolve (living-room 62-vs-92 incident).
  // A new stone TYPE additionally needs MARBLE_TYPE_ORDER below
  // (bl5814 92-vs-88 incident). Both already cover all 92.
  "marbre-brown-forest",
  "marbre-calacatta-caldia",
  "marbre-calacatta-gold",
  "marbre-calacatta-macchia-vecchia",
  "marbre-calacatta-micheal-angelo",
  "marbre-calacatta-vagli",
  "marbre-green-forest",
  "marbre-jaune-de-valence",
  "marbre-jurassic",
  "marbre-laza",
  "marbre-panda",
  "marbre-rosso-levanto",
  "marbre-tabacco",
  "marbre-vert-alpin",
  "marbre-vert-antigua",
  "marbre-vert-ming",
  "marbre-volakas",
  "marbre-white-beauty",
  "granit-bleu-sodalite",
  "travertin-classique",
  "onyx-blanc-cristal",
  "onyx-mangue",
  "onyx-orange",
  "onyx-orange-rainbow",
  "onyx-vert",
  "onyx-vert-2",
  "quartzite-alpinus",
  "quartzite-alpinus-2",
  "quartzite-crystalus",
  "quartzite-taj-mahal",
];

const REFERENCE_IMAGE =
  "/configurateur/photo-bathroom/bathroom-1/bathroom-1-original.webp";

// Layer URLs — Vercel Blob. The layers live in the store under ONE
// pattern per surface:
//   layers/bathroom1/walls-{slug}.webp
//   layers/bathroom1/countertop-{slug}.webp
// Layer versions (2026-11-22): a corrected layer is published under a NEW
// path because Blob serves a 30-day cache — never overwrite a visible
// layer in place. Slugs in this map use the -v2 layers (small fine grain
// for the two Labradors, regenerated 2026-11-22); every other slug uses
// the plain path. Both layer functions consult this map first.
const BATHROOM1_LAYER_VERSIONS: Record<string, string> = {
  "granit-labrador-bleu": "-v2",
  "granit-labrador-noir-2": "-v2",
};
const wallsLayerFor = (slug: string) =>
  `${BLOB_LAYERS_BASE}/bathroom1/walls-${slug}${BATHROOM1_LAYER_VERSIONS[slug] ?? ""}.webp`;
const countertopLayerFor = (slug: string) =>
  `${BLOB_LAYERS_BASE}/bathroom1/countertop-${slug}${BATHROOM1_LAYER_VERSIONS[slug] ?? ""}.webp`;
// Cabinet layers live in Blob too (unlike bathroom 3, whose
// cabinet layers are same-origin public/ files): the bathroom-1
// cabinet layers were uploaded to layers/bathroom1/cabinet-{id}.webp.
const cabinetLayerFor = (woodId: string) =>
  `${BLOB_LAYERS_BASE}/bathroom1/cabinet-${woodId}.webp`;

const MARBLE_TYPE_ORDER: Array<Product["productType"]> = [
  "marbre",
  "granit",
  "travertin",
  "onyx",
  // Quartzite added 2026-11-22 with the 30 new stones. The picker groups
  // by this list — a type missing here is counted in "Tous" but never
  // shown in any group (the bl5814 92-vs-88 incident). No quartzite
  // slugs in this scene's list yet, so no visible change until rollout.
  "quartzite",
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

// ---------------------------------------------------------------------------
// One marble surface section: search + type chips + grouped grid +
// an add-to-quote button for the selected marble. Same shape as the
// bathroom-3 and living-room sections, one per surface.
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
// cabinet finish, not an MTC catalogue stone. Same shape as the
// bathroom-3 cabinet section.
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

function HotspotButton({
  label,
  left,
  top,
  active,
  onClick,
  displayLocale,
}: {
  label: string;
  left: string;
  top: string;
  active: boolean;
  onClick: () => void;
  displayLocale: Locale;
}) {
  // Hotspot labels (2026-11-23, user request): the name pill above
  // the dot is visible on arrival; clicking the hotspot hides ITS
  // label (only the dot stays) until the page is refreshed — the
  // hidden flag lives in component state, so a refresh (a fresh
  // mount) brings the name back.
  const [labelHidden, setLabelHidden] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        setLabelHidden(true);
        onClick();
      }}
      aria-pressed={active}
      aria-label={
        displayLocale === "fr"
          ? `Voir les options : ${label}`
          : `Show options: ${label}`
      }
      title={label}
      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-2 transition"
      style={{ left, top }}
    >
      {!labelHidden ? (
        <span
          className={`absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm ${
            active ? "bg-brand-orange" : "bg-black/55"
          }`}
        >
          {label}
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
}

export default function Bathroom1Showroom({ locale }: { locale: Locale }) {
  const t = useTranslations("configuratorBathroom1");
  const activeLocale = useLocale() as Locale;
  const displayLocale = locale ?? activeLocale;

  const marbles = useMemo(
    () =>
      BATHROOM1_SLUGS.map((slug) =>
        configuratorMarbles.find((product) => product.slug === slug),
      ).filter((product): product is Product => Boolean(product)),
    [],
  );

  const calacatta =
    marbles.find((product) => product.slug === "marbre-calacatta") ??
    marbles[0];
  const [wallsMarble, setWallsMarble] = useState<Product>(calacatta);
  const [countertopMarble, setCountertopMarble] =
    useState<Product>(calacatta);
  const [wood, setWood] = useState<BathroomWood>(BATHROOM_WOODS[0]);
  // Oval-layout port (2026-11-25, user request): one list at a time —
  // Murs et sol / Plan de travail / Meuble — like the tables and
  // kitchen scenes. No 3D model on this scene.
  type Bath1Tab = "walls" | "countertop" | "cabinet";
  const [bath1Tab, setBath1Tab] = useState<Bath1Tab>("walls");
  // Download + share (2026-11-23): the scene wrapper holds the
  // composer's canvas (download exports it, watermarked); lecture
  // mode is a shared scene opened read-only (?lecture=1).
  const sceneWrapRef = useRef<HTMLDivElement>(null);
  const [lecture, setLecture] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // Hotspots (2026-11-21, verified against the user's v2 mask):
  // walls+floor (350,400) = 21.9%/25.0% (back wall, left of the
  // shower column); countertop (1400,1000) = 87.5%/62.5% (right
  // part of the countertop, away from the sink and the jar);
  // cabinet (1000,1000) = 62.5%/62.5% (front face of the vanity,
  // clear of the sink and the shelf towels).
  // Clicking one scrolls to + highlights its panel section.
  const [activeWalls, setActiveWalls] = useState(false);
  const [activeCountertop, setActiveCountertop] = useState(false);
  const [activeCabinet, setActiveCabinet] = useState(false);
  const [highlightedWalls, setHighlightedWalls] = useState(false);
  const [highlightedCountertop, setHighlightedCountertop] = useState(false);
  const [highlightedCabinet, setHighlightedCabinet] = useState(false);
  const wallsSectionRef = useRef<HTMLDivElement>(null);
  const countertopSectionRef = useRef<HTMLDivElement>(null);
  const cabinetSectionRef = useRef<HTMLDivElement>(null);
  const highlightTimerRef = useRef<number | undefined>(undefined);

  const focusSurface = (
    sectionRef: React.RefObject<HTMLDivElement | null>,
    setActive: (value: boolean) => void,
    setHighlighted: (value: boolean) => void,
    tab: Bath1Tab,
  ) => {
    setActive(true);
    // Oval-layout port (2026-11-25): the hotspot also opens the
    // matching panel tab.
    setBath1Tab(tab);
    sectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    setHighlighted(true);
    window.clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlighted(false);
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
        `marbrerie-tunis-carthage-salle-de-bain-1-${wallsMarble.slug}.png`,
      );
    } finally {
      setDownloading(false);
    }
  };

  // Share (2026-11-23): the current choices as short query params;
  // buildShareUrl adds lecture=1 so the recipient opens it read-only.
  const shareParams: Record<string, string | undefined> = {
    murs: wallsMarble.slug,
    plan: countertopMarble.slug,
    meu: wood.id,
  };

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
              height={128}
              className="h-[110px] w-full rounded-xl object-cover shadow-md"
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
              photo is square, so it fills the 440px column exactly. */}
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
              <Bathroom1SceneComposer
                baseImage={REFERENCE_IMAGE}
                wallsLayer={wallsLayerFor(wallsMarble.slug)}
                countertopLayer={countertopLayerFor(countertopMarble.slug)}
                cabinetLayer={cabinetLayerFor(wood.id)}
                alt={t("referenceAlt")}
              />
              {!lecture ? (
              <div className="absolute inset-0 z-10" aria-hidden={false}>
                <HotspotButton
                  label={t("wallsFloorLabel")}
                  left="21.9%"
                  top="25%"
                  active={activeWalls}
                  onClick={() =>
                    focusSurface(
                      wallsSectionRef,
                      setActiveWalls,
                      setHighlightedWalls,
                      "walls",
                    )
                  }
                  displayLocale={displayLocale}
                />
                <HotspotButton
                  label={t("countertopLabel")}
                  left="87.5%"
                  top="62.5%"
                  active={activeCountertop}
                  onClick={() =>
                    focusSurface(
                      countertopSectionRef,
                      setActiveCountertop,
                      setHighlightedCountertop,
                      "countertop",
                    )
                  }
                  displayLocale={displayLocale}
                />
                <HotspotButton
                  label={t("cabinetLabel")}
                  left="62.5%"
                  top="62.5%"
                  active={activeCabinet}
                  onClick={() =>
                    focusSurface(
                      cabinetSectionRef,
                      setActiveCabinet,
                      setHighlightedCabinet,
                      "cabinet",
                    )
                  }
                  displayLocale={displayLocale}
                />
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
              a time — Murs et sol / Plan de travail / Meuble — like
              the tables and kitchen scenes. */}
          <div
            className="flex gap-5 border-b border-black/10"
            role="tablist"
            aria-label={t("title")}
          >
            {(
              [
                { id: "walls", label: t("wallsFloorLabel") },
                { id: "countertop", label: t("countertopLabel") },
                { id: "cabinet", label: t("cabinetLabel") },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={bath1Tab === tab.id}
                onClick={() => setBath1Tab(tab.id)}
                className={`-mb-px border-b-2 pb-2 font-display text-sm font-bold uppercase tracking-[0.18em] transition ${
                  bath1Tab === tab.id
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
            title={t("wallsFloorLabel")}
            note={t("wallsFloorNote")}
            marbles={marbles}
            selected={wallsMarble}
            onSelect={setWallsMarble}
            sectionRef={wallsSectionRef}
            highlighted={highlightedWalls}
            displayLocale={displayLocale}
            hidden={bath1Tab !== "walls"}
          />
          <MarbleSurfaceSection
            title={t("countertopLabel")}
            note={t("countertopNote")}
            marbles={marbles}
            selected={countertopMarble}
            onSelect={setCountertopMarble}
            sectionRef={countertopSectionRef}
            highlighted={highlightedCountertop}
            displayLocale={displayLocale}
            hidden={bath1Tab !== "countertop"}
          />
          <WoodSurfaceSection
            title={t("cabinetLabel")}
            note={t("cabinetNote")}
            selected={wood}
            onSelect={setWood}
            sectionRef={cabinetSectionRef}
            highlighted={highlightedCabinet}
            displayLocale={displayLocale}
            hidden={bath1Tab !== "cabinet"}
          />
          {/* Oval-layout port (2026-11-25): "Votre scène" — the current
              picks (or the defaults) for Murs et sol / Plan de
              travail / Meuble, always visible whatever tab is open.
              It reads the same state as the scene, so it updates
              live. */}
          <div className="rounded-2xl bg-white p-4 ring-1 ring-black/10">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-brand-dark">
              {t("yourScene")}
            </h2>
            <dl className="mt-3 space-y-2">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                  {t("wallsFloorLabel")}
                </dt>
                <dd className="text-right font-display text-sm font-bold text-brand-dark">
                  {localized(wallsMarble.name, displayLocale)}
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
