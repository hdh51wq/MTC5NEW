import { products } from "@/data/products";
import type { Product } from "@/types/content";

// Shared pool for every configurator picker and floor list (floors
// resolve names/thumbs through configuratorMarbles). Catalogue
// (browse) order, 2026-12-07 — all 91 stones, including the 3 with
// no card home (Dark Emperador, Khadel Gris Clair, Travertin Navona
// Résine Transparente); the PICKER lists drop those 3, this pool keeps them.
export const CONFIGURATOR_MARBLE_SLUGS = [
  "marbre-calacatta-micheal-angelo",
  "marbre-calacatta",
  "marbre-calacatta-vagli",
  "marbre-calacatta-gold",
  "marbre-statuaire",
  "marbre-calacatta-macchia-vecchia",
  "marbre-laza",
  "marbre-gioa-blanc",
  "marbre-gioa-classique",
  "marbre-galaxy",
  "marbre-blanc-veine",
  "marbre-volakas",
  "marbre-blanc-de-blanc",
  "marbre-thasos",
  "marbre-botticino",
  "marbre-crema-marfil",
  "marbre-serpagenti",
  "marbre-thela-beige",
  "marbre-khadel-gris",
  "marbre-khadel-clair",
  "marbre-bronze-armani",
  "marbre-brown-forest",
  "marbre-marron-emperador",
  "marbre-marron-imperador-light",
  "marbre-tabacco",
  "marbre-azul-macaubas",
  "marbre-calacatta-caldia",
  "marbre-dark-emperador",
  "marbre-green-forest",
  "marbre-gris-bardiglio",
  "marbre-grey-foussana",
  "marbre-jaune-de-valence",
  "marbre-jaune-imperador",
  "marbre-jaune-sienna",
  "marbre-jurassic",
  "marbre-khadel-gris-clair",
  "marbre-kyknos",
  "marbre-noir-aziza",
  "marbre-black-marquina",
  "marbre-noir-portoro",
  "marbre-noir-portoro-2",
  "marbre-panda",
  "marbre-rose-portugal",
  "marbre-rosso-levanto",
  "marbre-rouge-alicante",
  "marbre-thela-gris",
  "marbre-vert-alpin",
  "marbre-vert-antigua",
  "marbre-vert-guatemala",
  "marbre-vert-ming",
  "marbre-white-beauty",
  "marbre-zebrino",
  "granit-black-cosmic",
  "granit-black-galaxy",
  "granit-labrador-noir",
  "granit-labrador-bleu",
  "granit-orissa-bleu",
  "granit-bleu-sodalite",
  "granit-noir-absolu",
  "granit-gris-perla",
  "granit-jaune-topaze",
  "granit-baltic-brown",
  "granit-rosa-porrino",
  "granit-labrador-bleu-1",
  "granit-labrador-noir-2",
  "onyx-blanc",
  "onyx-blanc-cristal",
  "onyx-bleu",
  "onyx-fantastique",
  "onyx-mangue",
  "onyx-miel",
  "onyx-orange",
  "onyx-orange-rainbow",
  "onyx-rose",
  "onyx-vert",
  "onyx-vert-pakistan",
  "onyx-vert-2",
  "onyx-vert-perse",
  "quartzite-alpinus-2",
  "quartzite-alpinus",
  "quartzite-crystalus",
  "quartzite-taj-mahal",
  "patagonia",
  "travertin-romain-classique-ciment",
  "travertin-romain-classique-resine-transparente",
  "travertin-classique",
  "travertin-navona-2",
  "travertin-navona",
  "travertin-noce",
  "travertin-navona-resine-transparente",
] as const;

export const configuratorMarbles: Product[] = CONFIGURATOR_MARBLE_SLUGS.map(
  (slug) => products.find((product) => product.slug === slug),
).filter((product): product is Product => Boolean(product));

// Stones removed from the Lystra / Kyme / Gordion / Nicaea / Ephesus /
// Melitene / Sinope configurators (user 2026-12-10): every Granit,
// Onyx and Quartzite, plus eleven Marbre stones. Every other
// configurator keeps the full pool.
export const REDUCED_POOL_EXCLUDED_TYPES: ReadonlySet<Product["productType"]> =
  new Set(["granit", "onyx", "quartzite"]);

export const REDUCED_POOL_EXCLUDED_SLUGS: ReadonlySet<string> = new Set([
  "marbre-azul-macaubas",
  "marbre-jaune-sienna",
  "marbre-jaune-de-valence",
  "marbre-jurassic",
  "marbre-panda",
  "marbre-noir-portoro",
  "marbre-noir-portoro-2",
  "marbre-thasos",
  "marbre-brown-forest",
  "marbre-green-forest",
  "marbre-tabacco",
  // Noce removed from Marbre in the reduced pool (user 2026-12-13):
  // 49 -> 48 stones (Marbre 41 + Travertin 7).
]);

export function isInReducedPool(marble: Product): boolean {
  return (
    !REDUCED_POOL_EXCLUDED_TYPES.has(marble.productType) &&
    !REDUCED_POOL_EXCLUDED_SLUGS.has(marble.slug) &&
    !BOUTIQUE_EXCLUDED_SLUGS.has(marble.slug)
  );
}

// Removed from every La Boutique product configurator (user
// 2026-12-17): Dark Emperador, Calacatta Gold, Khadel Gris Clair.
// They stay in the shared pool for the other configurators (salon,
// kitchens, bathrooms, tables, edges) and the catalogue.
export const BOUTIQUE_EXCLUDED_SLUGS: ReadonlySet<string> = new Set([
  "marbre-dark-emperador",
  "marbre-calacatta-gold",
  "marbre-khadel-gris-clair",
]);

/** Full pool minus the Boutique exclusions — La Boutique pieces. */
export const boutiqueMarbles: Product[] = configuratorMarbles.filter(
  (marble) => !BOUTIQUE_EXCLUDED_SLUGS.has(marble.slug),
);

// Per-product stone removals in La Boutique (user 2026-12-17): these
// stones are removed from BOTH the Boutique card picker and the
// configurator page of the named product only (their layer images
// were deleted from the Boutique storage). Keyed by Boutique product
// id and by showroom id. Stones already absent from a pool (e.g.
// Calacatta Gold after the 2026-12-17 Boutique-wide removal) are
// simply skipped by the filters below.
export const BOUTIQUE_PRODUCT_EXCLUDED_SLUGS: Record<
  string,
  readonly string[]
> = {
  "vasque-lystra": [
    "marbre-galaxy",
    "marbre-blanc-veine",
    "marbre-volakas",
    "marbre-jaune-imperador",
  ],
  lystra: [
    "marbre-galaxy",
    "marbre-blanc-veine",
    "marbre-volakas",
    "marbre-jaune-imperador",
  ],
  "meuble-vasque-simena": ["marbre-galaxy", "marbre-noir-portoro-2"],
  simena: ["marbre-galaxy", "marbre-noir-portoro-2"],
  "vasque-kyme": [
    "marbre-calacatta-micheal-angelo",
    "marbre-calacatta", // Calacatta Caldia 2
    "marbre-calacatta-vagli",
    "marbre-galaxy",
    "marbre-blanc-veine",
    "marbre-blanc-de-blanc",
    "marbre-botticino",
    "marbre-thela-beige",
    "marbre-bronze-armani",
  ],
  kyme: [
    "marbre-calacatta-micheal-angelo",
    "marbre-calacatta", // Calacatta Caldia 2
    "marbre-calacatta-vagli",
    "marbre-galaxy",
    "marbre-blanc-veine",
    "marbre-blanc-de-blanc",
    "marbre-botticino",
    "marbre-thela-beige",
    "marbre-bronze-armani",
  ],
  "console-lagine": ["marbre-calacatta-gold", "marbre-khadel-clair"],
  lagine: ["marbre-calacatta-gold", "marbre-khadel-clair"],
  "table-herakleia": ["marbre-calacatta-gold", "marbre-khadel-gris-clair"],
  herakleia: ["marbre-calacatta-gold", "marbre-khadel-gris-clair"],
  "table-knidos": [
    "marbre-calacatta-gold",
    "marbre-calacatta-caldia",
    "marbre-khadel-gris-clair",
  ],
  knidos: [
    "marbre-calacatta-gold",
    "marbre-calacatta-caldia",
    "marbre-khadel-gris-clair",
  ],
  "table-nysa": ["marbre-calacatta-gold", "marbre-calacatta-caldia"],
  nysa: ["marbre-calacatta-gold", "marbre-calacatta-caldia"],
  "table-kibyra": ["marbre-calacatta-gold", "marbre-noir-portoro"],
  kibyra: ["marbre-calacatta-gold", "marbre-noir-portoro"],
};

/** Drop a Boutique product's excluded stones from a marble list. */
export function withoutBoutiqueProductExclusions(
  productId: string,
  marbles: Product[],
): Product[] {
  const excluded = BOUTIQUE_PRODUCT_EXCLUDED_SLUGS[productId];
  if (!excluded) return marbles;
  const set = new Set(excluded);
  return marbles.filter((marble) => !set.has(marble.slug));
}

/** Drop a Boutique product's excluded stones from a slug list. */
export function boutiqueStoneSlugs(
  productId: string,
  slugs: readonly string[],
): readonly string[] {
  const excluded = BOUTIQUE_PRODUCT_EXCLUDED_SLUGS[productId];
  if (!excluded) return slugs;
  const set = new Set(excluded);
  return slugs.filter((slug) => !set.has(slug));
}
