// ---------------------------------------------------------------------------
// Countertop Edge Profiles (2026-11-22) — the 5th configurator card.
// The scene is the user's photo of a marble island corner (1638x2048):
// one transparent layer per (marble, profile) combo, drawn over the
// original photo by EdgeSceneComposer. 13 MSI edge profiles x 2
// marbles (Calacatta, Marron Emperador) = 26 combos; all 26 are
// verified good and wired. The last 2 Marron profiles (double-bevel
// and step-half-bullnose) were recovered with the stone-swap method
// (start from the verified Calacatta render, change only the stone)
// on 2026-11-22. Layers live in Blob at
// layers/edge/<marble>-<profile>.webp. Layer work lives in
// ~/workspace/sam-edge-profiles/.
// ---------------------------------------------------------------------------

import type { LocalizedText } from "@/types/content";
import { BLOB_LAYERS_BASE } from "@/lib/admin/marbles";

const lt = (fr: string, en: string): LocalizedText => ({ fr, en });

export type EdgeMarbleId = "calacatta" | "marron";

export type EdgeProfileId =
  | "eased"
  | "waterfall"
  | "bevel"
  | "half-bullnose"
  | "double-radius"
  | "bullnose"
  | "double-bevel"
  | "ogee"
  | "step-half-bullnose"
  | "bevel-bullnose"
  | "double-ogee"
  | "triple-pencil"
  | "dupont-bullnose";

export interface EdgeProfile {
  id: EdgeProfileId;
  name: LocalizedText;
  description: LocalizedText;
}

// The 13 MSI edge profiles, in MSI's order. Names stay close to
// MSI's English; the French is the workshop term.
export const EDGE_PROFILES: EdgeProfile[] = [
  {
    id: "eased",
    name: lt("Adouci", "Eased"),
    description: lt(
      "Bord droit, arête légèrement adoucie",
      "Straight edge, slightly softened arris",
    ),
  },
  {
    id: "waterfall",
    name: lt("Cascade", "Waterfall"),
    description: lt(
      "Bord en onglet, comme une cascade",
      "Mitered edge, like a waterfall",
    ),
  },
  {
    id: "bevel",
    name: lt("Biseauté", "Bevel"),
    description: lt(
      "Chanfrein à 45° bien visible",
      "Clearly visible 45° chamfer",
    ),
  },
  {
    id: "half-bullnose",
    name: lt("Demi rond", "Half Bullnose"),
    description: lt(
      "Dessus plat, dessous arrondi",
      "Flat top, rounded underside",
    ),
  },
  {
    id: "double-radius",
    name: lt("Double rayon", "Double Radius"),
    description: lt(
      "Deux courbes douces séparées par un plat",
      "Two soft curves with a flat band between",
    ),
  },
  {
    id: "bullnose",
    name: lt("Nez de taureau", "Bullnose"),
    description: lt(
      "Un seul demi-cercle lisse",
      "One single smooth half-circle",
    ),
  },
  {
    id: "double-bevel",
    name: lt("Double biseau", "Double Bevel"),
    description: lt(
      "Chanfrein en haut et en bas",
      "Chamfer on the top and the bottom",
    ),
  },
  {
    id: "ogee",
    name: lt("Ogee classique", "Classic Ogee"),
    description: lt("Courbe en S élégante", "Elegant S-curve"),
  },
  {
    id: "step-half-bullnose",
    name: lt("Demi rond à gradin", "Step Half Bullnose"),
    description: lt(
      "Gradin droit puis demi-rond",
      "Square step, then a half-round",
    ),
  },
  {
    id: "bevel-bullnose",
    name: lt("Biseau nez de taureau", "Bevel Bullnose"),
    description: lt(
      "Biseau en haut, rond en bas",
      "Bevel on top, round below",
    ),
  },
  {
    id: "double-ogee",
    name: lt("Double ogee", "Double Ogee"),
    description: lt("Deux courbes en S", "Two S-curves"),
  },
  {
    id: "triple-pencil",
    name: lt("Triple crayon", "Triple Pencil"),
    description: lt(
      "Trois petits arrondis fins",
      "Three fine small rounds",
    ),
  },
  {
    id: "dupont-bullnose",
    name: lt("Nez de taureau Dupont", "Dupont Bullnose"),
    description: lt(
      "Arrondi généreux, profil plein",
      "Full generous round profile",
    ),
  },
];

// Which profiles exist per marble. Both marbles have all 13 now.
// Keep this list in sync with the layers actually uploaded to Blob.
export const EDGE_MARBLE_PROFILES: Record<EdgeMarbleId, EdgeProfileId[]> = {
  calacatta: EDGE_PROFILES.map((profile) => profile.id),
  marron: EDGE_PROFILES.map((profile) => profile.id),
};

// Catalogue slugs for the two marbles (for the picker cards and the
// add-to-quote button).
export const EDGE_MARBLE_SLUGS: Record<EdgeMarbleId, string> = {
  calacatta: "marbre-calacatta",
  marron: "marbre-marron-emperador",
};

export const edgeLayerUrl = (marble: EdgeMarbleId, profile: EdgeProfileId) =>
  `${BLOB_LAYERS_BASE}/edge/${marble}-${profile}.webp`;
