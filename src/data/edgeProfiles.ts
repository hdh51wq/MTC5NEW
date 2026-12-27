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
    name: lt("Bord léger", "Light Edge"),
    description: lt("Bord légèrement arrondi", "Slightly rounded edge"),
  },
  {
    id: "rounded-top-bottom",
    name: lt("Bord 1/4 de rond dessus et dessous", "1/4 Round Edge Top and Bottom"),
    description: lt("Bord arrondi haut et bas", "Rounded edge top and bottom"),
  },
  {
    id: "quarter-round",
    name: lt("1/4 rond", "1/4 Round"),
    description: lt("Arrondi sur l'arête du haut", "Round on the top arris"),
  },
  {
    id: "matched-bevel",
    name: lt("Biseau", "Bevel"),
    description: lt("Biseau assorti en haut et en bas", "Matching bevel top and bottom"),
  },
  {
    id: "quarter-bevel",
    name: lt("Biseau 1/4", "1/4 Bevel"),
    description: lt("Biseau à 45°", "45° bevel"),
  },
  {
    id: "half-bevel",
    name: lt("Biseau 1/2", "1/2 Bevel"),
    description: lt("Biseau à 45° plus marqué", "Larger 45° bevel"),
  },
  {
    id: "ogee",
    name: lt("Moulure spéciale de pointe Ogee", "Special Point Moulding Ogee"),
    description: lt("Courbe en S élégante", "Elegant S-curve"),
  },
  {
    id: "cove-ogee",
    name: lt("Moulure spéciale de pointe Cove Ogee", "Special Point Moulding Cove Ogee"),
    description: lt("Creux puis courbe en S", "Cove flowing into an S-curve"),
  },
  {
    id: "cove",
    name: lt("Moulure spéciale de pointe Cove", "Special Point Moulding Cove"),
    description: lt("Creux concave sous le dessus", "Concave cove under the top"),
  },
  {
    id: "cove-dupont",
    name: lt("Moulure spéciale de pointe Cove Dupont", "Special Point Moulding Cove Dupont"),
    description: lt("Creux puis arrondi Dupont", "Cove into a Dupont round"),
  },
  {
    id: "full-bullnose",
    name: lt("1/2 rond", "1/2 Round"),
    description: lt("Demi-cercle", "Half-circle"),
  },
  {
    id: "hollywood-bevel",
    name: lt("Moulure spéciale de pointe Biseau Hollywood", "Special Point Moulding Hollywood Bevel"),
    description: lt("Grand biseau incliné", "Large slanted bevel"),
  },
  {
    id: "waterfall",
    name: lt("Moulure spéciale de pointe Cascade", "Special Point Moulding Waterfall"),
    description: lt("Bord en onglet, comme une cascade", "Mitered edge, like a waterfall"),
  },
  {
    id: "dupont",
    name: lt("Moulure spéciale de pointe Dupont", "Special Point Moulding Dupont"),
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
  "rounded-top-bottom": "/configurateur/photo-edge/profiles/eased.webp",
  "eased": "/configurateur/photo-edge/profiles/rounded-top-bottom.webp",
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
