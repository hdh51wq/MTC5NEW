// ---------------------------------------------------------------------------
// TEST PROTOTYPE (2026-11-15): client self-service marble adding, TABLES
// scene only. The client uploads a slab texture in /admin/marbles, the
// browser maps it onto the tabletop (see src/lib/admin/tablesMapper.ts),
// and the publish server action stores the layer + texture in the public
// Vercel Blob store `mtc5d-marbles` and updates the dynamic list JSON
// `tables-marbles.json` there. PhotoShowroom fetches that JSON for the
// tables picker and falls back to the 4 built-in heroes if the fetch
// fails, so the tables page never breaks. The kitchen is untouched.
//
// This is a prototype test, not the final production system: the mapper
// is a Roomvo-style warp (no AI key needed); production will replace it
// with AI generation for kitchen-quality layers.
// ---------------------------------------------------------------------------

import type { ProductColor } from "@/types/content";

export type TablesMarbleCategory =
  | "marbre"
  | "granit"
  | "travertin"
  | "patagonia"
  | "onyx"
  | "autre";

export type DynamicTablesMarble = {
  slug: string;
  nameFr: string;
  nameEn: string;
  /** Transparent marble layer URL (Blob for client-added, public/ for heroes). */
  layerUrl: string;
  /** Slab texture URL (Blob for client-added, public/ catalogue for heroes). */
  textureUrl: string;
  category: TablesMarbleCategory;
  /** Catalogue colour group. Optional: client-added entries (admin JSON)
      predate the colour grouping and fall back to "multicolore". */
  color?: ProductColor;
};

// Layer + AR host (2026-11-30 migration): the Vercel Blob store
// mtc5d-marbles was suspended on 2026-11-30 (Hobby advanced-ops quota
// 2.1k/2k) and every Blob URL went 403. All layers, tables-marbles.json
// and AR .glb now live on Cloudflare Pages project "mtc-layers"
// (https://mtc-layers.pages.dev), deployed with the helper in
// ~/workspace/custom-connectors/custom.cloudflare-pages/bin/pages_deploy.py.
// Pages serves Access-Control-Allow-Origin: * (via the staged _headers
// file) so cross-origin fetches and model-viewer keep working.
// DO NOT point this back at Blob without checking the store is unsuspended.
export const TABLES_MARBLES_BLOB_BASE = "https://mtc-layers.pages.dev";
export const TABLES_MARBLES_JSON_URL = `${TABLES_MARBLES_BLOB_BASE}/tables-marbles.json`;

// Base for the pre-generated marble layers: every scene's layers live
// on Pages under layers/<scene>/, e.g.
// layers/kitchen/bl5814/marble-marbre-calacatta.webp. The code builds
// layer URLs from this base + scene + slug (no manifest fetch — the
// Pages URL is deterministic).
export const BLOB_LAYERS_BASE = `${TABLES_MARBLES_BLOB_BASE}/layers`;

// Boutique product images live in their OWN Cloudflare Pages project
// (2026-12-13 split): configurator layers = mtc-layers, Boutique =
// mtc-boutique-layers. Every Pages deployment replaces the whole
// content, so sharing one project let Boutique and configurator
// deploys wipe each other out. Never deploy Boutique images to
// mtc-layers, and never deploy configurator layers to
// mtc-boutique-layers.
export const BOUTIQUE_LAYERS_BASE =
  "https://mtc-boutique-layers.pages.dev/layers";

// The 4 built-in tables heroes, as the seed for the dynamic list JSON.
// Their layers live in Blob (moved 2026-11-18, same as every other
// scene's layers); their textures stay in public/ (the catalogue
// photos). Client-added marbles live in Blob too.
export const TABLES_HERO_SEED: DynamicTablesMarble[] = [
  {
    slug: "marbre-calacatta",
    nameFr: "Calacatta",
    nameEn: "Calacatta",
    layerUrl:
      `${BLOB_LAYERS_BASE}/tables/dining/marble-marbre-calacatta.webp`,
    textureUrl: "/materiaux/marbre/marbre-calacatta.webp",
    category: "marbre",
    color: "blanc",
  },
  {
    slug: "marbre-noir-aziza",
    nameFr: "Noir Aziza",
    nameEn: "Aziza Black",
    layerUrl:
      `${BLOB_LAYERS_BASE}/tables/dining/marble-marbre-noir-aziza.webp`,
    textureUrl: "/materiaux/marbre/marbre-noir-aziza.webp",
    category: "marbre",
    color: "noir",
  },
  {
    slug: "marbre-gris-bardiglio",
    nameFr: "Gris Bardiglio",
    nameEn: "Bardiglio Grey",
    layerUrl:
      `${BLOB_LAYERS_BASE}/tables/dining/marble-marbre-gris-bardiglio.webp`,
    textureUrl: "/materiaux/marbre/marbre-gris-bardiglio.webp",
    category: "marbre",
    color: "gris",
  },
  {
    slug: "onyx-miel",
    nameFr: "Onyx Miel",
    nameEn: "Honey Onyx",
    layerUrl:
      `${BLOB_LAYERS_BASE}/tables/dining/marble-onyx-miel.webp`,
    textureUrl: "/materiaux/onyx/onyx-miel.webp",
    category: "onyx",
    color: "jaune",
  },
];
