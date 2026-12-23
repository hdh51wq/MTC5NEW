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
import { configuratorMarbles } from "@/data/configuratorMarbles";
import { BLOB_LAYERS_BASE } from "@/lib/admin/marbles";
import type { Locale, Product } from "@/types/content";
import { localized } from "@/types/content";
import LivingRoomSceneComposer from "@/components/configurator/LivingRoomSceneComposer";

// ---------------------------------------------------------------------------
// Living-room 2 (2026-11-21) — the top-view living room, two surfaces.
// The photo (581x499) shows a grey L-shaped sectional sofa on a
// white marble floor. TWO surfaces:
//   - Sol: marble, the whole floor (user's v2 mask)
//   - Canapé: fabric, the sectional + throw blanket (the user's own
//     mask, 2026-12-10, from the Sofa Mask Editor; tables holed out)
// The floor takes one marble at a time (the picker); the sofa takes
// one fabric at a time (beige, blanc, écru, ivoire) or none, which
// leaves the original grey sofa. The composer draws the original
// photo, then the transparent floor layer, then the sofa layer on
// top (LivingRoomSceneComposer). No wall/floor tint controls —
// the photo is the floor only.
// The catalogue starts with the 3 heroes (Calacatta, Gris
// Bardiglio, Onyx Miel); expanding it is adding slugs to
// LIVINGROOM2_SLUGS — AND to CONFIGURATOR_MARBLE_SLUGS
// (src/data/configuratorMarbles.ts), because the picker looks
// each slug up in `configuratorMarbles`, which is built from
// that list. A slug in LIVINGROOM2_SLUGS but missing from
// CONFIGURATOR_MARBLE_SLUGS is silently dropped by the
// .filter(Boolean) below — the picker stays at 62 even though
// the scene's list has 92 (seen 2026-11-22). The picker
// already has search + type filters, like the bathroom. The photo is only 581x499 —
// it works but looks softer than the other scenes; the user was
// told and sent the corrected mask instead of a bigger photo.
// Mask + layer work lives in ~/workspace/sam-living-room-2/.
// ---------------------------------------------------------------------------

// Living-room picker, catalogue (browse) order, 2026-12-07 —
// 86 stones: 89 minus Green Guatemala (pool-wide removal ?v=189),
// Noce and Noir Portoro 2 (salon-only removals, 2026-12-10).
const LIVINGROOM2_SLUGS = [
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
  "/configurateur/photo-living-room/living-room-2/living-room-2-original.webp";

// Layer URLs — Vercel Blob. The floor layers live in the store under
// ONE pattern:
//   layers/living-room-2/marble-{slug}.webp
// A corrected layer must be published under a NEW versioned path
// (Blob serves a 30-day cache — overwriting in place would keep
// serving the old layer). Slugs listed here resolve to their -v2
// layer instead. Fix batch 1 (2026-11-22, user-approved, 7 stones —
// NOT Noir Portoro, NOT Alpinus, which keep their v1 layers):
// Calacatta Gold (continuous veins), Macchia Vecchia, Noce x2,
// Tabacco, Travertin Classique, Labrador Bleu (small grain).
const LIVINGROOM2_LAYER_VERSIONS: Record<string, string> = {
  "marbre-calacatta-gold": "-v4",
  "marbre-calacatta-macchia-vecchia": "-v5",
  "travertin-noce": "-v5",
  "marbre-tabacco": "-v5",
  "travertin-classique": "-v3",
  "granit-labrador-bleu": "-v3",
  // Fix batch 2 (2026-11-22): Labrador Noir 2, small grain.
  "granit-labrador-noir-2": "-v3",
  // Tile fix batch (2026-11-30): the floor was rendered as ONE continuous slab, so bold-veined stones read as a single giant piece of stone. These 40 stones were re-rendered as large-format 120x120 floor tiles with thin grout lines (user-approved Noir Aziza proof). The 3 stones already on -v2 move to -v3 above.
  // Middle-veins batch (2026-12-01): the 27 Marbre tile stones re-rendered with medium veins (user-approved White Beauty middle version) — 25 move to -v3, calacatta-macchia-vecchia + tabacco (already on -v3) move to -v4.
  // Onyx fine batch (2026-12-01): the 9 Onyx tile stones first re-rendered with medium veins, then one step finer (user-approved Fantastique fine version) — the fine layers are published as -v3 (the middle -v3 files were never uploaded, only staged).
  // Marbre redo batch (2026-12-01): all 27 Marbre tile stones reworked one by one with the user's feedback (vein size, continuity, block size matched to Noir Aziza; Galaxy colour fixed to light blue-white; Portoro 1 = cream-gold patches vs Portoro 2 = gold stripes) — the 22 changed stones move to -v4 (calacatta-macchia-vecchia, already -v4, to -v5); white-beauty, gioa-classique, gris-bardiglio, serpagenti, tabacco unchanged.
  "marbre-noir-aziza": "-v4",
  "marbre-black-marquina": "-v4",
  "marbre-galaxy": "-v4",
  "marbre-gioa-blanc": "-v4",
  "marbre-azul-macaubas": "-v4",
  "marbre-green-forest": "-v4",
  "marbre-jaune-sienna": "-v5",
  "marbre-jurassic": "-v7",
  "marbre-noir-portoro": "-v10", // 2026-12-19: from scratch, one block
  "marbre-noir-portoro-2": "-v4",
  "marbre-panda": "-v6",
  "onyx-orange": "-v4",
  "onyx-orange-rainbow": "-v3",
  "patagonia": "-v4",
  "granit-black-cosmic": "-v5",
  "granit-bleu-sodalite": "-v3",
  "marbre-white-beauty": "-v4",
  "onyx-fantastique": "-v4",
  "onyx-miel": "-v4",
  "granit-labrador-bleu-1": "-v3",
  "granit-orissa-bleu": "-v3",
  // Granit batch (2026-12-01): all 13 Granit reworked one by one with the user's feedback — large-format tiles with blocks the same dimension as Noir Aziza; thin veins, a lot of them, all across the blocks (Black Cosmic, Bleu Sodalite, Labrador Bleu 1, Baltic Brown, Gris Perla, Jaune Topaze, Labrador Bleu, Labrador Noir, Rosa Porrino); Orissa Bleu's blocks matched to Black Cosmic; Labrador Noir 2's veins kept like the normal. The 6 already on -v2 move to -v3 above; the 7 never tiled before move to -v2 below.
  "granit-baltic-brown": "-v4",
  "granit-black-galaxy": "-v2",
  "granit-gris-perla": "-v2",
  "granit-jaune-topaze": "-v3",
  "granit-labrador-noir": "-v2",
  "granit-noir-absolu": "-v2",
  "granit-rosa-porrino": "-v3",
  "marbre-bronze-armani": "-v4",
  "marbre-brown-forest": "-v4",
  "marbre-calacatta-vagli": "-v6",
  "marbre-dark-emperador": "-v4",
  "marbre-gioa-classique": "-v5",
  "marbre-gris-bardiglio": "-v3",
  "marbre-marron-emperador": "-v4",
  "marbre-rosso-levanto": "-v4",
  "marbre-serpagenti": "-v3",
  "marbre-statuaire": "-v4",
  "marbre-vert-alpin": "-v4",
  "marbre-vert-antigua": "-v4",
  "marbre-zebrino": "-v4",
  "onyx-bleu": "-v3",
  "onyx-mangue": "-v5",
  "onyx-vert": "-v3",
  "onyx-vert-2": "-v3",
  "onyx-vert-pakistan": "-v4",
  "quartzite-alpinus-2": "-v4",
  // Other-27 Marbre batch (2026-12-01): the remaining 27 Marbre, never tiled before, re-rendered as large-format 120x120 floor tiles with blocks the same dimension as Noir Aziza (user-approved one by one; Blanc Veiné's blocks fixed to Noir Aziza size; Rouge Alicante + Vert Ming + Vert Guatemala re-done with thin veins, a lot of them, across all blocks). 25 stones move to -v2; calacatta-gold + noce (already -v2) move to -v3 above.
  "marbre-blanc-de-blanc": "-v3",
  "marbre-blanc-veine": "-v3",
  // Salon fix batch (2026-12-10): Botticino small spots, Portoro big
  // cream-gold patches, Rouge Alicante bold veins, Tabacco one big block,
  // Black Cosmic bold gold bands, Onyx Fantastique like the texture.
  "marbre-botticino": "-v6", // 2026-12-19: zoomed out more, one block
  "marbre-calacatta": "-v4",
  "marbre-calacatta-caldia": "-v2",
  "marbre-calacatta-micheal-angelo": "-v2",
  "marbre-crema-marfil": "-v2",
  "marbre-grey-foussana": "-v2",
  "marbre-jaune-de-valence": "-v2",
  "marbre-jaune-imperador": "-v2",
  "marbre-khadel-clair": "-v2",
  "marbre-khadel-gris": "-v2",
  "marbre-khadel-gris-clair": "-v2",
  "marbre-kyknos": "-v2",
  "marbre-laza": "-v2",
  "marbre-marron-imperador-light": "-v2",
  "marbre-rose-portugal": "-v2",
  "marbre-rouge-alicante": "-v5",
  "marbre-thasos": "-v2",
  "marbre-thela-beige": "-v2",
  "marbre-thela-gris": "-v2",
  "marbre-vert-guatemala": "-v2",
  "marbre-vert-ming": "-v2",
  "marbre-volakas": "-v2",
  "onyx-blanc": "-v2",
  "onyx-blanc-cristal": "-v2",
  "onyx-rose": "-v2",
  "onyx-vert-perse": "-v3",
  "quartzite-alpinus": "-v2",
  "quartzite-crystalus": "-v3",
  "quartzite-taj-mahal": "-v2",
  "travertin-navona": "-v2",
  "travertin-navona-2": "-v2",
  "travertin-navona-resine-transparente": "-v2",
  "travertin-romain-classique-ciment": "-v2",
  "travertin-romain-classique-resine-transparente": "-v3",
};

const floorLayerFor = (slug: string) =>
  `${BLOB_LAYERS_BASE}/living-room-2/marble-${slug}${LIVINGROOM2_LAYER_VERSIONS[slug] ?? ""}.webp`;

// Sofa fabrics (2026-12-10, user's own mask): four fabric colours
// cut from AI renders with the user's mask. The swatch colour is
// the fabric's approximate colour for the picker dot. `null` is
// the original grey sofa — no layer.
type SofaFabricId = "beige" | "blanc" | "ecru" | "ivoire";
const SOFA_FABRICS: Array<{
  id: SofaFabricId;
  fr: string;
  en: string;
  swatch: string;
}> = [
  { id: "beige", fr: "Beige", en: "Beige", swatch: "#c9b18c" },
  { id: "blanc", fr: "Blanc", en: "White", swatch: "#ffffff" },
  { id: "ecru", fr: "Écru", en: "Ecru", swatch: "#d6c9a8" },
  { id: "ivoire", fr: "Ivoire", en: "Ivory", swatch: "#f5efe0" },
];
const sofaLayerFor = (fabric: SofaFabricId) =>
  `${BLOB_LAYERS_BASE}/living-room-2/sofa-${fabric}.webp`;

const MARBLE_TYPE_ORDER: Array<Product["productType"]> = [
  "marbre",
  "travertin",
  "onyx",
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

// ---------------------------------------------------------------------------
// The floor section: search + type chips + grouped grid + an
// add-to-quote button for the selected marble. Same shape as the
// bathroom's MarbleSurfaceSection, single surface.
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
}: {
  title: string;
  note: string;
  marbles: Product[];
  selected: Product;
  onSelect: (product: Product) => void;
  sectionRef: React.RefObject<HTMLDivElement | null>;
  highlighted: boolean;
  displayLocale: Locale;
}) {
  const t = useTranslations("configurator.tool");
  const [query, setQuery] = useState("");
  // Oval-layout port (2026-11-25): no "Tous" chip — the list
  // defaults to Marbre, like the tables, kitchen and bathroom
  // scenes.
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
      }`}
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
            defaults to Marbre, like the tables, kitchen and bathroom
            scenes. */}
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
           swatches across the wide panel, like the tables, kitchen
           and bathroom scenes — no group titles. Search and type
           chips above still filter the flow. */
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
// The sofa section: four fabric swatches + the original grey. Same
// round-swatch shape as the marble picker, but plain colour dots
// (fabrics, not stone textures) and no search — four options only.
// ---------------------------------------------------------------------------
function SofaSection({
  title,
  note,
  defaultLabel,
  selected,
  onSelect,
  sectionRef,
  highlighted,
  displayLocale,
}: {
  title: string;
  note: string;
  defaultLabel: string;
  selected: SofaFabricId | null;
  onSelect: (fabric: SofaFabricId | null) => void;
  sectionRef: React.RefObject<HTMLDivElement | null>;
  highlighted: boolean;
  displayLocale: Locale;
}) {
  const options: Array<{
    id: SofaFabricId | null;
    label: string;
    swatch: string;
  }> = [
    { id: null, label: defaultLabel, swatch: "#8a8a8a" },
    ...SOFA_FABRICS.map((fabric) => ({
      id: fabric.id as SofaFabricId | null,
      label: displayLocale === "fr" ? fabric.fr : fabric.en,
      swatch: fabric.swatch,
    })),
  ];
  return (
    <div
      ref={sectionRef}
      className={`rounded-2xl transition-all duration-500 ${
        highlighted ? "-m-3 bg-brand-orange/5 p-3 ring-2 ring-brand-orange" : ""
      }`}
    >
      <h2 className="font-display text-lg font-bold text-brand-dark">
        {title}
      </h2>
      <div className="mt-4 flex flex-wrap gap-2.5">
        {options.map((option) => {
          const active = option.id === selected;
          return (
            <span key={option.label} className="group relative">
              <button
                type="button"
                onClick={() => onSelect(option.id)}
                aria-pressed={active}
                aria-label={option.label}
                title={option.label}
                className={`block h-[45px] w-[45px] rounded-full transition ${
                  active
                    ? "ring-[3px] ring-black"
                    : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
                }`}
                style={{ backgroundColor: option.swatch }}
              />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-xs font-medium text-brand-dark shadow-xl ring-1 ring-black/10 group-hover:block">
                {option.label}
              </span>
            </span>
          );
        })}
      </div>
      <p className="mt-4 border-t border-black/10 pt-3">
        <span className="font-display text-lg font-bold text-brand-dark">
          {selected
            ? options.find((option) => option.id === selected)?.label
            : defaultLabel}
        </span>
      </p>
      <p className="mt-3 text-xs leading-relaxed text-brand-dark/65">
        {note}
      </p>
    </div>
  );
}

export default function LivingRoomShowroom({ locale }: { locale: Locale }) {
  const t = useTranslations("configuratorLivingRoom");
  const activeLocale = useLocale() as Locale;
  const displayLocale = locale ?? activeLocale;

  const marbles = useMemo(
    () =>
      LIVINGROOM2_SLUGS.map((slug) =>
        configuratorMarbles.find((product) => product.slug === slug),
      ).filter((product): product is Product => Boolean(product)),
    [],
  );

  const calacatta =
    marbles.find((product) => product.slug === "marbre-calacatta") ??
    marbles[0];
  const [floorMarble, setFloorMarble] = useState<Product>(calacatta);
  // Sofa fabric (2026-12-10): null = the original grey sofa (no
  // layer); a fabric id draws that fabric's layer on top.
  const [sofaFabric, setSofaFabric] = useState<SofaFabricId | null>(null);
  // Download + share (2026-11-23): the scene wrapper holds the
  // composer's canvas (download exports it, watermarked); lecture
  // mode is a shared scene opened read-only (?lecture=1).
  const sceneWrapRef = useRef<HTMLDivElement>(null);
  const [lecture, setLecture] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // Hotspots (2026-11-21 floor, verified against the user's v2 mask;
  // 2026-12-10 sofa, verified against the user's sofa mask):
  // floor (290,400) = 50%/80.2%; sofa seat centre (290,150) =
  // 50%/30%. Clicking a dot scrolls to + highlights its panel
  // section. The active/highlighted state names WHICH surface, so
  // the two dots and sections never light up together.
  const [activeSurface, setActiveSurface] = useState<
    "floor" | "sofa" | null
  >(null);
  const [highlighted, setHighlighted] = useState<"floor" | "sofa" | null>(
    null,
  );
  // Hotspot label (2026-11-23, user request): the name pill above
  // the dot is visible on arrival; clicking the hotspot hides its
  // label (only the dot stays) until the page is refreshed — the
  // hidden flag lives in component state, so a refresh (a fresh
  // mount) brings the name back. One flag per dot.
  const [labelHidden, setLabelHidden] = useState<boolean>(false);
  const [sofaLabelHidden, setSofaLabelHidden] = useState<boolean>(false);
  const floorSectionRef = useRef<HTMLDivElement>(null);
  const sofaSectionRef = useRef<HTMLDivElement>(null);
  const highlightTimerRef = useRef<number | undefined>(undefined);

  const focusFloor = () => {
    setLabelHidden(true);
    setActiveSurface("floor");
    floorSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    setHighlighted("floor");
    window.clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlighted(null);
    }, 2000);
  };

  const focusSofa = () => {
    setSofaLabelHidden(true);
    setActiveSurface("sofa");
    sofaSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    setHighlighted("sofa");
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
  // Only a marble that exists in this scene's list is applied.
  // The sofa fabric restores from ?s= (a fabric id); anything else
  // leaves the original grey sofa.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const search = readSceneSearch();
    if (isLectureSearch(search)) setLecture(true);
    const marble = search.get("m");
    if (marble) {
      const match = configuratorMarbles.find(
        (product) => product.slug === marble,
      );
      if (match) setFloorMarble(match);
    }
    const sofa = search.get("s");
    if (
      sofa === "beige" ||
      sofa === "blanc" ||
      sofa === "ecru" ||
      sofa === "ivoire"
    ) {
      setSofaFabric(sofa);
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
        `marbrerie-tunis-carthage-salon-${floorMarble.slug}.png`,
      );
    } finally {
      setDownloading(false);
    }
  };

  // Share (2026-11-23): the current floor marble as a short query
  // param; buildShareUrl adds lecture=1 so the recipient opens it
  // read-only. The sofa fabric rides along as ?s= (omitted when
  // the sofa is the original grey).
  const shareParams: Record<string, string | undefined> = {
    m: floorMarble.slug,
    s: sofaFabric ?? undefined,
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

      {/* Oval-layout port (2026-11-25, user request): narrow scene
          column + wide panel, 30px gap — like the tables,
          kitchen, bathroom and edge scenes. The scene column is
          506px (440px + 15%, user 2026-12-10). */}
      <div
        className={
          lecture
            ? "mt-5 grid items-start gap-5"
            : "mt-5 grid items-start gap-5 gap-x-[30px] lg:grid-cols-[minmax(0,506px)_minmax(0,1fr)]"
        }
      >
        <div className="lg:sticky lg:top-24">
          {/* Lecture (shared scene, 2026-12-02): the panel is gone,
              so the scene would stretch to the full container width
              and stand taller than the viewport. Cap it so it fits:
              height = viewport minus the header, title and banner
              (~18rem desktop, ~26rem on a phone where the banner
              wraps), width follows from the photo's aspect (581/499). */}
          <div
            className={`relative mx-auto w-full overflow-hidden rounded-3xl bg-[#1c1a18] shadow-xl${
              lecture
                ? " max-w-[calc((100dvh_-_18rem)_*_1.1643)] max-md:max-w-[calc((100dvh_-_26rem)_*_1.1643)]"
                : ""
            }`}
          >
            <div
              ref={sceneWrapRef}
              className="relative mx-auto aspect-[581/499] w-full transition-opacity duration-500"
            >
              <LivingRoomSceneComposer
                baseImage={REFERENCE_IMAGE}
                floorLayer={floorLayerFor(floorMarble.slug)}
                sofaLayer={sofaFabric ? sofaLayerFor(sofaFabric) : null}
                alt={t("referenceAlt")}
              />
              {!lecture ? (
              <div className="absolute inset-0 z-10" aria-hidden={false}>
                <button
                  type="button"
                  onClick={focusFloor}
                  aria-pressed={activeSurface === "floor"}
                  aria-label={
                    displayLocale === "fr"
                      ? `Voir les options : ${t("floorLabel")}`
                      : `Show options: ${t("floorLabel")}`
                  }
                  title={t("floorLabel")}
                  className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-2 transition"
                  style={{ left: "50%", top: "80.2%" }}
                >
                  {!labelHidden ? (
                    <span
                      className={`absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm ${
                        activeSurface === "floor"
                          ? "bg-brand-orange"
                          : "bg-black/55"
                      }`}
                    >
                      {t("floorLabel")}
                    </span>
                  ) : null}
                  <span className="relative flex h-[9px] w-[9px] shrink-0">
                    {activeSurface !== "floor" ? (
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                    ) : null}
                    <span
                      className={`relative inline-flex h-[9px] w-[9px] rounded-full shadow ring-1 ring-black/40 ${
                        activeSurface === "floor"
                          ? "bg-brand-orange"
                          : "bg-white"
                      }`}
                    />
                  </span>
                </button>
                {/* Sofa dot (2026-12-10, user request): same shape as
                    the floor dot, on the seat centre (290,150) =
                    50%/30%, verified white in the user's sofa mask.
                    Clicking it scrolls to + highlights the Canapé
                    section. */}
                <button
                  type="button"
                  onClick={focusSofa}
                  aria-pressed={activeSurface === "sofa"}
                  aria-label={
                    displayLocale === "fr"
                      ? `Voir les options : ${t("sofaLabel")}`
                      : `Show options: ${t("sofaLabel")}`
                  }
                  title={t("sofaLabel")}
                  className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-2 transition"
                  style={{ left: "50%", top: "30%" }}
                >
                  {!sofaLabelHidden ? (
                    <span
                      className={`absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm ${
                        activeSurface === "sofa"
                          ? "bg-brand-orange"
                          : "bg-black/55"
                      }`}
                    >
                      {t("sofaLabel")}
                    </span>
                  ) : null}
                  <span className="relative flex h-[9px] w-[9px] shrink-0">
                    {activeSurface !== "sofa" ? (
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                    ) : null}
                    <span
                      className={`relative inline-flex h-[9px] w-[9px] rounded-full shadow ring-1 ring-black/40 ${
                        activeSurface === "sofa"
                          ? "bg-brand-orange"
                          : "bg-white"
                      }`}
                    />
                  </span>
                </button>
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
          {/* Sol + Canapé stacked (2026-12-10, user request — the
              side-by-side layout from ?v=191 was reverted): the
              Canapé section sits under the Sol picker. */}
          <MarbleSurfaceSection
            title={t("floorLabel")}
            note={t("floorNote")}
            marbles={marbles}
            selected={floorMarble}
            onSelect={setFloorMarble}
            sectionRef={floorSectionRef}
            highlighted={highlighted === "floor"}
            displayLocale={displayLocale}
          />
          {/* Canapé (2026-12-10): four fabrics + the original grey,
              from the user's own mask. */}
          <SofaSection
            title={t("sofaLabel")}
            note={t("sofaNote")}
            defaultLabel={t("sofaDefault")}
            selected={sofaFabric}
            onSelect={setSofaFabric}
            sectionRef={sofaSectionRef}
            highlighted={highlighted === "sofa"}
            displayLocale={displayLocale}
          />
          {/* Oval-layout port (2026-11-25): "Votre scène" — the
              current pick (or the default) for the floor. It reads
              the same state as the scene, so it updates live. */}
          <div className="rounded-2xl bg-white p-4 ring-1 ring-black/10">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-brand-dark">
              {t("yourScene")}
            </h2>
            <dl className="mt-3 space-y-2">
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
                  {t("sofaLabel")}
                </dt>
                <dd className="text-right font-display text-sm font-bold text-brand-dark">
                  {sofaFabric
                    ? displayLocale === "fr"
                      ? SOFA_FABRICS.find((f) => f.id === sofaFabric)?.fr
                      : SOFA_FABRICS.find((f) => f.id === sofaFabric)?.en
                    : t("sofaDefault")}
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
