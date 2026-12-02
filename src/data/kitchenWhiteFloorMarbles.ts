// ---------------------------------------------------------------------------
// White kitchen (scene 2) floor marbles (2026-12-01, user request): the
// Sol control offers real marble textures instead of colour tints.
// One AI-rendered transparent floor layer per stone — generated with
// the white kitchen photo + the stone texture as reference, extracted
// with the white kitchen floor mask — see
// ~/workspace/sam-kitchen-new-scenes/extract_white_floor.py.
//
// Layers live on Pages under layers/kitchen/white/floor-<slug>.webp.
// Calacatta is first (the default, matching the island marble), then
// Marbre A–Z, Granit A–Z, Travertin A–Z. Onyx, Quartzite and Patagonia
// are NOT offered on the floor (user choice, 2026-12-01).
// ---------------------------------------------------------------------------

import { BLOB_LAYERS_BASE } from "@/lib/admin/marbles";

export const WHITE_FLOOR_MARBLE_SLUGS: string[] = [
  // Default: Calacatta, the island marble.
  "marbre-calacatta",
  // Marbre A–Z (Calacatta excluded — it is the default above).
  "marbre-azul-macaubas",
  "marbre-black-marquina",
  "marbre-blanc-de-blanc",
  "marbre-blanc-veine",
  "marbre-botticino",
  "marbre-bronze-armani",
  "marbre-brown-forest",
  "marbre-calacatta-caldia",
  "marbre-calacatta-gold",
  "marbre-calacatta-macchia-vecchia",
  "marbre-calacatta-micheal-angelo",
  "marbre-calacatta-vagli",
  "marbre-crema-marfil",
  "marbre-dark-emperador",
  "marbre-galaxy",
  "marbre-gioa-blanc",
  "marbre-gioa-classique",
  "marbre-green-forest",
  "marbre-green-guatemala",
  "marbre-grey-foussana",
  "marbre-gris-bardiglio",
  "marbre-jaune-de-valence",
  "marbre-jaune-imperador",
  "marbre-jaune-sienna",
  "marbre-jurassic",
  "marbre-khadel-clair",
  "marbre-khadel-gris",
  "marbre-khadel-gris-clair",
  "marbre-kyknos",
  "marbre-laza",
  "marbre-marron-emperador",
  "marbre-marron-imperador-light",
  "marbre-noce",
  "marbre-noir-aziza",
  "marbre-noir-portoro",
  "marbre-noir-portoro-2",
  "marbre-panda",
  "marbre-rose-portugal",
  "marbre-rosso-levanto",
  "marbre-rouge-alicante",
  "marbre-serpagenti",
  "marbre-statuaire",
  "marbre-tabacco",
  "marbre-thasos",
  "marbre-thela-beige",
  "marbre-thela-gris",
  "marbre-vert-alpin",
  "marbre-vert-antigua",
  "marbre-vert-guatemala",
  "marbre-vert-ming",
  "marbre-volakas",
  "marbre-white-beauty",
  "marbre-zebrino",
  // Granit A–Z.
  "granit-baltic-brown",
  "granit-black-cosmic",
  "granit-black-galaxy",
  "granit-bleu-sodalite",
  "granit-gris-perla",
  "granit-jaune-topaze",
  "granit-labrador-bleu",
  "granit-labrador-bleu-1",
  "granit-labrador-noir",
  "granit-labrador-noir-2",
  "granit-noir-absolu",
  "granit-orissa-bleu",
  "granit-rosa-porrino",
  // Travertin A–Z.
  "travertin-classique",
  "travertin-navona",
  "travertin-navona-2",
  "travertin-navona-resine-transparente",
  "travertin-noce",
  "travertin-romain-classique-ciment",
  "travertin-romain-classique-resine-transparente",
];

export function whiteFloorMarbleLayerUrl(slug: string): string {
  return `${BLOB_LAYERS_BASE}/kitchen/white/floor-${slug}.webp`;
}
