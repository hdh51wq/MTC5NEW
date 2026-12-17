// ---------------------------------------------------------------------------
// Boutique (2026-11-26, sinks 2026-11-29): Dlastone-style shop page.
// Finished stone pieces (not the raw stone catalogue — that is
// "Notre Collection"). Each product is a configurator piece: the card
// shows the piece's photo with the selected stone composited over it,
// using the same Blob marble layers the configurator uses. Clicking a
// stone swatch re-composites the photo.
//
// Since 2026-11-29 the boutique holds the 3 sinks only (Lystra, Kyme,
// Simena — the user's own photos, AI-swapped into 8 marbles each).
// The 4 old products (dining table, oval table, kitchen island, vanity)
// were removed at the user's request.
// Since 2026-11-30 it also holds the Lagine media console (user's
// own photo, AI-swapped into the same 8 marbles) — category
// "media-consoles", the first non-bathroom piece.
// Since 2026-11-30 it also holds the 3 side tables (Herakleia,
// Knidos, Nysa — the user's own photos, AI-swapped into the same
// 8 marbles) — category "side-tables".
// Since 2026-12-06 it also holds the Gordion coffee table (user's
// own photo + mask, AI-swapped into the same 8 marbles) — category
// "coffee-tables". BOUTIQUE ONLY for now (user 2026-12-06): no
// configurator page — that comes later with the 3D model.
// Since 2026-12-06 it also holds the 4 dining tables (Perge, Limyra,
// Priene, Laodicea — the user's own photos + masks, AI-swapped into
// the same 8 marbles) — category "dining-tables". BOUTIQUE ONLY for
// now (user 2026-12-06): no configurator page, no 3D model yet.
// Since 2026-12-06 it also holds the 4 consoles (Xanthos, Miletus,
// Patara, Aigai — the user's own photos + masks, AI-swapped into
// the same 8 marbles) — category "consoles". BOUTIQUE ONLY for
// now (user 2026-12-06): no configurator page, no 3D model yet.
// Since 2026-12-06 it also holds the 3 bathtubs (Sinope, Ephesus,
// Melitene — the user's own photos + masks, AI-swapped into the
// same 8 marbles) — category "bathtubs". BOUTIQUE ONLY for now
// (user 2026-12-06): no configurator page, no 3D model yet.
// Since 2026-12-06 it also holds the Selge desk (user's own photo
// + mask, AI-swapped into the same 8 marbles) — category "desks".
// BOUTIQUE ONLY for now (user 2026-12-06): no configurator page,
// no 3D model yet.
// Since 2026-12-10 the Boutique offers all 91 stones per card
// wherever the images exist: the 7 products audited with 91 layers
// on 2026-12-10 (Lystra, Simena, Lagine, Herakleia, Knidos, Nysa,
// Gordion) plus the 10 products re-rendered by AI on 2026-12-10
// (Aigai, Assos, Claros, Ephesus, Kibyra, Laodicea, Limyra,
// Melitene, Miletus, Smyrna) plus the 8 more re-rendered by AI on
// 2026-12-10 (Nicaea, Parion, Patara, Perge, Priene, Selge, Sinope,
// Xanthos) plus Kyme, re-rendered by AI on 2026-12-10 from its
// sunny-beige new-background photo (no new dossier needed — the
// DLA set already held it) — all 26 products now with 91.
// The AI versions are FULL PHOTOS, not transparent layers: the card
// draws the selected photo opaquely over the base, so picking a
// stone swaps the whole image (user's choice, 2026-12-10).
// Since 2026-12-10 it also holds the Smyrna and Claros side tables
// as NEW products (user 2026-12-10) — category "side-tables", with
// their own photo-only configurator pages (91 stones) since the
// same day. Their base photo is the AI version in their original
// stone (Travertin Classique for Smyrna, Rosso Levanto for Claros)
// served from the layers host, since no local original photo
// exists in the repo for them.
//
// Layer URL pattern (deterministic): BOUTIQUE_LAYERS_BASE/
// boutique/sinks/<sink>/marble-<slug>.webp for sinks,
// boutique/consoles/lagine/marble-<slug>.webp for the console,
// boutique/tables/<table>/marble-<slug>.webp for the side tables,
// boutique/coffee-tables/gordion/marble-<slug>.webp for Gordion.
// ---------------------------------------------------------------------------

import { BOUTIQUE_LAYERS_BASE } from "@/lib/admin/marbles";
import {
  BOUTIQUE_EXCLUDED_SLUGS,
  boutiqueStoneSlugs,
  CONFIGURATOR_MARBLE_SLUGS,
  configuratorMarbles,
  isInReducedPool,
} from "@/data/configuratorMarbles";
import type { Locale } from "@/types/content";

export type BoutiqueCategory =
  | "tables"
  | "cuisines"
  | "salles-de-bain"
  | "media-consoles"
  | "consoles"
  | "side-tables"
  | "coffee-tables"
  | "dining-tables"
  | "bathtubs"
  | "desks";

export interface BoutiqueProduct {
  id: string;
  /** Category key (for the filter bar). */
  category: BoutiqueCategory;
  nameFr: string;
  nameEn: string;
  /** The original photo (the base — never changes). */
  baseImage: string;
  /** Marble layer URL for a stone slug (transparent, composited over base). */
  layerUrl: (slug: string) => string;
  /** Link to the piece's configurator (stone pre-selected via the picker). */
  configuratorHref?: (locale: Locale) => string;
  /** Default stone shown on the card. */
  defaultSlug: string;
  /** Stones offered on this card — 8, or all 92 where images exist. */
  stoneSlugs: readonly string[];
}

// The stone swatches shown under each card.
// 2026-12-10: all 26 products offer all 91 stones — the 7 audited with
// 92 layers (Lystra, Simena, Lagine, Herakleia, Knidos, Nysa,
// Gordion) plus the 19 AI re-renders (Aigai, Assos, Claros, Ephesus,
// Kibyra, Laodicea, Limyra, Melitene, Miletus, Smyrna, Nicaea,
// Parion, Patara, Perge, Priene, Selge, Sinope, Xanthos, Kyme), all live on
// mtc-boutique-layers.pages.dev (own storage since 2026-12-13). A
// product shows only stones that really exist as an image — adding
// a slug with no image would fall back to the bare photo, so
// stoneSlugs must match what is live.
// 2026-12-12: Lystra, Kyme, Gordion, Nicaea, Ephesus, Melitene and
// Sinope cards use the reduced 49-stone pool, matching their
// configurators (BOUTIQUE_REDUCED_SLUGS below).
export const BOUTIQUE_SWATCH_SLUGS = [
  "marbre-calacatta",
  "marbre-noir-portoro",
  "marbre-panda",
  "marbre-rosso-levanto",
  "marbre-calacatta-macchia-vecchia",
  "marbre-vert-alpin",
  "marbre-marron-emperador",
  "marbre-jaune-imperador",
] as const;

/** All 91 catalogue stones, in catalogue order. */
export const BOUTIQUE_FULL_SLUGS = CONFIGURATOR_MARBLE_SLUGS.filter(
  (slug) => !BOUTIQUE_EXCLUDED_SLUGS.has(slug),
);

/**
 * The reduced 49-stone pool (Marbre minus eleven + Travertin) for
 * Lystra, Kyme, Gordion, Nicaea, Ephesus, Melitene and Sinope — the
 * cards match their configurators (user 2026-12-10 / 2026-12-12).
 */
export const BOUTIQUE_REDUCED_SLUGS: readonly string[] =
  configuratorMarbles.filter(isInReducedPool).map((marble) => marble.slug);

export const BOUTIQUE_PRODUCTS: BoutiqueProduct[] = [
  {
    id: "vasque-lystra",
    category: "salles-de-bain",
    nameFr: "Vasque Lystra",
    nameEn: "Lystra vessel sink",
    baseImage: "/boutique/sinks/lystra-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/sinks/lystra/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-vasque-lystra`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: boutiqueStoneSlugs("vasque-lystra", BOUTIQUE_REDUCED_SLUGS),
  },
  {
    id: "meuble-vasque-simena",
    category: "salles-de-bain",
    nameFr: "Meuble vasque Simena",
    nameEn: "Simena vanity unit",
    baseImage: "/boutique/sinks/simena-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/sinks/simena/marble-${slug}.webp`,
    configuratorHref: (locale) =>
      `/${locale}/configurateur-meuble-vasque-simena`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: boutiqueStoneSlugs("meuble-vasque-simena", BOUTIQUE_FULL_SLUGS),
  },
  {
    id: "vasque-kyme",
    category: "salles-de-bain",
    nameFr: "Vasque Kyme",
    nameEn: "Kyme vessel sink",
    baseImage: "/boutique/sinks/kyme-original.webp",
    // v2 layers (2026-11-30): re-extracted with the user's corrected
    // mask v2 — the old mask missed the rim's top face.
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/sinks/kyme/v2/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-vasque-kyme`,
    defaultSlug: "marbre-calacatta-caldia",
    stoneSlugs: boutiqueStoneSlugs("vasque-kyme", BOUTIQUE_REDUCED_SLUGS),
  },
  {
    id: "console-lagine",
    category: "media-consoles",
    nameFr: "Console média Lagine",
    nameEn: "Lagine media console",
    baseImage: "/boutique/consoles/lagine-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/consoles/lagine/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-console-lagine`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: boutiqueStoneSlugs("console-lagine", BOUTIQUE_FULL_SLUGS),
  },
  {
    id: "table-herakleia",
    category: "side-tables",
    nameFr: "Table d'appoint Herakleia",
    nameEn: "Herakleia side table",
    baseImage: "/boutique/tables/herakleia-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/tables/herakleia/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-herakleia`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: boutiqueStoneSlugs("table-herakleia", BOUTIQUE_FULL_SLUGS),
  },
  {
    id: "table-knidos",
    category: "side-tables",
    nameFr: "Table d'appoint Knidos",
    nameEn: "Knidos side table",
    baseImage: "/boutique/tables/knidos-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/tables/knidos/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-knidos`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: boutiqueStoneSlugs("table-knidos", BOUTIQUE_FULL_SLUGS),
  },
  {
    id: "table-nysa",
    category: "side-tables",
    nameFr: "Table d'appoint Nysa",
    nameEn: "Nysa side table",
    baseImage: "/boutique/tables/nysa-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/tables/nysa/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-nysa`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: boutiqueStoneSlugs("table-nysa", BOUTIQUE_FULL_SLUGS),
  },
  {
    id: "table-gordion",
    category: "coffee-tables",
    nameFr: "Table basse Gordion",
    nameEn: "Gordion Coffee Table",
    baseImage: "/boutique/coffee-tables/gordion-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/coffee-tables/gordion/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-gordion`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: BOUTIQUE_REDUCED_SLUGS,
  },
  {
    id: "table-kibyra",
    category: "coffee-tables",
    nameFr: "Table basse Kibyra",
    nameEn: "Kibyra Coffee Table",
    baseImage: "/boutique/coffee-tables/kibyra-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/coffee-tables/kibyra/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-kibyra`,
    defaultSlug: "marbre-rosso-levanto",
    stoneSlugs: boutiqueStoneSlugs("table-kibyra", BOUTIQUE_FULL_SLUGS),
  },
  {
    id: "table-nicaea",
    category: "coffee-tables",
    nameFr: "Table basse Nicaea",
    nameEn: "Nicaea Coffee Table",
    baseImage: "/boutique/coffee-tables/nicaea-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/coffee-tables/nicaea/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-nicaea`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: BOUTIQUE_REDUCED_SLUGS,
  },
  {
    id: "table-perge",
    category: "dining-tables",
    nameFr: "Table à manger Perge",
    nameEn: "Perge Dining Table",
    baseImage: "/boutique/dining-tables/perge-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/dining-tables/perge/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-perge`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: BOUTIQUE_FULL_SLUGS,
  },
  {
    id: "table-assos",
    category: "coffee-tables",
    nameFr: "Table basse Assos",
    nameEn: "Assos Coffee Table",
    baseImage: "/boutique/coffee-tables/assos-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/coffee-tables/assos/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-assos`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: BOUTIQUE_FULL_SLUGS,
  },
  {
    id: "table-parion",
    category: "coffee-tables",
    nameFr: "Table basse Parion",
    nameEn: "Parion Coffee Table",
    baseImage: "/boutique/coffee-tables/parion-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/coffee-tables/parion/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-parion`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: BOUTIQUE_FULL_SLUGS,
  },
  {
    id: "table-limyra",
    category: "dining-tables",
    nameFr: "Table à manger Limyra",
    nameEn: "Limyra Dining Table",
    baseImage: "/boutique/dining-tables/limyra-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/dining-tables/limyra/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-limyra`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: BOUTIQUE_FULL_SLUGS,
  },
  {
    id: "table-priene",
    category: "dining-tables",
    nameFr: "Table à manger Priene",
    nameEn: "Priene Dining Table",
    baseImage: "/boutique/dining-tables/priene-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/dining-tables/priene/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-priene`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: BOUTIQUE_FULL_SLUGS,
  },
  {
    id: "table-laodicea",
    category: "dining-tables",
    nameFr: "Table à manger Laodicea",
    nameEn: "Laodicea Dining Table",
    baseImage: "/boutique/dining-tables/laodicea-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/dining-tables/laodicea/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-laodicea`,
    defaultSlug: "marbre-rosso-levanto",
    stoneSlugs: BOUTIQUE_FULL_SLUGS,
  },
  {
    id: "console-xanthos",
    category: "consoles",
    nameFr: "Console Xanthos",
    nameEn: "Xanthos Console",
    baseImage: "/boutique/consoles/xanthos-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/consoles/xanthos/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-console-xanthos`,
    defaultSlug: "marbre-rosso-levanto",
    stoneSlugs: BOUTIQUE_FULL_SLUGS,
  },
  {
    id: "console-miletus",
    category: "consoles",
    nameFr: "Console Miletus",
    nameEn: "Miletus Console",
    baseImage: "/boutique/consoles/miletus-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/consoles/miletus/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-console-miletus`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: BOUTIQUE_FULL_SLUGS,
  },
  {
    id: "console-patara",
    category: "consoles",
    nameFr: "Console Patara",
    nameEn: "Patara Console",
    baseImage: "/boutique/consoles/patara-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/consoles/patara/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-console-patara`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: BOUTIQUE_FULL_SLUGS,
  },
  {
    id: "console-aigai",
    category: "consoles",
    nameFr: "Console Aigai",
    nameEn: "Aigai Console",
    baseImage: "/boutique/consoles/aigai-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/consoles/aigai/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-console-aigai`,
    defaultSlug: "marbre-rosso-levanto",
    stoneSlugs: BOUTIQUE_FULL_SLUGS,
  },
  {
    id: "desk-selge",
    category: "desks",
    nameFr: "Bureau Selge",
    nameEn: "Selge Desk",
    baseImage: "/boutique/desks/selge-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/desks/selge/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-bureau-selge`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: BOUTIQUE_FULL_SLUGS,
  },
  {
    id: "bathtub-ephesus",
    category: "bathtubs",
    nameFr: "Baignoire Ephesus",
    nameEn: "Ephesus Bathtub",
    baseImage: "/boutique/bathtubs/ephesus-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/bathtubs/ephesus/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-baignoire-ephesus`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: BOUTIQUE_REDUCED_SLUGS,
  },
  {
    id: "bathtub-melitene",
    category: "bathtubs",
    nameFr: "Baignoire Melitene",
    nameEn: "Melitene Bathtub",
    baseImage: "/boutique/bathtubs/melitene-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/bathtubs/melitene/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-baignoire-melitene`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: BOUTIQUE_REDUCED_SLUGS,
  },
  {
    id: "bathtub-sinope",
    category: "bathtubs",
    nameFr: "Baignoire Sinope",
    nameEn: "Sinope Bathtub",
    baseImage: "/boutique/bathtubs/sinope-original.webp",
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/bathtubs/sinope/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-baignoire-sinope`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: BOUTIQUE_REDUCED_SLUGS,
  },
  {
    id: "table-smyrna",
    category: "side-tables",
    nameFr: "Table d'appoint Smyrna",
    nameEn: "Smyrna side table",
    // New product (2026-12-10); configurator page added the same
    // day (photo-only, 91 stones). No local original photo in the
    // repo: the base is the AI version in its original stone
    // (Light Travertine).
    baseImage: `${BOUTIQUE_LAYERS_BASE}/boutique/tables/smyrna/marble-travertin-classique.webp`,
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/tables/smyrna/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-smyrna`,
    defaultSlug: "marbre-calacatta",
    stoneSlugs: BOUTIQUE_FULL_SLUGS,
  },
  {
    id: "table-claros",
    category: "side-tables",
    nameFr: "Table d'appoint Claros",
    nameEn: "Claros side table",
    // New product (2026-12-10); configurator page added the same
    // day (photo-only, 91 stones). No local original photo in the
    // repo: the base is the AI version in its original stone
    // (Rosso Levanto).
    // 2026-12-10: base path fixed — the file is
    // marble-marbre-rosso-levanto.webp (the unprefixed name 404s).
    baseImage: `${BOUTIQUE_LAYERS_BASE}/boutique/tables/claros/marble-marbre-rosso-levanto.webp`,
    layerUrl: (slug) =>
      `${BOUTIQUE_LAYERS_BASE}/boutique/tables/claros/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-claros`,
    defaultSlug: "marbre-rosso-levanto",
    stoneSlugs: BOUTIQUE_FULL_SLUGS,
  },
];
