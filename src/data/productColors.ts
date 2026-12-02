import type { ProductColor } from "@/types/content";

// Colour groups for the catalogue, in French alphabetical order —
// except "multicolore", which sits last (2026-11-29, user request:
// it reads as a catch-all, not a colour).
// The collection opens grouped by these colours, A–Z inside each group —
// no filter buttons: the organisation IS the default view.
export const PRODUCT_COLOR_VALUES: ProductColor[] = [
  "beige",
  "blanc",
  "bleu",
  "brun",
  "gris",
  "jaune",
  "noir",
  "orange",
  "rose",
  "rouge",
  "vert",
  "multicolore",
];

// CSS background for the colour dot shown next to each group heading.
export const PRODUCT_COLOR_SWATCHES: Record<ProductColor, string> = {
  beige: "#d9c7a7",
  blanc: "#f5f5f4",
  bleu: "#3b6ea5",
  brun: "#7c4a2d",
  gris: "#9ca3af",
  jaune: "#eab308",
  multicolore: "conic-gradient(#b91c1c, #eab308, #3f7d4e, #3b6ea5, #b91c1c)",
  noir: "#1c1917",
  orange: "#ea580c",
  rose: "#f0a6b8",
  rouge: "#b91c1c",
  vert: "#3f7d4e",
};
