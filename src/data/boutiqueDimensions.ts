// DLA Stone product dimensions (user, 2026-12-10, from
// DLA_Stone_Product_Dimensions.pdf). All measurements in centimetres
// (cm). Rectangular products are listed as L x D x H (length x depth
// x height); round products as Ø x H (diameter x height). The sizes
// are the DLA Stone catalogue sizes for each piece — confirm with DLA
// Stone before manufacturing or ordering stone.
// Shown as a DLA-style selector above the add-to-quote button on each
// product's configurator page, and the chosen size in "Votre scène".

export const BOUTIQUE_DIMENSIONS: Record<string, string[]> = {
  // Sinks
  lystra: ["60 × 40 × 13", "65 × 45 × 13", "70 × 50 × 13"],
  kyme: ["Ø40 × 15", "Ø45 × 15", "Ø50 × 15"],
  simena: ["70 × 45 × 90", "90 × 45 × 90", "110 × 45 × 90"],
  // Media console
  lagine: ["160 × 40 × 50", "180 × 40 × 50", "200 × 40 × 50"],
  // Side tables
  knidos: ["Ø35 × 45", "Ø40 × 50", "Ø45 × 50"],
  herakleia: ["40 × 40 × 50", "45 × 40 × 55", "50 × 40 × 60"],
  nysa: ["30 × 30 × 50", "35 × 35 × 50", "40 × 40 × 50"],
  claros: ["Ø35 × 45", "Ø40 × 50", "Ø45 × 50"],
  smyrna: ["40 × 40 × 50", "45 × 40 × 55", "50 × 40 × 60"],
  // Coffee tables
  gordion: ["Ø80 × 33", "Ø100 × 33", "Ø120 × 33"],
  nicaea: [
    "100 × 60 × 33",
    "80 × 80 × 33",
    "90 × 90 × 33",
    "120 × 70 × 33",
    "140 × 80 × 33",
  ],
  kibyra: [
    "100 × 60 × 33",
    "80 × 80 × 33",
    "90 × 90 × 33",
    "120 × 70 × 33",
    "140 × 80 × 33",
  ],
  parion: [
    "100 × 60 × 33",
    "80 × 80 × 33",
    "90 × 90 × 33",
    "120 × 70 × 33",
    "140 × 80 × 33",
  ],
  assos: ["Ø80 × 33", "Ø100 × 33", "Ø120 × 33"],
  // Dining tables
  perge: [
    "160 × 80 × 75",
    "180 × 90 × 75",
    "200 × 100 × 75",
    "220 × 110 × 75",
  ],
  limyra: ["Ø110 × 75", "Ø130 × 75", "Ø150 × 75"],
  priene: [
    "160 × 80 × 75",
    "180 × 90 × 75",
    "200 × 100 × 75",
    "220 × 110 × 75",
  ],
  laodicea: [
    "160 × 80 × 75",
    "180 × 90 × 75",
    "200 × 100 × 75",
    "220 × 110 × 75",
  ],
  // Consoles
  xanthos: ["110 × 30 × 80", "130 × 30 × 80", "150 × 30 × 80"],
  miletus: ["110 × 30 × 80", "130 × 30 × 80", "150 × 30 × 80"],
  patara: ["110 × 30 × 80", "130 × 30 × 80", "150 × 30 × 80"],
  aigai: ["110 × 30 × 80", "130 × 30 × 80", "150 × 30 × 80"],
  // Bathtubs
  sinope: ["180 × 90 × 60"],
  ephesus: ["180 × 90 × 60"],
  melitene: ["180 × 85 × 60"],
  // Desk
  selge: ["100 × 60 × 75", "120 × 60 × 75", "140 × 60 × 75"],
};

// The dimension the user picked on a configurator page: either one of
// the catalogue sizes, or a custom W/D/H they typed in.
export type BoutiqueDimensionValue =
  | { kind: "standard"; size: string }
  | { kind: "custom"; width: string; depth: string; height: string };

// DLA display format for one catalogue size:
// "110 × 30 × 80" -> "W 110 × D 30 × H 80 cm"
// "Ø110 × 75" -> "Ø 110 × H 75 cm"
export function formatDimension(size: string): string {
  if (size.startsWith("Ø")) {
    const [dia, h] = size.slice(1).split(" × ");
    return `Ø ${dia} × H ${h} cm`;
  }
  const [l, d, h] = size.split(" × ");
  return `W ${l} × D ${d} × H ${h} cm`;
}

// Display format for the chosen dimension, for "Votre scène".
export function formatDimensionValue(value: BoutiqueDimensionValue): string {
  if (value.kind === "standard") return formatDimension(value.size);
  const parts: string[] = [];
  if (value.width) parts.push(`W ${value.width}`);
  if (value.depth) parts.push(`D ${value.depth}`);
  if (value.height) parts.push(`H ${value.height}`);
  if (parts.length === 0) return "—";
  return `${parts.join(" × ")} cm`;
}

// Parse the chosen dimension into the devis form's length/width/height
// fields (cm) plus its display label. Round pieces: diameter goes in
// both length and width. Custom sizes with a missing part fall back to
// the parts that were typed (height defaults to depth/width).
export function dimensionToDevisFields(value: BoutiqueDimensionValue): {
  label: string;
  longueur: string;
  largeur: string;
  epaisseur: string;
} {
  const label = formatDimensionValue(value);
  if (value.kind === "standard") {
    if (value.size.startsWith("Ø")) {
      const [dia, h] = value.size.slice(1).split(" × ");
      return { label, longueur: dia, largeur: dia, epaisseur: h };
    }
    const [l, d, h] = value.size.split(" × ");
    return { label, longueur: l, largeur: d, epaisseur: h };
  }
  const width = value.width || value.depth || value.height || "1";
  const depth = value.depth || value.width || value.height || "1";
  const height = value.height || value.depth || value.width || "1";
  return { label, longueur: width, largeur: depth, epaisseur: height };
}
