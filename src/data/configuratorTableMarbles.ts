import { products } from "@/data/products";
import type { Product } from "@/types/content";

// 3D dining-table switcher (FurnitureConfigurator): 5-stone test
// selection, now in catalogue (browse) order, 2026-12-07. The default
// stone is now the first entry (Calacatta) — Patagonia used to be
// first (closest to the reference photo's dark top); that default
// changed with this reorder.
export const CONFIGURATOR_TABLE_MARBLE_SLUGS = [
  "marbre-calacatta",
  "marbre-gris-bardiglio",
  "marbre-noir-aziza",
  "onyx-miel",
  "patagonia",
] as const;

export const configuratorTableMarbles: Product[] =
  CONFIGURATOR_TABLE_MARBLE_SLUGS.map((slug) =>
    products.find((product) => product.slug === slug),
  ).filter((product): product is Product => Boolean(product));
