export const PRODUCT_TYPE_VALUES = [
  "marbre",
  "granit",
  "travertin",
  "patagonia",
  "onyx",
  "quartzite",
  "autre",
] as const;

export type ProductTypeValue = (typeof PRODUCT_TYPE_VALUES)[number];

export const PRODUCT_TYPES: { value: ProductTypeValue; labelKey: ProductTypeValue }[] =
  PRODUCT_TYPE_VALUES.map((value) => ({ value, labelKey: value }));

// Order of the material groups in the catalogue (as requested):
// marbre, granit, onyx, quartzite, travertin. Patagonia used to be its
// own group; since 2026-12-06 it sits inside Quartzite, so it is no
// longer listed here. "autre" is not listed: no catalogue product
// uses it.
export const CATALOGUE_TYPE_ORDER: ProductTypeValue[] = [
  "marbre",
  "granit",
  "onyx",
  "quartzite",
  "travertin",
];
