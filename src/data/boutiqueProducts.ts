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
//
// Layer URL pattern (deterministic, Blob): BLOB_LAYERS_BASE/
// boutique/sinks/<sink>/marble-<slug>.webp for sinks,
// boutique/consoles/lagine/marble-<slug>.webp for the console,
// boutique/tables/<table>/marble-<slug>.webp for the side tables.
// ---------------------------------------------------------------------------

import { BLOB_LAYERS_BASE } from "@/lib/admin/marbles";
import type { Locale } from "@/types/content";

export type BoutiqueCategory =
  | "tables"
  | "cuisines"
  | "salles-de-bain"
  | "media-consoles"
  | "side-tables";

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
  configuratorHref: (locale: Locale) => string;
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
