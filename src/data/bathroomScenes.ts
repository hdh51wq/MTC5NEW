import type { LocalizedText } from "@/types/content";

const lt = (fr: string, en: string): LocalizedText => ({ fr, en });

// Bathroom scenes (2026-11-21, user request): the bathroom
// configurator has 2 scenes, mirroring the kitchen and tables scene
// pickers. Scene 1 (vanity) is the bathroom-3 scene — built
// 2026-11-20, complete at 62/62. Scene 2 (shower) is the bathroom-1
// scene — built 2026-11-21 from the user's v2 mask, starting with
// the 3 heroes (Calacatta, Gris Bardiglio, Onyx Miel).
export type BathroomSceneId = "vanity" | "shower";

export interface BathroomScene {
  id: BathroomSceneId;
  image: string;
  name: LocalizedText;
  description: LocalizedText;
  available: boolean;
}

export const bathroomScenesCopy = {
  title: lt("Choisissez votre salle de bain", "Choose your bathroom"),
  subtitle: lt(
    "Deux scènes pour imaginer votre salle de bain en marbre — choisissez celle sur laquelle travailler",
    "Two scenes to imagine your marble bathroom — choose the one to work on",
  ),
  soon: lt("Bientôt", "Soon"),
};

export const bathroomScenes: BathroomScene[] = [
  {
    id: "vanity",
    image: "/configurateur/photo-bathroom/bathroom-3/bathroom-3-original.webp",
    name: lt("Salle de bain 1 — Vanité", "Bathroom 1 — Vanity"),
    description: lt(
      "Meuble vasque en bois, grand miroir et plan de travail en marbre clair",
      "Wooden vanity, large mirror and a light marble countertop",
    ),
    available: true,
  },
  {
    id: "shower",
    image: "/configurateur/photo-bathroom/bathroom-1/bathroom-1-original.webp",
    name: lt("Salle de bain 2 — Douche", "Bathroom 2 — Shower"),
    description: lt(
      "Douche en marbre noir, vasque blanche et meuble en bois",
      "Black marble shower, white vessel sink and a wooden cabinet",
    ),
    available: true,
  },
];
