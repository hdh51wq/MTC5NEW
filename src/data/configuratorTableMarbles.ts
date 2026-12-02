import { products } from "@/data/products";
import type { Product } from "@/types/content";

// Test selection for the 3D dining table: the Patagonia stone first —
// it is the closest match to the reference photo's dark top with blue
// and gold iridescence — then the same 4 contrasting stones as the
// kitchen, so the switching can be tried first with a short list.
// To offer the whole catalogue in the switcher, replace this list
// with `products`.
export const CONFIGURATOR_TABLE_MARBLE_SLUGS = [
  // Dark with blue and gold flashes, closest to the reference photo.
  "patagonia",
  // White with gold-grey veining.
  "marbre-calacatta",
  // Black, grey and warm honey onyx for contrast.
  "marbre-noir-aziza",
  "marbre-gris-bardiglio",
  "onyx-miel",
] as const;

export const configuratorTableMarbles: Product[] =
  CONFIGURATOR_TABLE_MARBLE_SLUGS.map((slug) =>
    products.find((product) => product.slug === slug),
  ).filter((product): product is Product => Boolean(product));
