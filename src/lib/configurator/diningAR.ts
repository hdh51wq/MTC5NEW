import { TABLES_MARBLES_BLOB_BASE } from "@/lib/admin/marbles";

/**
 * Dining-table AR models — shared by the 3D viewer's AR button and
 * the /ar/[slug].usdz route that serves the .usdz inline.
 *
 * The model files are pre-generated per stone (.glb for Android Scene
 * Viewer, .usdz for iPhone AR Quick Look) and live in Blob under
 * ar/dining-table/<slug>.*. Only the first 10 Marbre stones have a
 * file. The AR model carries the TOP stone on the whole table.
 */

// The 10 dining-table stones with a pre-generated AR model, in the
// picker's order (first 10 Marbre).
export const DINING_AR_SLUGS: readonly string[] = [
  "marbre-calacatta",
  "marbre-noir-aziza",
  "marbre-gris-bardiglio",
  "marbre-azul-macaubas",
  "marbre-black-marquina",
  "marbre-blanc-de-blanc",
  "marbre-blanc-veine",
  "marbre-botticino",
  "marbre-bronze-armani",
  "marbre-crema-marfil",
];

export function diningARUrls(slug: string): { glb: string; usdz: string } {
  return {
    glb: `${TABLES_MARBLES_BLOB_BASE}/ar/dining-table/${slug}.glb`,
    usdz: `${TABLES_MARBLES_BLOB_BASE}/ar/dining-table/${slug}.usdz`,
  };
}
