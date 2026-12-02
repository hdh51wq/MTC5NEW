// ---------------------------------------------------------------------------
// Kitchen cabinetry woods (2026-11-21): the same 6 wood finishes the user
// supplied for the bathroom cabinet (see src/data/bathroomWoods.ts), now
// as cabinetry options in all three kitchen scenes. Each wood has one
// AI-rendered transparent layer per kitchen scene — generated with that
// scene's own photo + the wood texture as reference, extracted with the
// composer's cabinetry mask (the live truth for the surface) — see
// ~/workspace/sam-kitchen-cabinets/extract_cabinet.py. The picker
// thumbnails are 240x240 crops of the textures themselves.
//
// Layers live in Blob under layers/kitchen/<scene>/cabinetry-<id>.webp
// (one per wood per scene) and the thumbnails under
// layers/kitchen/cabinetry-thumbs/<id>.webp. The names are the wood
// names, same as the bathroom (Piémont = Piedmont in English).
// ---------------------------------------------------------------------------

import { BLOB_LAYERS_BASE } from "@/lib/admin/marbles";
import type { LocalizedText } from "@/types/content";

export type KitchenCabinetryScene = "bl5814" | "white" | "wood";

export interface KitchenCabinetryWood {
  id: string;
  name: LocalizedText;
}

const lt = (fr: string, en: string): LocalizedText => ({ fr, en });

export const KITCHEN_CABINETRY_WOODS: KitchenCabinetryWood[] = [
  { id: "aubrac", name: lt("Aubrac", "Aubrac") },
  { id: "salers", name: lt("Salers", "Salers") },
  { id: "limousin", name: lt("Limousin", "Limousin") },
  { id: "mokka", name: lt("Mokka", "Mokka") },
  { id: "perigord", name: lt("Périgord", "Périgord") },
  { id: "piemont", name: lt("Piémont", "Piedmont") },
];

// Layer versions: when a corrected layer must replace a published
// one, publish under a NEW path — Blob serves a 30-day cache, so an
// overwrite at the same URL stays invisible. Mokka v1 (2026-11-21)
// had AI-invented grain on white/wood (the flat texture got grain
// added); v2 is the flat matte finish. bl5814's v1 was already flat,
// so its v2 file is the same content under the new name.
const WOOD_LAYER_VERSIONS: Record<string, string> = { mokka: "-v2" };

export function cabinetryWoodLayerUrl(
  scene: KitchenCabinetryScene,
  woodId: string,
): string {
  const suffix = WOOD_LAYER_VERSIONS[woodId] ?? "";
  return `${BLOB_LAYERS_BASE}/kitchen/${scene}/cabinetry-${woodId}${suffix}.webp`;
}

export function cabinetryWoodThumbUrl(woodId: string): string {
  return `${BLOB_LAYERS_BASE}/kitchen/cabinetry-thumbs/${woodId}.webp`;
}
