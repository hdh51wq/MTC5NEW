// Countertop Edge Profiles — ONLY the 14 marked (green + black) on
// the user's chart (2026-12-16): Eased, Rounded Top & Bottom,
// 1/4 Round, Matched Bevel, 1/4 Bevel, 1/2 Bevel, Ogee, Cove Ogee,
// Cove, Cove Dupont, Full Bullnose, Hollywood Bevel, Waterfall,
// Dupont. Chanfrein lustré/fin, Board Ledge and Soft Rounded Top
// were removed at his word the same day.

import type { LocalizedText } from "@/types/content";

const lt = (fr: string, en: string): LocalizedText => ({ fr, en });

export type EdgeMarbleId = "calacatta" | "marron";

export type EdgeProfileId =
  | "eased"
  | "rounded-top-bottom"
  | "quarter-round"
  | "matched-bevel"
  | "quarter-bevel"
  | "half-bevel"
  | "ogee"
  | "cove-ogee"
  | "cove"
  | "cove-dupont"
  | "full-bullnose"
  | "hollywood-bevel"
  | "waterfall"
  | "dupont";

export interface EdgeProfile {
  id: EdgeProfileId;
  name: LocalizedText;
  description: LocalizedText;
}

export const EDGE_PROFILES: EdgeProfile[] = [
  {
    id: "eased",
    name: lt("Adouci", "Eased"),
    description: lt("Bord droit, arête légèrement adoucie", "Straight edge, slightly softened arris"),
  },
  {
    id: "rounded-top-bottom",
    name: lt("Dessus et dessous arrondis", "Rounded Top & Bottom"),
    description: lt("Arrondi en haut et en bas", "Rounded at the top and bottom"),
  },
  {
    id: "quarter-round",
    name: lt("1/4 rond", "1/4 Round"),
    description: lt("Petit arrondi sur l'arête du haut", "Small round on the top arris"),
  },
  {
    id: "matched-bevel",
    name: lt("Biseau assorti", "Matched Bevel"),
    description: lt("Biseau assorti en haut et en bas", "Matching bevel top and bottom"),
  },
  {
    id: "quarter-bevel",
    name: lt("Biseau 1/4", "1/4 Bevel"),
    description: lt("Petit biseau à 45°", "Small 45° bevel"),
  },
  {
    id: "half-bevel",
    name: lt("Biseau 1/2", "1/2 Bevel"),
    description: lt("Biseau à 45° plus marqué", "Larger 45° bevel"),
  },
  {
    id: "ogee",
    name: lt("Ogee", "Ogee"),
    description: lt("Courbe en S élégante", "Elegant S-curve"),
  },
  {
    id: "cove-ogee",
    name: lt("Cove Ogee", "Cove Ogee"),
    description: lt("Creux puis courbe en S", "Cove flowing into an S-curve"),
  },
  {
    id: "cove",
    name: lt("Cove", "Cove"),
    description: lt("Creux concave sous le dessus", "Concave cove under the top"),
  },
  {
    id: "cove-dupont",
    name: lt("Cove Dupont", "Cove Dupont"),
    description: lt("Creux puis arrondi Dupont", "Cove into a Dupont round"),
  },
  {
    id: "full-bullnose",
    name: lt("Nez de taureau plein", "Full Bullnose"),
    description: lt("Un seul demi-cercle plein", "One full half-circle"),
  },
  {
    id: "hollywood-bevel",
    name: lt("Biseau Hollywood", "Hollywood Bevel"),
    description: lt("Grand biseau incliné", "Large slanted bevel"),
  },
  {
    id: "waterfall",
    name: lt("Cascade", "Waterfall"),
    description: lt("Bord en onglet, comme une cascade", "Mitered edge, like a waterfall"),
  },
  {
    id: "dupont",
    name: lt("Dupont", "Dupont"),
    description: lt("Arrondi Dupont, profil plein", "Dupont round, full profile"),
  },
];

export const EDGE_MARBLE_PROFILES: Record<EdgeMarbleId, EdgeProfileId[]> = {
  calacatta: EDGE_PROFILES.map((profile) => profile.id),
  marron: EDGE_PROFILES.map((profile) => profile.id),
};

export const EDGE_MARBLE_SLUGS: Record<EdgeMarbleId, string> = {
  calacatta: "marbre-calacatta",
  marron: "marbre-marron-emperador",
};

// Per-profile scene photos supplied by the user (2026-12-16; named
// files matched by name, the 3 WhatsApp-named ones matched by
// profile shape: stepped S = Cove Ogee, flat top over rounded ledge
// = Dupont, S-curve = Ogee). Profiles without a photo yet (Adouci,
// Dessus et dessous arrondis, Biseau 1/4, Cascade) keep the main
// photo.
export const EDGE_PROFILE_PHOTOS: Partial<Record<EdgeProfileId, string>> = {
  "quarter-bevel": "/configurateur/photo-edge/profiles/quarter-bevel.webp",
  "rounded-top-bottom": "/configurateur/photo-edge/profiles/rounded-top-bottom.webp",
  "eased": "/configurateur/photo-edge/profiles/eased.webp",
  "quarter-round": "/configurateur/photo-edge/profiles/quarter-round.webp",
  "half-bevel": "/configurateur/photo-edge/profiles/half-bevel.webp",
  "matched-bevel": "/configurateur/photo-edge/profiles/matched-bevel.webp",
  ogee: "/configurateur/photo-edge/profiles/ogee.webp",
  "cove-ogee": "/configurateur/photo-edge/profiles/cove-ogee.webp",
  cove: "/configurateur/photo-edge/profiles/cove.webp",
  "cove-dupont": "/configurateur/photo-edge/profiles/cove-dupont.webp",
  "full-bullnose": "/configurateur/photo-edge/profiles/full-bullnose.webp",
  "hollywood-bevel": "/configurateur/photo-edge/profiles/hollywood-bevel.webp",
  dupont: "/configurateur/photo-edge/profiles/dupont.webp",
  waterfall: "/configurateur/photo-edge/profiles/waterfall.webp",
};

export const edgeLayerUrl = (
  _marble: EdgeMarbleId,
  _profile: EdgeProfileId,
) => "";
