import type { LocalizedText } from "@/types/content";

// ---------------------------------------------------------------------------
// Bathroom cabinet woods (2026-11-20). The user supplied these 6 wood
// finish textures for the bathroom-3 cabinet (the yellow surface in
// their v3 mask — the wooden vanity + the shelf below the mirror).
// They are NOT MTC catalogue stones, so they live outside the marble
// picker: each wood has a texture thumbnail in public/ (used by the
// picker) and a transparent cabinet layer in public/ too (the AI
// render of that wood on the cabinet, extracted with the user's v3
// mask) — same-origin, like the marble layers (2026-11-20: the
// Blob URLs for these layers failed to load in the browser).
// The cabinet layers were generated with Calacatta marble on the
// other three surfaces, but a layer only carries its own surface,
// so the wood is independent of the marble choice.
// ---------------------------------------------------------------------------

const lt = (fr: string, en: string): LocalizedText => ({ fr, en });

export type BathroomWood = {
  id: string;
  name: LocalizedText;
  /** Texture thumbnail (public/, used by the picker). */
  textureUrl: string;
  /** Transparent cabinet layer (public/, same origin). */
  layerUrl: string;
};

export const BATHROOM_WOODS: BathroomWood[] = [
  {
    id: "aubrac",
    name: lt("Aubrac", "Aubrac"),
    textureUrl:
      "/configurateur/photo-bathroom/bathroom-3/woods/aubrac.webp",
    layerUrl: "/configurateur/photo-bathroom/bathroom-3/layers/cabinet-wood-aubrac.webp?v=2",
  },
  {
    id: "salers",
    name: lt("Salers", "Salers"),
    textureUrl:
      "/configurateur/photo-bathroom/bathroom-3/woods/salers.webp",
    layerUrl: "/configurateur/photo-bathroom/bathroom-3/layers/cabinet-wood-salers.webp?v=2",
  },
  {
    id: "limousin",
    name: lt("Limousin", "Limousin"),
    textureUrl:
      "/configurateur/photo-bathroom/bathroom-3/woods/limousin.webp",
    layerUrl: "/configurateur/photo-bathroom/bathroom-3/layers/cabinet-wood-limousin.webp?v=2",
  },
  {
    id: "mokka",
    name: lt("Mokka", "Mokka"),
    textureUrl:
      "/configurateur/photo-bathroom/bathroom-3/woods/mokka.webp",
    layerUrl: "/configurateur/photo-bathroom/bathroom-3/layers/cabinet-wood-mokka.webp?v=2",
  },
  {
    id: "perigord",
    name: lt("Périgord", "Périgord"),
    textureUrl:
      "/configurateur/photo-bathroom/bathroom-3/woods/perigord.webp",
    layerUrl: "/configurateur/photo-bathroom/bathroom-3/layers/cabinet-wood-perigord.webp?v=2",
  },
  {
    id: "piemont",
    name: lt("Piémont", "Piedmont"),
    textureUrl:
      "/configurateur/photo-bathroom/bathroom-3/woods/piemont.webp",
    layerUrl: "/configurateur/photo-bathroom/bathroom-3/layers/cabinet-wood-piemont.webp?v=2",
  },
];
