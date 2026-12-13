import {
  compareCatalogueProducts,
  HIDDEN_CATALOGUE_SLUGS,
  products,
} from "@/data/products";
import {
  CATALOGUE_TYPE_ORDER,
  type ProductTypeValue,
} from "@/data/productTypes";
import type { Locale, Product } from "@/types/content";

/**
 * Browse-visible catalogue set (2026-12-08): the exact same stones the
 * Notre Collection popup shows — all 92 catalogue products minus the
 * HIDDEN_CATALOGUE_SLUGS (10), grouped in CATALOGUE_TYPE_ORDER and
 * sorted with compareCatalogueProducts. Kept in one place so the
 * Couleurs homepage section and the per-stone product pages can never
 * drift from the popup. (Duplicated from ProductsCataloguePopup's
 * inline computation on purpose — that file is owned by another
 * in-flight thread, so it is not refactored to use this helper.)
 */
export function getVisibleCatalogueProducts(): Product[] {
  return products.filter(
    (product) => !HIDDEN_CATALOGUE_SLUGS.includes(product.slug),
  );
}

export type CatalogueGroup = {
  type: ProductTypeValue;
  products: Product[];
};

export function getCatalogueGroups(locale: Locale): CatalogueGroup[] {
  const visible = getVisibleCatalogueProducts();
  return CATALOGUE_TYPE_ORDER.map((type) => ({
    type,
    products: visible
      .filter((product) => product.productType === type)
      .sort((a, b) => compareCatalogueProducts(a, b, locale)),
  })).filter((group) => group.products.length > 0);
}

export function getCatalogueCounts(): { total: number; byType: Record<string, number> } {
  const byType: Record<string, number> = {};
  let total = 0;
  for (const product of getVisibleCatalogueProducts()) {
    byType[product.productType] = (byType[product.productType] ?? 0) + 1;
    total += 1;
  }
  return { total, byType };
}

/** A browse-visible stone by slug, or undefined for hidden/unknown slugs. */
export function findVisibleProduct(slug: string): Product | undefined {
  return getVisibleCatalogueProducts().find(
    (product) => product.slug === slug,
  );
}

/**
 * Similar colours for a stone's product page (fixed 2026-12-13,
 * user): stones of the SAME COLOUR as this stone — Botticino (beige)
 * shows beige stones, Noir Portoro shows black ones. Before, it
 * filtered by material only, so every Marbre page showed the same
 * first 4 cards. Browse-visible only, the stone itself excluded;
 * the list starts after this stone in catalogue order (wrapping),
 * so two stones of the same colour don't show identical cards.
 */
export function getSimilarProducts(
  product: Product,
  locale: Locale,
  limit = 4,
): Product[] {
  const sameColour = getVisibleCatalogueProducts()
    .filter((candidate) => candidate.color === product.color)
    .sort((a, b) => compareCatalogueProducts(a, b, locale));
  const index = sameColour.findIndex(
    (candidate) => candidate.slug === product.slug,
  );
  const rotated =
    index >= 0
      ? [...sameColour.slice(index + 1), ...sameColour.slice(0, index)]
      : sameColour.filter((candidate) => candidate.slug !== product.slug);
  return rotated.slice(0, limit);
}

/**
 * Same-colour stones for the Stone Gallery DISCOVER carousel
 * (2026-12-12, user): ONLY stones sharing the selected stone's
 * colour — no fill with other colours, even when the colour has
 * few stones. Browse-visible only, the stone itself excluded,
 * catalogue order.
 */
export function getSameColorProducts(
  product: Product,
  locale: Locale,
  limit = 12,
): Product[] {
  return getVisibleCatalogueProducts()
    .filter(
      (candidate) =>
        candidate.color === product.color &&
        candidate.slug !== product.slug,
    )
    .sort((a, b) => compareCatalogueProducts(a, b, locale))
    .slice(0, limit);
}
