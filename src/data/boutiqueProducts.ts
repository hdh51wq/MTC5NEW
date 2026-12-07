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
//
// Layer URL pattern (deterministic, Blob): BLOB_LAYERS_BASE/
// boutique/sinks/<sink>/marble-<slug>.webp for sinks,
// boutique/consoles/lagine/marble-<slug>.webp for the console,
// boutique/tables/<table>/marble-<slug>.webp for the side tables,
// boutique/coffee-tables/gordion/marble-<slug>.webp for Gordion.
// ---------------------------------------------------------------------------

import { BLOB_LAYERS_BASE } from "@/lib/admin/marbles";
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
}

export const BOUTIQUE_PRODUCTS: BoutiqueProduct[] = [
  {
    id: "vasque-lystra",
    category: "salles-de-bain",
    nameFr: "Vasque Lystra",
    nameEn: "Lystra vessel sink",
    baseImage: "/boutique/sinks/lystra-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/sinks/lystra/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-vasque-lystra`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "meuble-vasque-simena",
    category: "salles-de-bain",
    nameFr: "Meuble vasque Simena",
    nameEn: "Simena vanity unit",
    baseImage: "/boutique/sinks/simena-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/sinks/simena/marble-${slug}.webp`,
    configuratorHref: (locale) =>
      `/${locale}/configurateur-meuble-vasque-simena`,
    defaultSlug: "marbre-calacatta",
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
      `${BLOB_LAYERS_BASE}/boutique/sinks/kyme/v2/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-vasque-kyme`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "console-lagine",
    category: "media-consoles",
    nameFr: "Console média Lagine",
    nameEn: "Lagine media console",
    baseImage: "/boutique/consoles/lagine-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/consoles/lagine/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-console-lagine`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "table-herakleia",
    category: "side-tables",
    nameFr: "Table d'appoint Herakleia",
    nameEn: "Herakleia side table",
    baseImage: "/boutique/tables/herakleia-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/tables/herakleia/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-herakleia`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "table-knidos",
    category: "side-tables",
    nameFr: "Table d'appoint Knidos",
    nameEn: "Knidos side table",
    baseImage: "/boutique/tables/knidos-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/tables/knidos/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-knidos`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "table-nysa",
    category: "side-tables",
    nameFr: "Table d'appoint Nysa",
    nameEn: "Nysa side table",
    baseImage: "/boutique/tables/nysa-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/tables/nysa/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-nysa`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "table-gordion",
    category: "coffee-tables",
    nameFr: "Table basse Gordion",
    nameEn: "Gordion Coffee Table",
    baseImage: "/boutique/coffee-tables/gordion-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/coffee-tables/gordion/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-gordion`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "table-kibyra",
    category: "coffee-tables",
    nameFr: "Table basse Kibyra",
    nameEn: "Kibyra Coffee Table",
    baseImage: "/boutique/coffee-tables/kibyra-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/coffee-tables/kibyra/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-kibyra`,
    defaultSlug: "marbre-rosso-levanto",
  },
  {
    id: "table-nicaea",
    category: "coffee-tables",
    nameFr: "Table basse Nicaea",
    nameEn: "Nicaea Coffee Table",
    baseImage: "/boutique/coffee-tables/nicaea-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/coffee-tables/nicaea/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-nicaea`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "table-perge",
    category: "dining-tables",
    nameFr: "Table à manger Perge",
    nameEn: "Perge Dining Table",
    baseImage: "/boutique/dining-tables/perge-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/dining-tables/perge/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-perge`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "table-assos",
    category: "coffee-tables",
    nameFr: "Table basse Assos",
    nameEn: "Assos Coffee Table",
    baseImage: "/boutique/coffee-tables/assos-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/coffee-tables/assos/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-assos`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "table-parion",
    category: "coffee-tables",
    nameFr: "Table basse Parion",
    nameEn: "Parion Coffee Table",
    baseImage: "/boutique/coffee-tables/parion-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/coffee-tables/parion/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-parion`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "table-limyra",
    category: "dining-tables",
    nameFr: "Table à manger Limyra",
    nameEn: "Limyra Dining Table",
    baseImage: "/boutique/dining-tables/limyra-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/dining-tables/limyra/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-limyra`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "table-priene",
    category: "dining-tables",
    nameFr: "Table à manger Priene",
    nameEn: "Priene Dining Table",
    baseImage: "/boutique/dining-tables/priene-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/dining-tables/priene/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-priene`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "table-laodicea",
    category: "dining-tables",
    nameFr: "Table à manger Laodicea",
    nameEn: "Laodicea Dining Table",
    baseImage: "/boutique/dining-tables/laodicea-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/dining-tables/laodicea/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-table-laodicea`,
    defaultSlug: "marbre-rosso-levanto",
  },
  {
    id: "console-xanthos",
    category: "consoles",
    nameFr: "Console Xanthos",
    nameEn: "Xanthos Console",
    baseImage: "/boutique/consoles/xanthos-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/consoles/xanthos/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-console-xanthos`,
    defaultSlug: "marbre-rosso-levanto",
  },
  {
    id: "console-miletus",
    category: "consoles",
    nameFr: "Console Miletus",
    nameEn: "Miletus Console",
    baseImage: "/boutique/consoles/miletus-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/consoles/miletus/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-console-miletus`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "console-patara",
    category: "consoles",
    nameFr: "Console Patara",
    nameEn: "Patara Console",
    baseImage: "/boutique/consoles/patara-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/consoles/patara/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-console-patara`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "console-aigai",
    category: "consoles",
    nameFr: "Console Aigai",
    nameEn: "Aigai Console",
    baseImage: "/boutique/consoles/aigai-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/consoles/aigai/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-console-aigai`,
    defaultSlug: "marbre-rosso-levanto",
  },
  {
    id: "desk-selge",
    category: "desks",
    nameFr: "Bureau Selge",
    nameEn: "Selge Desk",
    baseImage: "/boutique/desks/selge-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/desks/selge/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-bureau-selge`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "bathtub-ephesus",
    category: "bathtubs",
    nameFr: "Baignoire Ephesus",
    nameEn: "Ephesus Bathtub",
    baseImage: "/boutique/bathtubs/ephesus-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/bathtubs/ephesus/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-baignoire-ephesus`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "bathtub-melitene",
    category: "bathtubs",
    nameFr: "Baignoire Melitene",
    nameEn: "Melitene Bathtub",
    baseImage: "/boutique/bathtubs/melitene-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/bathtubs/melitene/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-baignoire-melitene`,
    defaultSlug: "marbre-calacatta",
  },
  {
    id: "bathtub-sinope",
    category: "bathtubs",
    nameFr: "Baignoire Sinope",
    nameEn: "Sinope Bathtub",
    baseImage: "/boutique/bathtubs/sinope-original.webp",
    layerUrl: (slug) =>
      `${BLOB_LAYERS_BASE}/boutique/bathtubs/sinope/marble-${slug}.webp`,
    configuratorHref: (locale) => `/${locale}/configurateur-baignoire-sinope`,
    defaultSlug: "marbre-calacatta",
  },
];

// The stone swatches shown under each card — the same 8 stones each
// sink was rendered in (the full 92 live in the configurator the card
// links to).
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
