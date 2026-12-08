/**
 * Per-stone scene photos for the product-page galleries (2026-12-08).
 * The test page's gallery is 3 photos — kitchen scene, table scene,
 * slab — in that order; the slab is the catalogue texture, the scenes
 * come from here. Only stones with a verified, freely-licensed
 * (Pexels) scene photo are listed; every other stone shows its
 * catalogue texture(s) alone. Each photo below was checked against
 * the stone's real texture before wiring.
 *
 * Rejected, NOT wired: granit-noir-absolu kitchen (backsplash is a
 * different veined black marble), marbre-blanc-de-blanc kitchen
 * (backsplash is a veined white marble) and table (beige-gold veins
 * — not a vein-free stone). Those stones stay texture-only.
 */
export type ProductScenes = {
  kitchen?: string;
  table?: string;
};

export const PRODUCT_SCENES: Partial<Record<string, ProductScenes>> = {
  "quartzite-crystalus": {
    kitchen: "/produits/scenes/quartzite-crystalus-kitchen.jpg",
    table: "/produits/scenes/quartzite-crystalus-table.jpg",
  },
  "quartzite-taj-mahal": {
    table: "/produits/scenes/quartzite-taj-mahal-table.jpg",
  },
  "granit-gris-perla": {
    kitchen: "/produits/scenes/granit-gris-perla-kitchen.jpg",
  },
  "granit-jaune-topaze": {
    kitchen: "/produits/scenes/granit-jaune-topaze-kitchen.jpg",
  },
  "granit-rosa-porrino": {
    kitchen: "/produits/scenes/granit-rosa-porrino-kitchen.jpg",
  },
  "granit-black-galaxy": {
    table: "/produits/scenes/granit-black-galaxy-table.jpg",
  },
  "granit-noir-absolu": {
    table: "/produits/scenes/granit-noir-absolu-table.jpg",
  },
  "marbre-thasos": {
    kitchen: "/produits/scenes/marbre-thasos-kitchen.jpg",
    table: "/produits/scenes/marbre-thasos-table.jpg",
  },
  "marbre-crema-marfil": {
    kitchen: "/produits/scenes/marbre-crema-marfil-kitchen.jpg",
  },
};
