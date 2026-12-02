import { TABLES_MARBLES_BLOB_BASE } from "@/lib/admin/marbles";
import type { SinkId } from "@/components/configurator/SinkShowroom";

/**
 * Sink AR models — same pattern as the dining table
 * (@/lib/configurator/diningAR): the model files are pre-generated
 * per stone (.glb for Android Scene Viewer, .usdz for iPhone AR
 * Quick Look). The .glb lives in Blob under
 * ar/sinks/<sink>/<slug>.glb; the .usdz is the static file in
 * public/ar/sinks/<sink>/<slug>.usdz (inline, Content-Length set —
 * the v6 lesson: Blob serves .usdz as an attachment, so the camera
 * must open through model-viewer's activateAR with the static file).
 * All 8 sink stones have a file for each of the 3 sinks.
 */

// The 8 sink stones with a pre-generated AR model, in the picker's
// order (same list as the boutique swatches).
export const SINK_AR_SLUGS: readonly string[] = [
  "marbre-calacatta",
  "marbre-noir-portoro",
  "marbre-panda",
  "marbre-rosso-levanto",
  "marbre-calacatta-macchia-vecchia",
  "marbre-vert-alpin",
  "marbre-marron-emperador",
  "marbre-jaune-imperador",
];

/** Base size (cm) each sink's AR model is generated at. */
export const SINK_AR_BASE_SIZE: Record<SinkId, { a: number; b: number }> = {
  // Lystra: length x width (oval 65 x 45, height 13 stays).
  lystra: { a: 65, b: 45 },
  // Kyme: diameter x diameter (round 45, height 15 stays).
  kyme: { a: 45, b: 45 },
  // Simena: width x depth (vanity 90 x 45, height 90 stays).
  simena: { a: 90, b: 45 },
};

export function sinkARUrls(
  sink: SinkId,
  slug: string,
): { glb: string; usdz: string } {
  return {
    glb: `${TABLES_MARBLES_BLOB_BASE}/ar/sinks/${sink}/${slug}.glb`,
    usdz: `/ar/sinks/${sink}/${slug}.usdz`,
  };
}
