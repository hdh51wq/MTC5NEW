import { TABLES_MARBLES_BLOB_BASE } from "@/lib/admin/marbles";

/**
 * Console AR models — same pattern as the sinks
 * (@/lib/configurator/sinkAR) and the dining table
 * (@/lib/configurator/diningAR): the model files are pre-generated
 * per stone (.glb for Android Scene Viewer, .usdz for iPhone AR
 * Quick Look). The .glb lives in Blob under
 * ar/consoles/lagine/<slug>.glb; the .usdz is the static file in
 * public/ar/consoles/lagine/<slug>.usdz (inline, Content-Length
 * set — the v6 lesson: Blob serves .usdz as an attachment, so the
 * camera must open through model-viewer's activateAR with the
 * static file). All 8 console stones have a file.
 */

// The 8 console stones with a pre-generated AR model, in the
// picker's order (same list as the boutique swatches).
export const CONSOLE_AR_SLUGS: readonly string[] = [
  "marbre-calacatta",
  "marbre-noir-portoro",
  "marbre-panda",
  "marbre-rosso-levanto",
  "marbre-calacatta-macchia-vecchia",
  "marbre-vert-alpin",
  "marbre-marron-emperador",
  "marbre-jaune-imperador",
];

/** Base size (cm) the console's AR model is generated at. */
// Lagine: width x depth (180 x 40, height 50 stays).
export const CONSOLE_AR_BASE_SIZE: { a: number; b: number } = {
  a: 180,
  b: 40,
};

export function consoleARUrls(slug: string): { glb: string; usdz: string } {
  return {
    glb: `${TABLES_MARBLES_BLOB_BASE}/ar/consoles/lagine/${slug}.glb`,
    usdz: `/ar/consoles/lagine/${slug}.usdz`,
  };
}
