import type { LocalizedText } from "@/types/content";

const lt = (fr: string, en: string): LocalizedText => ({ fr, en });

// Tables scenes (2026-11-18, user request): the tables configurator
// has 2 scenes, mirroring the kitchen scene picker. Scene 1 (dining)
// is built — the 4 hero marbles live. Scene 2 (oval) is still coming
// soon — its masks are being painted next, then its marble layers are
// generated and wired in. Until then it shows as coming soon in the
// scene picker and is not selectable.
export type TablesSceneId = "dining" | "oval";

export interface TablesScene {
  id: TablesSceneId;
  image: string;
  name: LocalizedText;
  description: LocalizedText;
  available: boolean;
}

export const tablesScenesCopy = {
  title: lt("Choisissez votre table", "Choose your table"),
  subtitle: lt(
    "Deux scènes pour imaginer votre table en marbre — choisissez celle sur laquelle travailler",
    "Two scenes to imagine your marble table — choose the one to work on",
  ),
  soon: lt("Bientôt", "Soon"),
};

export const tablesScenes: TablesScene[] = [
  {
    id: "dining",
    image: "/configurateur/photo-tables/dining/dining-original.webp",
    name: lt("Table 1 — Salle à manger", "Table 1 — Dining room"),
    description: lt(
      "Table rectangulaire avec plateau en marbre et mur en pierre",
      "Rectangular table with a marble top and a stone wall",
    ),
    available: true,
  },
  {
    id: "oval",
    image: "/configurateur/photo-tables/oval/oval-original.webp",
    name: lt("Table 2 — Ovale", "Table 2 — Oval"),
    description: lt(
      "Table ovale en marbre avec vue sur la ville et canapé blanc",
      "Oval marble table with a city view and a white sofa",
    ),
    available: true,
  },
];
