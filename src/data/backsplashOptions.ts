// ---------------------------------------------------------------------------
// Kitchen backsplash options (2026-11-21): the 46 backsplash patterns from
// the MSI visualizer list (inspiration/pattern reference — MSI's own
// products, not MTC's catalogue). Each option is one flat AI swatch,
// perspective-warped + relit onto the three kitchen scenes with the
// user's own backsplash masks (magenta, v3/v2 editors) — see
// ~/workspace/sam-kitchen-new-scenes/warp_all_backsplashes.py.
//
// Layers live on Pages (ex-Blob, migrated 2026-11-30) under
// layers/kitchen/<scene>/backsplash-<id>.webp (one per option per
// scene, ~21 KB avg) and the picker thumbnails under
// layers/kitchen/backsplash-thumbs/<id>.webp (240x240, from the
// swatches). The names are the MSI pattern names, kept as-is in both
// locales (proper nouns, like a product name). White scene v2
// (2026-11-30): the yellow wall band became the backsplash area, so
// the white layers were re-warped onto it under
// layers/kitchen/white/v2/ — never overwrite a visible layer in place.
// ---------------------------------------------------------------------------

import { BLOB_LAYERS_BASE } from "@/lib/admin/marbles";
import type { LocalizedText } from "@/types/content";

export type KitchenBacksplashScene = "bl5814" | "white" | "wood";

export interface BacksplashOption {
  id: string;
  name: LocalizedText;
}

const n = (name: string): LocalizedText => ({ fr: name, en: name });

export const BACKSPLASH_OPTIONS: BacksplashOption[] = [
  { id: "01-angora-framework-subway", name: n("Angora Framework Subway Polished") },
  { id: "02-angora-herringbone", name: n("Angora Herringbone Polished") },
  { id: "03-antique-white-arabesque", name: n("Antique White Arabesque 8mm") },
  { id: "04-arabescato-hexagon", name: n("Arabescato Carrara 1\" Hexagon Honed in 12x12 Mesh") },
  { id: "05-arabescato-herringbone", name: n("Arabescato Carrara Herringbone Pattern Honed in a Mesh") },
  { id: "06-azul-scallop", name: n("Azul Scallop 8mm") },
  { id: "07-bianco-dolomite-hexagon", name: n("Bianco Dolomite 2\" Hexagon Polished") },
  { id: "08-bianco-dolomite-dotty", name: n("Bianco Dolomite Dotty Polished") },
  { id: "09-bianco-dolomite-geometrica", name: n("Bianco Dolomite Geometrica Polished") },
  { id: "10-bianco-dolomite-lynx", name: n("Bianco Dolomite Lynx Polished") },
  { id: "11-bianco-dolomite-pinwheel", name: n("Bianco Dolomite Pinwheel Polished") },
  { id: "12-calacatta-blanco-scallop", name: n("Calacatta Blanco Scallop Polished") },
  { id: "13-calacatta-cressa-hexagon", name: n("Calacatta Cressa 2\" Hexagon Honed") },
  { id: "14-carrara-herringbone", name: n("Carrara White 1x3 Herringbone Polished") },
  { id: "15-carrara-hexagon", name: n("Carrara White 2\" Hexagon Polished") },
  { id: "16-carrara-basketweave", name: n("Carrara White Basketweave Pattern Honed") },
  { id: "17-champagne-bevel-subway", name: n("Champagne Bevel Subway Tile 2x6") },
  { id: "18-dove-gray-arabesque", name: n("Dove Gray Arabesque 8mm") },
  { id: "19-driftwood-hexagon", name: n("Driftwood Hexagon 6mm") },
  { id: "20-georama-grigio", name: n("Georama Grigio Polished") },
  { id: "21-georama-nero", name: n("Georama Nero Polished") },
  { id: "22-henley-hexagon", name: n("Henley 2\" Hexagon Multi Finish") },
  { id: "23-honeycomb-hexagon", name: n("Honey Comb 2\" Hexagon Multi Finish") },
  { id: "24-ice-bevel-herringbone", name: n("Ice Bevel Herringbone 8mm") },
  { id: "25-la-fleur", name: n("La Fleur") },
  { id: "26-marbella-lynx", name: n("Marbella Lynx Polished") },
  { id: "27-metallic-gray-bevel-subway", name: n("Metallic Gray Bevel Subway Tile") },
  { id: "28-mix-marble-pebbles", name: n("Mix Marble Pebbles Tumbled 10mm") },
  { id: "29-mix-river-pebbles", name: n("Mix River Pebbles Pattern 10mm") },
  { id: "30-night-sky-interlocking", name: n("Night Sky Interlocking 8mm") },
  { id: "31-oyster-gray-subway", name: n("Oyster Gray Subway Tile 2x4") },
  { id: "32-pasadena", name: n("Pasadena 2x2x6mm") },
  { id: "33-puebla-greige-pebble", name: n("Puebla Greige Pebble") },
  { id: "34-retro-brick-bianco", name: n("Retro Brick Bianco White Tile") },
  { id: "35-retro-fretwork", name: n("Retro Fretwork Polished") },
  { id: "36-rhombix-nero", name: n("Rhombix Nero Polished") },
  { id: "37-sandhills-hexagon", name: n("Sandhills Hexagon 6mm") },
  { id: "38-silva-oak-hexagon", name: n("Silva Oak 2\" Hexagon 6mm") },
  { id: "39-statuario-celano-hexagon", name: n("Statuario Celano Hexagon 6mm") },
  { id: "40-tarvos-interlocking", name: n("Tarvos Interlocking 6mm") },
  { id: "41-teardrop-tuxe", name: n("Teardrop Tuxe 6mm") },
  { id: "42-tetris-nero", name: n("Tetris Nero 10mm") },
  { id: "43-travertine-pebbles", name: n("Travertine Blend Pebbles Tumbled Pattern 10mm") },
  { id: "44-urban-tapestry-hexagon", name: n("Urban Tapestry Hexagon 6mm") },
  { id: "45-vague-blue-subway", name: n("Vague Blue Subway Tile") },
  { id: "46-whisper-white-arabesque", name: n("Whisper White Arabesque 8mm") },
  // 47-48 (2026-11-25, user request): two REAL textures the user sent
  // (not AI swatches) — a white marble hexagon mosaic and a white marble
  // herringbone mosaic. Warped with the same pipeline (see
  // ~/workspace/sam-kitchen-new-scenes/warp_new2_backsplashes.py); the
  // herringbone needed a seamless repeat-unit tile + plain tiling because
  // mirror-flipping reverses the zigzag.
  { id: "47-hexagone-blanc-marbre", name: n("Hexagone Blanc Marbre") },
  { id: "48-chevrons-blanc-marbre", name: n("Chevrons Blanc Marbre") },
];

/** Transparent backsplash layer for one option on one kitchen scene. */
export function backsplashLayerUrl(
  scene: KitchenBacksplashScene,
  id: string,
): string {
  // White scene v2 (2026-11-30): the yellow wall band became the
  // backsplash area, so the white layers were re-warped onto it —
  // versioned path, never overwrite a visible layer in place.
  if (scene === "white") {
    return `${BLOB_LAYERS_BASE}/kitchen/white/v2/backsplash-${id}.webp`;
  }
  // Wood scene v2 (2026-11-30): the user sent a new, bigger
  // backsplash mask (whole right wall + around the hood + the old
  // strip), so the wood layers were re-warped onto it — same
  // versioned-path rule.
  if (scene === "wood") {
    return `${BLOB_LAYERS_BASE}/kitchen/wood/v2/backsplash-${id}.webp`;
  }
  return `${BLOB_LAYERS_BASE}/kitchen/${scene}/backsplash-${id}.webp`;
}

/** Picker thumbnail for one option (240x240, from the AI swatch). */
export function backsplashThumbUrl(id: string): string {
  return `${BLOB_LAYERS_BASE}/kitchen/backsplash-thumbs/${id}.webp`;
}
