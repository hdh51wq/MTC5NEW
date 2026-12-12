// Devis finish choices (2026-12-12, user request): the same 10 finishes,
// same order and names as the "Les Finitions" popup (src/data/finitions.ts),
// each showing that finish's first popup photo, plus "Autre" with its
// free-text field kept at the end.
export const FINISH_VALUES = [
  "sable",
  "boucharde",
  "rainure",
  "effetCuir",
  "eclate",
  "vieilli",
  "ponceMat",
  "lustre",
  "antique",
  "acidWash",
  "autre",
] as const;

export type FinishValue = (typeof FINISH_VALUES)[number];

export const FINISH_OPTIONS: Array<{ value: FinishValue; image: string }> = [
  { value: "sable", image: "/finitions/sable-3.webp" },
  { value: "boucharde", image: "/finitions/sable-2.webp" },
  { value: "rainure", image: "/finitions/rainure-1.webp" },
  { value: "effetCuir", image: "/finitions/effet-cuir-1.webp" },
  { value: "eclate", image: "/finitions/split-1.webp" },
  { value: "vieilli", image: "/finitions/vieilli-1.webp" },
  { value: "ponceMat", image: "/finitions/ponce-1.webp" },
  { value: "lustre", image: "/finitions/lustre-1.webp" },
  { value: "antique", image: "/finitions/antique-2.webp" },
  { value: "acidWash", image: "/finitions/acid-wash-2.webp" },
  { value: "autre", image: "/finishes/autre.webp" },
];
