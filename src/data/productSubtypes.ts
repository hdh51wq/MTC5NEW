import type { ProductTypeValue } from "@/data/productTypes";
import {
  GRANIT_DISPLAY_ORDER,
  MARBRE_DISPLAY_ORDER,
  ONYX_DISPLAY_ORDER,
  QUARTZITE_DISPLAY_ORDER,
  TRAVERTIN_DISPLAY_ORDER,
} from "@/data/products";
import type { LocalizedText } from "@/types/content";

export type ProductSubtype = {
  type: ProductTypeValue;
  id: string;
  name: LocalizedText;
  image: string;
};

// Varieties offered in the quote (devis) form, from the client's real photos.
export const productSubtypes: ProductSubtype[] = [
  { type: "marbre", id: "marbre-azul-macaubas", name: { fr: "Azul Macaubas", en: "Azul Macaubas" }, image: "/materiaux/marbre/marbre-azul-macaubas.webp" },
  { type: "marbre", id: "marbre-black-marquina", name: { fr: "Noir Marquina", en: "Black Marquina" }, image: "/materiaux/marbre/marbre-black-marquina.webp" },
  { type: "marbre", id: "marbre-blanc-de-blanc", name: { fr: "Blanc de Blanc", en: "Blanc de Blanc" }, image: "/materiaux/marbre/marbre-blanc-de-blanc.webp" },
  { type: "marbre", id: "marbre-blanc-veine", name: { fr: "Blanc Veiné", en: "Veined White" }, image: "/materiaux/marbre/marbre-blanc-veine.webp" },
  { type: "marbre", id: "marbre-botticino", name: { fr: "Botticino", en: "Botticino" }, image: "/materiaux/marbre/marbre-botticino.webp" },
  { type: "marbre", id: "marbre-bronze-armani", name: { fr: "Bronze Armani", en: "Bronze Armani" }, image: "/materiaux/marbre/marbre-bronze-armani.webp" },
  { type: "marbre", id: "marbre-calacatta", name: { fr: "Calacatta Caldia 2", en: "Calacatta Caldia 2" }, image: "/materiaux/marbre/marbre-calacatta.webp" },
  { type: "marbre", id: "marbre-crema-marfil", name: { fr: "Crema Marfil", en: "Crema Marfil" }, image: "/materiaux/marbre/marbre-crema-marfil.webp" },
  { type: "marbre", id: "marbre-dark-emperador", name: { fr: "Dark Emperador", en: "Dark Emperador" }, image: "/materiaux/marbre/marbre-dark-emperador.webp" },
  { type: "marbre", id: "marbre-galaxy", name: { fr: "Galaxy", en: "Galaxy" }, image: "/materiaux/marbre/marbre-galaxy.webp" },
  { type: "marbre", id: "marbre-gioa-blanc", name: { fr: "Gioa Blanc", en: "White Gioa" }, image: "/materiaux/marbre/marbre-gioa-blanc.webp" },
  { type: "marbre", id: "marbre-gioa-classique", name: { fr: "Gioa Classique", en: "Classic Gioa" }, image: "/materiaux/marbre/marbre-gioa-classique.webp" },
  { type: "marbre", id: "marbre-green-guatemala", name: { fr: "Green Guatemala", en: "Green Guatemala" }, image: "/materiaux/marbre/marbre-green-guatemala.webp" },
  { type: "marbre", id: "marbre-grey-foussana", name: { fr: "Gris Foussana", en: "Grey Foussana" }, image: "/materiaux/marbre/marbre-grey-foussana.webp" },
  { type: "marbre", id: "marbre-gris-bardiglio", name: { fr: "Gris Bardiglio", en: "Bardiglio Grey" }, image: "/materiaux/marbre/marbre-gris-bardiglio.webp" },
  { type: "marbre", id: "marbre-jaune-imperador", name: { fr: "Jaune Imperador", en: "Imperador Yellow" }, image: "/materiaux/marbre/marbre-jaune-imperador.webp" },
  { type: "marbre", id: "marbre-jaune-sienna", name: { fr: "Jaune Sienna", en: "Sienna Yellow" }, image: "/materiaux/marbre/marbre-jaune-sienna.webp" },
  { type: "marbre", id: "marbre-khadel-clair", name: { fr: "Khadel Clair", en: "Light Khadel" }, image: "/materiaux/marbre/marbre-khadel-clair.webp" },
  { type: "marbre", id: "marbre-khadel-gris", name: { fr: "Khadel Gris", en: "Grey Khadel" }, image: "/materiaux/marbre/marbre-khadel-gris.webp" },
  { type: "marbre", id: "marbre-khadel-gris-clair", name: { fr: "Khadel Gris Clair", en: "Light Grey Khadel" }, image: "/materiaux/marbre/marbre-khadel-gris-clair.webp" },
  { type: "marbre", id: "marbre-kyknos", name: { fr: "Kyknos", en: "Kyknos" }, image: "/materiaux/marbre/marbre-kyknos.webp" },
  { type: "marbre", id: "marbre-marron-emperador", name: { fr: "Marron Emperador Foncé", en: "Dark Emperador Brown" }, image: "/materiaux/marbre/marbre-marron-emperador.webp" },
  { type: "marbre", id: "marbre-marron-imperador-light", name: { fr: "Marron Imperador Clair", en: "Light Imperador Brown" }, image: "/materiaux/marbre/marbre-marron-imperador-light.webp" },
  { type: "marbre", id: "marbre-noce", name: { fr: "Noce", en: "Noce" }, image: "/materiaux/marbre/marbre-noce.webp" },
  { type: "marbre", id: "marbre-noir-aziza", name: { fr: "Noir Aziza", en: "Aziza Black" }, image: "/materiaux/marbre/marbre-noir-aziza.webp" },
  { type: "marbre", id: "marbre-noir-portoro", name: { fr: "Noir Portoro", en: "Portoro Black" }, image: "/materiaux/marbre/marbre-noir-portoro.webp" },
  { type: "marbre", id: "marbre-noir-portoro-2", name: { fr: "Noir Portoro 2", en: "Portoro Black 2" }, image: "/materiaux/marbre/marbre-noir-portoro-2.webp" },
  { type: "marbre", id: "marbre-rose-portugal", name: { fr: "Rose Portugal", en: "Rosa Portugal" }, image: "/materiaux/marbre/marbre-rose-portugal.webp" },
  { type: "marbre", id: "marbre-rouge-alicante", name: { fr: "Rouge Alicante", en: "Alicante Red" }, image: "/materiaux/marbre/marbre-rouge-alicante.webp" },
  { type: "marbre", id: "marbre-serpagenti", name: { fr: "Serpagenti", en: "Serpagenti" }, image: "/materiaux/marbre/marbre-serpagenti.webp" },
  { type: "marbre", id: "marbre-statuaire", name: { fr: "Statuaire", en: "Statuario" }, image: "/materiaux/marbre/marbre-statuaire.webp" },
  { type: "marbre", id: "marbre-thasos", name: { fr: "Thasos", en: "Thasos" }, image: "/materiaux/marbre/marbre-thasos.webp" },
  { type: "marbre", id: "marbre-thela-beige", name: { fr: "Thela Beige", en: "Beige Thela" }, image: "/materiaux/marbre/marbre-thela-beige.webp" },
  { type: "marbre", id: "marbre-thela-gris", name: { fr: "Thela Gris", en: "Grey Thela" }, image: "/materiaux/marbre/marbre-thela-gris.webp" },
  { type: "marbre", id: "marbre-vert-guatemala", name: { fr: "Vert Guatemala", en: "Guatemala Green" }, image: "/materiaux/marbre/marbre-vert-guatemala.webp" },
  { type: "marbre", id: "marbre-zebrino", name: { fr: "Zebrino", en: "Zebrino" }, image: "/materiaux/marbre/marbre-zebrino.webp" },
  { type: "marbre", id: "marbre-brown-forest", name: { fr: "Brown Forest", en: "Brown Forest" }, image: "/materiaux/marbre/marbre-brown-forest.webp" },
  { type: "marbre", id: "marbre-calacatta-caldia", name: { fr: "Calacatta Caldia", en: "Calacatta Caldia" }, image: "/materiaux/marbre/marbre-calacatta-caldia.webp" },
  { type: "marbre", id: "marbre-calacatta-gold", name: { fr: "Calacatta Gold", en: "Calacatta Gold" }, image: "/materiaux/marbre/marbre-calacatta-gold.webp" },
  { type: "marbre", id: "marbre-calacatta-macchia-vecchia", name: { fr: "Calacatta Macchia Vecchia", en: "Calacatta Macchia Vecchia" }, image: "/materiaux/marbre/marbre-calacatta-macchia-vecchia.webp" },
  { type: "marbre", id: "marbre-calacatta-micheal-angelo", name: { fr: "Calacatta Micheal Angelo", en: "Calacatta Micheal Angelo" }, image: "/materiaux/marbre/marbre-calacatta-micheal-angelo.webp" },
  { type: "marbre", id: "marbre-calacatta-vagli", name: { fr: "Calacatta Vagli", en: "Calacatta Vagli" }, image: "/materiaux/marbre/marbre-calacatta-vagli.webp" },
  { type: "marbre", id: "marbre-green-forest", name: { fr: "Green Forest", en: "Green Forest" }, image: "/materiaux/marbre/marbre-green-forest.webp" },
  { type: "marbre", id: "marbre-jaune-de-valence", name: { fr: "Jaune de Valence", en: "Valence Yellow" }, image: "/materiaux/marbre/marbre-jaune-de-valence.webp" },
  { type: "marbre", id: "marbre-jurassic", name: { fr: "Jurassic", en: "Jurassic" }, image: "/materiaux/marbre/marbre-jurassic.webp" },
  { type: "marbre", id: "marbre-laza", name: { fr: "Laza", en: "Laza" }, image: "/materiaux/marbre/marbre-laza.webp" },
  { type: "marbre", id: "marbre-panda", name: { fr: "Panda", en: "Panda" }, image: "/materiaux/marbre/marbre-panda.webp" },
  { type: "marbre", id: "marbre-rosso-levanto", name: { fr: "Rosso Levanto", en: "Rosso Levanto" }, image: "/materiaux/marbre/marbre-rosso-levanto.webp" },
  { type: "marbre", id: "marbre-tabacco", name: { fr: "Tabacco", en: "Tabacco" }, image: "/materiaux/marbre/marbre-tabacco.webp" },
  { type: "marbre", id: "marbre-vert-alpin", name: { fr: "Vert Alpin", en: "Alpin Green" }, image: "/materiaux/marbre/marbre-vert-alpin.webp" },
  { type: "marbre", id: "marbre-vert-antigua", name: { fr: "Vert Antigua", en: "Antigua Green" }, image: "/materiaux/marbre/marbre-vert-antigua.webp" },
  { type: "marbre", id: "marbre-vert-ming", name: { fr: "Vert Ming", en: "Ming Green" }, image: "/materiaux/marbre/marbre-vert-ming.webp" },
  { type: "marbre", id: "marbre-volakas", name: { fr: "Volakas", en: "Volakas" }, image: "/materiaux/marbre/marbre-volakas.webp" },
  { type: "marbre", id: "marbre-white-beauty", name: { fr: "White Beauty", en: "White Beauty" }, image: "/materiaux/marbre/marbre-white-beauty.webp" },
  { type: "granit", id: "granit-baltic-brown", name: { fr: "Baltic Brown", en: "Baltic Brown" }, image: "/materiaux/granit/granit-baltic-brown.webp" },
  { type: "granit", id: "granit-black-cosmic", name: { fr: "Black Cosmic", en: "Black Cosmic" }, image: "/materiaux/granit/granit-black-cosmic.webp" },
  { type: "granit", id: "granit-black-galaxy", name: { fr: "Black Galaxy", en: "Black Galaxy" }, image: "/materiaux/granit/granit-black-galaxy.webp" },
  { type: "granit", id: "granit-gris-perla", name: { fr: "Gris Perla", en: "Perla Grey" }, image: "/materiaux/granit/granit-gris-perla.webp" },
  { type: "granit", id: "granit-jaune-topaze", name: { fr: "Jaune Topaze", en: "Topaz Yellow" }, image: "/materiaux/granit/granit-jaune-topaze.webp" },
  { type: "granit", id: "granit-labrador-bleu", name: { fr: "Labrador Bleu", en: "Blue Labrador" }, image: "/materiaux/granit/granit-labrador-bleu.webp" },
  { type: "granit", id: "granit-labrador-bleu-1", name: { fr: "Labrador Bleu 1", en: "Blue Labrador 1" }, image: "/materiaux/granit/granit-labrador-bleu-1.webp" },
  { type: "granit", id: "granit-labrador-noir", name: { fr: "Labrador Noir", en: "Black Labrador" }, image: "/materiaux/granit/granit-labrador-noir.webp" },
  { type: "granit", id: "granit-labrador-noir-2", name: { fr: "Labrador Noir 2", en: "Black Labrador 2" }, image: "/materiaux/granit/granit-labrador-noir-2.webp" },
  { type: "granit", id: "granit-noir-absolu", name: { fr: "Noir Absolu", en: "Absolute Black" }, image: "/materiaux/granit/granit-noir-absolu.webp" },
  { type: "granit", id: "granit-orissa-bleu", name: { fr: "Orissa Bleu", en: "Blue Orissa" }, image: "/materiaux/granit/granit-orissa-bleu.webp" },
  { type: "granit", id: "granit-rosa-porrino", name: { fr: "Rosa Porrino", en: "Rosa Porrino" }, image: "/materiaux/granit/granit-rosa-porrino.webp" },
  { type: "granit", id: "granit-bleu-sodalite", name: { fr: "Bleu Sodalite", en: "Sodalite Blue" }, image: "/materiaux/granit/granit-bleu-sodalite.webp" },
  { type: "travertin", id: "travertin-navona", name: { fr: "Travertin Romain Navona mastiqué", en: "Roman Navona Travertine Filled" }, image: "/materiaux/travertin/travertin-navona.webp" },
  { type: "travertin", id: "travertin-navona-2", name: { fr: "Travertin Romain Navona Résine Transparente", en: "Roman Navona Travertine Transparent Resin" }, image: "/materiaux/travertin/travertin-navona-2.webp" },
  { type: "travertin", id: "travertin-navona-resine-transparente", name: { fr: "Travertin Navona Résine Transparente", en: "Navona Travertine Transparent Resin" }, image: "/materiaux/travertin/travertin-navona-resine-transparente.webp" },
  { type: "travertin", id: "travertin-noce", name: { fr: "Travertin Noce", en: "Walnut Travertine" }, image: "/materiaux/travertin/travertin-noce.webp" },
  { type: "travertin", id: "travertin-romain-classique-ciment", name: { fr: "Travertin Romain Classique mastiqué", en: "Classic Roman Travertine Filled" }, image: "/materiaux/travertin/travertin-romain-classique-ciment.webp" },
  { type: "travertin", id: "travertin-romain-classique-resine-transparente", name: { fr: "Travertin Romain Classique Résine Transparente", en: "Classic Roman Travertine Transparent Resin" }, image: "/materiaux/travertin/travertin-romain-classique-resine-transparente.webp" },
  { type: "travertin", id: "travertin-classique", name: { fr: "Travertin Romain Alabastrino", en: "Roman Alabastrino Travertine" }, image: "/materiaux/travertin/travertin-classique.webp" },
  { type: "quartzite", id: "patagonia", name: { fr: "Patagonia", en: "Patagonia" }, image: "/materiaux/patagonia/patagonia.webp" },
  { type: "onyx", id: "onyx-blanc", name: { fr: "Onyx Blanc", en: "White Onyx" }, image: "/materiaux/onyx/onyx-blanc.webp" },
  { type: "onyx", id: "onyx-bleu", name: { fr: "Onyx Bleu", en: "Blue Onyx" }, image: "/materiaux/onyx/onyx-bleu.webp" },
  { type: "onyx", id: "onyx-fantastique", name: { fr: "Onyx Fantastique", en: "Fantastic Onyx" }, image: "/materiaux/onyx/onyx-fantastique.webp" },
  { type: "onyx", id: "onyx-miel", name: { fr: "Onyx Miel", en: "Honey Onyx" }, image: "/materiaux/onyx/onyx-miel.webp" },
  { type: "onyx", id: "onyx-rose", name: { fr: "Onyx Rose", en: "Pink Onyx" }, image: "/materiaux/onyx/onyx-rose.webp" },
  { type: "onyx", id: "onyx-vert-pakistan", name: { fr: "Onyx Vert du Pakistan (crosscut)", en: "Pakistani Green Onyx (crosscut)" }, image: "/materiaux/onyx/onyx-vert-pakistan.webp" },
  { type: "onyx", id: "onyx-vert-perse", name: { fr: "Onyx Jade", en: "Jade Onyx" }, image: "/materiaux/onyx/onyx-vert-perse.webp" },
  { type: "quartzite", id: "quartzite-alpinus", name: { fr: "Alpinus White", en: "Alpinus White" }, image: "/materiaux/quartzite/quartzite-alpinus.webp" },
  { type: "quartzite", id: "quartzite-alpinus-2", name: { fr: "Alpinus", en: "Alpinus" }, image: "/materiaux/quartzite/quartzite-alpinus-2.webp" },
  { type: "quartzite", id: "quartzite-crystalus", name: { fr: "Crystalus", en: "Crystalus" }, image: "/materiaux/quartzite/quartzite-crystalus.webp" },
  { type: "quartzite", id: "quartzite-taj-mahal", name: { fr: "Taj Mahal", en: "Taj Mahal" }, image: "/materiaux/quartzite/quartzite-taj-mahal.webp" },
  { type: "onyx", id: "onyx-mangue", name: { fr: "Onyx Mangue", en: "Mango Onyx" }, image: "/materiaux/onyx/onyx-mangue.webp" },
  { type: "onyx", id: "onyx-orange-rainbow", name: { fr: "Onyx Orange Rainbow", en: "Orange Rainbow Onyx" }, image: "/materiaux/onyx/onyx-orange-rainbow.webp" },
  { type: "onyx", id: "onyx-orange", name: { fr: "Onyx Orange", en: "Orange Onyx" }, image: "/materiaux/onyx/onyx-orange.webp" },
  { type: "onyx", id: "onyx-vert", name: { fr: "Onyx Vert du Pakistan (vein cut)", en: "Pakistani Green Onyx (vein cut)" }, image: "/materiaux/onyx/onyx-vert.webp" },
  { type: "onyx", id: "onyx-vert-2", name: { fr: "Onyx Vert", en: "Green Onyx" }, image: "/materiaux/onyx/onyx-vert-2.webp" },
  { type: "onyx", id: "onyx-blanc-cristal", name: { fr: "Onyx Blanc Cristal", en: "White Crystal Onyx" }, image: "/materiaux/onyx/onyx-blanc-cristal.webp" },
];

// Variety order matches the Notre Collection popup (user request
// 2026-12-12): the popup's display order per type, then A–Z. Stones
// that live as the 2nd image inside a "mother" card in the popup
// (Noir Portoro 2, Calacatta Caldia, Kyknos, Labrador Bleu 1,
// Labrador Noir 2, Noce, …) keep their OWN separate entry here.
const DISPLAY_ORDER_BY_TYPE: Partial<Record<ProductTypeValue, readonly string[]>> = {
  marbre: MARBRE_DISPLAY_ORDER,
  travertin: TRAVERTIN_DISPLAY_ORDER,
  onyx: ONYX_DISPLAY_ORDER,
  quartzite: QUARTZITE_DISPLAY_ORDER,
  granit: GRANIT_DISPLAY_ORDER,
};

export function getProductSubtypes(type: ProductTypeValue): ProductSubtype[] {
  const order = DISPLAY_ORDER_BY_TYPE[type];
  return productSubtypes
    .filter((subtype) => subtype.type === type)
    .sort((a, b) => {
      if (order) {
        const orderA = order.indexOf(a.id);
        const orderB = order.indexOf(b.id);
        if (orderA !== -1 && orderB !== -1) return orderA - orderB;
        if (orderA !== -1) return -1;
        if (orderB !== -1) return 1;
      }
      return a.name.fr.localeCompare(b.name.fr, "fr");
    });
}
