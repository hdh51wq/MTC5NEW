import type { LocalizedText } from "@/types/content";

const lt = (fr: string, en: string): LocalizedText => ({ fr, en });

// Kitchen scenes (2026-11-17, user request): the kitchen configurator
// has 3 scenes, all built. Scene 1 (bl5814) — all 62 marbles live.
// Scene 2 (white kitchen) — the 3 user-approved v2 continuous-vein
// heroes live; it grows 4 by 4 like scene 1. Scene 3 (wood kitchen)
// — the 3 user-approved continuous-vein heroes live; it grows 4 by 4
// too. Noir Aziza is missing from scenes 2 and 3 (its generation
// failed upstream and that call must not be repeated).
export type KitchenSceneId = "bl5814" | "white" | "wood";

export interface KitchenScene {
  id: KitchenSceneId;
  image: string;
  name: LocalizedText;
  description: LocalizedText;
  available: boolean;
}

export const kitchenScenesCopy = {
  title: lt("Choisissez votre cuisine", "Choose your kitchen"),
  subtitle: lt(
    "Trois scènes pour imaginer votre cuisine en marbre — choisissez celle sur laquelle travailler",
    "Three scenes to imagine your marble kitchen — choose the one to work on",
  ),
  soon: lt("Bientôt", "Soon"),
};

export const kitchenScenes: KitchenScene[] = [
  {
    id: "bl5814",
    image: "/configurateur/photo-kitchen/bl5814/bl5814-original.webp",
    name: lt("Cuisine 1 — Moderne", "Kitchen 1 — Modern"),
    description: lt(
      "Cuisine lumineuse avec îlot central en marbre et vue jardin",
      "Bright kitchen with a marble island and garden view",
    ),
    available: true,
  },
  {
    id: "white",
    image: "/configurateur/photo-kitchen/white/white-original.webp",
    name: lt("Cuisine 2 — Blanche", "Kitchen 2 — White"),
    description: lt(
      "Cuisine blanche avec suspensions dorées et crédence hexagonale",
      "White kitchen with brass pendants and a hexagon backsplash",
    ),
    available: true,
  },
  {
    id: "wood",
    image: "/configurateur/photo-kitchen/wood/wood-original.webp",
    name: lt("Cuisine 3 — Bois", "Kitchen 3 — Wood"),
    description: lt(
      "Cuisine en bois et ardoise avec mur en marbre et parquet chevron",
      "Wood and slate kitchen with a marble wall and herringbone floor",
    ),
    available: true,
  },
];
