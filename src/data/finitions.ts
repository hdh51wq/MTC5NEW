import type { LocalizedText } from "@/types/content";

const lt = (fr: string, en: string): LocalizedText => ({ fr, en });

export interface Finition {
  id: string;
  name: LocalizedText;
  images: string[];
}

// Stone finishes (2026-12-10, user request): the finishes the client
// offers, with the user's own photos. Each finish groups the photos the
// user assigned to it — Sablé 2, Bouchardé 2, Rainuré 2, Effet cuir 2,
// Split (Éclaté) 3, Vieilli 2, Poncé (mat) 2, Lustré 2, Antique 2,
// Acid Wash 2. (2026-12-10 21:43: photos 1 and 2 of Sablé moved to the
// new Bouchardé card; 2026-12-10 21:57: Antique + Acid Wash added from
// the user's 4 phototune.ai PNGs, second photo as main on both.)
export const finitions: Finition[] = [
  {
    id: "sable",
    name: lt("Sablé", "Sandblasted"),
    images: ["/finitions/sable-3.webp", "/finitions/sable-4.webp"],
  },
  {
    id: "boucharde",
    name: lt("Bouchardé", "Bush-hammered"),
    images: ["/finitions/sable-2.webp", "/finitions/sable-1.webp"],
  },
  {
    id: "rainure",
    name: lt("Rainuré", "Grooved"),
    images: ["/finitions/rainure-1.webp", "/finitions/rainure-2.webp"],
  },
  {
    id: "effet-cuir",
    name: lt("Effet cuir", "Leather effect"),
    images: ["/finitions/effet-cuir-1.webp", "/finitions/effet-cuir-2.webp"],
  },
  {
    id: "split",
    name: lt("Éclaté", "Split"),
    images: [
      "/finitions/split-1.webp",
      "/finitions/split-2.webp",
      "/finitions/split-3.webp",
    ],
  },
  {
    id: "vieilli",
    name: lt("Vieilli", "Aged"),
    images: ["/finitions/vieilli-1.webp", "/finitions/vieilli-2.webp"],
  },
  {
    id: "ponce",
    name: lt("Poncé (mat)", "Honed (matte)"),
    images: ["/finitions/ponce-1.webp", "/finitions/ponce-2.webp"],
  },
  {
    id: "lustre",
    name: lt("Lustré", "Polished"),
    images: ["/finitions/lustre-1.webp", "/finitions/lustre-2.webp"],
  },
  {
    id: "antique",
    name: lt("Antique", "Antique"),
    // Second photo is the card's main photo (user, 2026-12-10).
    images: ["/finitions/antique-2.webp", "/finitions/antique-1.webp"],
  },
  {
    id: "acid-wash",
    name: lt("Acid Wash", "Acid Wash"),
    // Second photo is the card's main photo (user, 2026-12-10).
    images: ["/finitions/acid-wash-2.webp", "/finitions/acid-wash-1.webp"],
  },
];
