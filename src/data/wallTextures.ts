// Texture murale (user, 2026-12-10) — wall-tile section modelled on
// Fired Earth's floor-tiles collection page. One product to start;
// the user will say how many more he needs. All photos are online
// Unsplash placeholders (user, 2026-12-10: "u just put online images
// its okey") — replace with the real product photos when he sends them.

const u = (id: string, w = 1200) =>
  `https://images.unsplash.com/${id}?w=${w}&q=80&auto=format&fit=crop`;

export type WallTexture = {
  slug: string;
  name: string;
  size: string;
  material: string;
  colour: string;
  look: string;
  room: string;
  design: string;
  finish: string;
  type: string;
  dimensions: string;
  tilesPerM2: number;
  heroImage: string;
  gallery: string[];
  social: string[];
  variants: { name: string; image: string }[];
  details: string;
  detailsEn: string;
  specification: string[];
  suitableFor: string[];
  technical: string[];
};

export const WALL_TEXTURES: WallTexture[] = [
  {
    slug: "calacatta-oro-30x30",
    name: "Calacatta Oro",
    size: "30 × 30",
    material: "Marbre",
    colour: "Blanc",
    look: "Marbré",
    room: "Salle de bain",
    design: "Uni",
    finish: "Poli",
    type: "Carrelage mural",
    dimensions: "30 × 30 × 0,85 cm",
    tilesPerM2: 11.11,
    heroImage: u("photo-1618221195710-dd6b41faaea6", 1200),
    gallery: [
      u("photo-1541123437800-1bb1317badc2", 1400),
      u("photo-1618221195710-dd6b41faaea6", 1400),
      u("photo-1615873968403-89e068629265", 1400),
      u("photo-1616486338812-3dadae4b4ace", 1400),
      u("photo-1600607687939-ce8a6c25118c", 1400),
      u("photo-1600566753086-00f18fb6b3ea", 1400),
      u("photo-1600210492486-724fe5c67fb0", 1400),
      u("photo-1617806118233-18e1de247200", 1400),
      u("photo-1615875605825-5eb9bb5d52ac", 1400),
      u("photo-1620626011761-996317b8d101", 1400),
      u("photo-1584622650111-993a426fbf0a", 1400),
    ],
    social: [
      u("photo-1556911220-bff31c812dba", 800),
      u("photo-1556909212-d5b604d0c90d", 800),
      u("photo-1600585154340-be6161a56a0c", 800),
      u("photo-1600607687920-4e2a09cf159d", 800),
      u("photo-1600121848594-d8644e57abab", 800),
      u("photo-1595428774223-ef52624120d2", 800),
      u("photo-1513694203232-719a280e022f", 800),
      u("photo-1522708323590-d24dbb6b0267", 800),
      u("photo-1560448204-e02f11c3d0e2", 800),
      u("photo-1567016432779-094069958ea5", 800),
    ],
    variants: [
      { name: "Blanc", image: u("photo-1541123437800-1bb1317badc2", 200) },
      { name: "Beige", image: u("photo-1615873968403-89e068629265", 200) },
      { name: "Gris", image: u("photo-1600607687939-ce8a6c25118c", 200) },
      { name: "Noir", image: u("photo-1583847268964-b28dc8f51f92", 200) },
    ],
    details:
      "Calacatta Oro est un marbre blanc aux veines dorées et grises, taillé en carreaux muraux 30 × 30 cm. Sa surface polie reflète la lumière et donne aux murs une profondeur élégante, en salle de bain comme en cuisine.",
    detailsEn:
      "Calacatta Oro is a white marble with golden and grey veins, cut into 30 × 30 cm wall tiles. Its polished surface reflects the light and gives walls an elegant depth, in the bathroom as in the kitchen.",
    specification: [
      "Matière : Marbre naturel",
      "Format : 30 × 30 cm",
      "Épaisseur : 0,85 cm",
      "Finition : Polie",
      "11,11 carreaux par m²",
    ],
    suitableFor: [
      "Murs de salle de bain",
      "Crédences de cuisine",
      "Murs d'accent du salon",
      "Intérieur uniquement",
    ],
    technical: [
      "Pose : colle adaptée à la pierre naturelle",
      "Joints : 2 mm recommandés",
      "Entretien : nettoyant neutre, pas d'acide",
      "Sceller avant et après la pose",
    ],
  },
];

export function getWallTexture(slug: string): WallTexture | undefined {
  return WALL_TEXTURES.find((t) => t.slug === slug);
}
