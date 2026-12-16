// Countertop Edge Profiles — new scene + profile list (user
// 2026-12-13): main image is the user's purple-veined kitchen island
// photo; profiles are ONLY the green/black-marked ones from his
// diagram plus his additions (chanfrein lustré, eased, 1/4 round,
// board ledge, soft rounded top, chanfrein fin, 1/4 bevel,
// 1/2 bevel) = 17 profiles. Per-profile photos come from the user
// later — until then the scene shows the main photo as-is and no
// old-scene layer is drawn over it.

import type { LocalizedText } from "@/types/content";

const lt = (fr: string, en: string): LocalizedText => ({ fr, en });

export type EdgeMarbleId = "calacatta" | "marron";

export type EdgeProfileId =
  | "chanfrein-lustre"
  | "eased"
  | "quarter-round"
  | "board-ledge"
  | "soft-rounded-top"
  | "chanfrein-fin"
  | "quarter-bevel"
  | "half-bevel"
  | "matched-bevel"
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
    id: "chanfrein-lustre",
    name: lt("Chanfrein lustré", "Polished Chamfer"),
    description: lt("Chanfrein poli, finition brillante", "Polished chamfer, glossy finish"),
  },
  {
    id: "eased",
    name: lt("Adouci", "Eased"),
    description: lt("Bord droit, arête légèrement adoucie", "Straight edge, slightly softened arris"),
  },
  {
    id: "quarter-round",
    name: lt("1/4 rond", "1/4 Round"),
    description: lt("Petit arrondi sur l'arête du haut", "Small round on the top arris"),
  },
  {
    id: "board-ledge",
    name: lt("Board Ledge", "Board Ledge"),
    description: lt("Rebord plat en saillie, comme une planche", "Flat protruding ledge, like a board"),
  },
  {
    id: "soft-rounded-top",
    name: lt("Dessus doucement arrondi", "Soft Rounded Top"),
    description: lt("Dessus en courbe douce", "Gently curved top"),
  },
  {
    id: "chanfrein-fin",
    name: lt("Chanfrein fin", "Fine Chamfer"),
    description: lt("Petit chanfrein discret", "Small discreet chamfer"),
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
    id: "matched-bevel",
    name: lt("Biseau assorti", "Matched Bevel"),
    description: lt("Biseau assorti en haut et en bas", "Matching bevel top and bottom"),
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

// Per-profile scene photos supplied by the user (2026-12-16, 13 of
// 17; named files matched by name, the 3 WhatsApp-named ones matched
// by profile shape: stepped S = Cove Ogee, flat top over rounded
// ledge = Dupont, S-curve = Ogee). Profiles without a photo yet
// (Adouci, Dessus doucement arrondi, Biseau 1/4, Cascade) keep the
// main photo.
export const EDGE_PROFILE_PHOTOS: Partial<Record<EdgeProfileId, string>> = {
  "chanfrein-lustre": "/configurateur/photo-edge/profiles/chanfrein-lustre.webp",
  "quarter-round": "/configurateur/photo-edge/profiles/quarter-round.webp",
  "board-ledge": "/configurateur/photo-edge/profiles/board-ledge.webp",
  "chanfrein-fin": "/configurateur/photo-edge/profiles/chanfrein-fin.webp",
  "half-bevel": "/configurateur/photo-edge/profiles/half-bevel.webp",
  "matched-bevel": "/configurateur/photo-edge/profiles/matched-bevel.webp",
  ogee: "/configurateur/photo-edge/profiles/ogee.webp",
  "cove-ogee": "/configurateur/photo-edge/profiles/cove-ogee.webp",
  cove: "/configurateur/photo-edge/profiles/cove.webp",
  "cove-dupont": "/configurateur/photo-edge/profiles/cove-dupont.webp",
  "full-bullnose": "/configurateur/photo-edge/profiles/full-bullnose.webp",
  "hollywood-bevel": "/configurateur/photo-edge/profiles/hollywood-bevel.webp",
  dupont: "/configurateur/photo-edge/profiles/dupont.webp",
};

export const edgeLayerUrl = (
  _marble: EdgeMarbleId,
  _profile: EdgeProfileId,
) => "";
