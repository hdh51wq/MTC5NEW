import { TABLES_MARBLES_BLOB_BASE } from "@/lib/admin/marbles";
import type { SideTable3DId } from "@/components/configurator/SideTableShowroom";

/**
 * Side-table AR models — same pattern as the dining table
 * (@/lib/configurator/diningAR): the model files are pre-generated
 * per stone (.glb for Android Scene Viewer, .usdz for iPhone AR
 * Quick Look). The .glb lives in Blob under
 * ar/tables/<table>/<slug>.glb; the .usdz is the static file in
 * public/ar/tables/<table>/<slug>.usdz (inline, Content-Length set —
 * the v6 lesson: Blob serves .usdz as an attachment, so the camera
 * must open through model-viewer's activateAR with the static file).
 * All 8 table stones have a file for each of the 3 tables.
 */

// The 8 table stones with a pre-generated AR model, in the picker's
// order (same list as the boutique swatches).
export const TABLE_AR_SLUGS: readonly string[] = [
  "marbre-calacatta",
  "marbre-noir-portoro",
  "marbre-panda",
  "marbre-rosso-levanto",
  "marbre-calacatta-macchia-vecchia",
  "marbre-vert-alpin",
  "marbre-marron-emperador",
  "marbre-jaune-imperador",
];

/** Base size (cm) each table's AR model is generated at. */
export const TABLE_AR_BASE_SIZE: Record<SideTable3DId, { a: number; b: number }> = {
  // Herakleia: length x width (cube 45 x 40, height 55 stays).
  herakleia: { a: 45, b: 40 },
  // Knidos: diameter x diameter (round 40, height 50 stays).
  knidos: { a: 40, b: 40 },
  // Nysa: width x depth (blocks 35 x 35, height 50 stays).
  nysa: { a: 35, b: 35 },
};

export function tableARUrls(
  table: SideTable3DId,
  slug: string,
): { glb: string; usdz: string } {
  return {
    glb: `${TABLES_MARBLES_BLOB_BASE}/ar/tables/${table}/${slug}.glb`,
    usdz: `/ar/tables/${table}/${slug}.usdz`,
  };
}
