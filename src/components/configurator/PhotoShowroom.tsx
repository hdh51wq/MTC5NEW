"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import NextImage from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/lib/i18n/routing";
import GhostButton from "@/components/common/GhostButton";
import { useQuoteBasket } from "@/components/devis/QuoteBasketContext";
import { flyQuoteArrow } from "@/lib/flyQuoteArrow";
import {
  LectureBanner,
  SceneActions,
} from "@/components/configurator/SceneActions";
import {
  downloadSceneImage,
  isLectureSearch,
  plainSceneHref,
  readSceneSearch,
} from "@/lib/configurator/sceneShare";
import { configuratorMarbles } from "@/data/configuratorMarbles";
import {
  BACKSPLASH_OPTIONS,
  backsplashLayerUrl,
  backsplashThumbUrl,
  type BacksplashOption,
  type KitchenBacksplashScene,
} from "@/data/backsplashOptions";
import {
  KITCHEN_CABINETRY_WOODS,
  cabinetryWoodLayerUrl,
} from "@/data/kitchenCabinetryWoods";
import {
  TABLES_MARBLES_JSON_URL,
  BLOB_LAYERS_BASE,
  type DynamicTablesMarble,
  type TablesMarbleCategory,
} from "@/lib/admin/marbles";
import type { Locale, Product } from "@/types/content";
import { localized } from "@/types/content";
// Entry-lag fix (2026-12-14): picker circles/cards must not download the
// full upscaled stone textures (avg ~445 KB each for a 45 px circle).
// Route local textures through the Next image optimizer at thumb size.
function pickerThumb(src: string, width: number): string {
  if (!src.startsWith("/")) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;
}

import KitchenSceneComposer, {
  BL5814_KITCHEN_CONFIG,
  CABINETRY_OPTIONS,
  KITCHEN_FLOOR_OPTIONS,
  KITCHEN_WALL_OPTIONS,
  WHITE_CABINETRY_OPTIONS,
  WHITE_KITCHEN_CONFIG,
  WHITE_KITCHEN_FLOOR_OPTIONS,
  WHITE_KITCHEN_WALL_OPTIONS,
  WOOD_CABINETRY_OPTIONS,
  WOOD_KITCHEN_CONFIG,
  WOOD_KITCHEN_FLOOR_OPTIONS,
} from "@/components/configurator/KitchenSceneComposer";
import TablesSceneComposer, {
  FLOOR_OPTIONS,
  WALL_OPTIONS,
  OVAL_TABLES_CONFIG,
  OVAL_WALL_OPTIONS,
  OVAL_FLOOR_OPTIONS,
  type SurfaceOption,
} from "@/components/configurator/TablesSceneComposer";
import OvalTable3DViewer from "@/components/configurator/OvalTable3DViewer";
import DiningTable3DViewer from "@/components/configurator/DiningTable3DViewer";
import WaterfallIslandSink3DViewer from "@/components/configurator/WaterfallIslandSink3DViewer";
import WaterfallIslandPanel3DViewer from "@/components/configurator/WaterfallIslandPanel3DViewer";

// Scenes: the showroom is shared by the kitchen pages
// (configurateur-cuisine / configurateur-photo) and the tables page
// (configurateur-tables). The kitchen scene is the bl5814 photo with
// a surface-only marble LAYER (2026-11-14): the base is the original
// photo, and the marble is a small transparent layer drawn on top of
// it (one layer per marble, extracted from the AI photo with the
// user's own mask), then the cabinetry, floor and wall are composited
// live on top (KitchenSceneComposer) from the user's own masks, fixed
// in the mask editor v2 with the ruler (green = cabinetry, blue =
// floor, red = marble, yellow = walls). The AI variants are no longer
// the base — the room is 100% the original photo. Mask work lives in
// ~/workspace/sam-bl5814/ (mask_*_v3.png, marble_layer_*.webp).
// The tables scene (2026-11-14, new dining photo) is the same layer
// system as the kitchen: the base is the original photo, and the marble
// is a small transparent layer drawn on top of it (one layer per marble,
// extracted from the AI photo with the user's own mask, v2 with the far
// strip fixed), then the wall and floor are composited live on top
// (TablesSceneComposer) from the user's own masks. The AI variants are
// no longer the base — the room is 100% the original photo. Mask work
// lives in ~/workspace/sam-tables-new/.
// Both scenes wire the same four test marbles — Calacatta (default),
// Noir Aziza, Gris Bardiglio, Onyx Miel.
export type PhotoShowroomScene = "kitchen" | "kitchen-white" | "kitchen-wood" | "tables" | "tables-oval";

type SceneConfig = {
  referenceImage: string;
  swapImageFor: (slug: string) => string;
  // i18n namespace for title, description, surfacesNote,
  // referenceAlt and referenceCaption ("configurator" for the kitchen,
  // "configuratorTables" for the tables page).
  textNamespace: "configurator" | "configuratorTables";
  // Intro line under the title (the component's own copy).
  intro: { fr: string; en: string };
};

// bl5814 vein-continuity fix (2026-11-19): these 7 marbre were
// regenerated with a stronger one-slab instruction and published
// under -v2 Blob paths (see the kitchen scene's swapImageFor).
// Fixes round 2 (2026-11-22): Labrador Bleu + Labrador Noir 2
// (small-grain fix) and Travertin Navona + Navona Résine
// Transparente (continuous-pore fix) join the -v2 set.
const BL5814_V2_SLUGS = new Set([
  "marbre-noir-aziza",
  "marbre-azul-macaubas",
  "marbre-galaxy",
  "marbre-gioa-blanc",
  "marbre-gioa-classique",
  "marbre-noir-portoro",
  "marbre-noir-portoro-2",
  "marbre-jaune-sienna",
  "granit-labrador-bleu",
  "granit-labrador-noir-2",
  "travertin-navona",
  "travertin-navona-resine-transparente",
]);

// Stones whose fixed layer lives under a version other than -v2
// (2026-11-22): Travertin Navona 2 needed a second fix round —
// v3 fixed the continuity but the pores came out too dark, v4
// kept the continuity with subtle pores. Consulted first by
// the kitchen scene's swapImageFor.
// Crédence (kitchen 1 only, user 2026-12-05): keep only 6 of the 48
// backsplash options — 03 Antique White Arabesque, 14 Carrara
// Herringbone, 18 Dove Gray Arabesque, and the last 3 (46 Whisper
// White Arabesque, 47 Hexagone Blanc Marbre, 48 Chevrons Blanc
// Marbre). White and wood kitchens keep all 48.
const BL5814_BACKSPLASH_IDS = new Set([
  "03-antique-white-arabesque",
  "14-carrara-herringbone",
  "18-dove-gray-arabesque",
  "46-whisper-white-arabesque",
  "47-hexagone-blanc-marbre",
  "48-chevrons-blanc-marbre",
]);

const BL5814_LAYER_VERSIONS: Record<string, string> = {
  "travertin-navona-2": "-v4",
  // Kitchen 1 layer fixes (2026-12-05, texture-anchored re-renders via
  // Muse's built-in image tool — no fal.ai/Gemini key needed; layers
  // extracted with mask_marble_v4.png at 1024x772):
  // Botticino white spots smaller; Khadel Gris dark spots smaller;
  // Jurassic veins continuous over the edge to the waterfall;
  // Gioa Classique matched to its texture (fine web veins, soft
  // clouds); Noir Portoro gold veins/patches smaller; Travertin Noce
  // black holes smaller (v2, user picked the near-smooth version over
  // the small-visible-holes v3).
  // Granit fixes (2026-12-05, texture-anchored, real-life scale — veins
  // and grain smaller): Black Cosmic v2 (kept as first rendered);
  // Baltic Brown v3 (everything smaller); Gris Perla v4 (black
  // speckles tiny pinpricks); Jaune Topaze v5 (dark speckles barely
  // visible); Rosa Porrino v3 (finer speckle); Bleu Sodalite v2
  // (user picked v2 over the finer v3).
  // Onyx fixes (2026-12-05, texture-anchored, everything smaller):
  // Onyx Blanc v2 (almost plain white, faint clouds); Onyx Bleu v2
  // (pale blue, small white patches, one thin vein); Onyx Fantastique
  // v3 (bands much thinner); Onyx Rose v2 (pale pink, small soft
  // white patches).
  "marbre-botticino": "-v2",
  "marbre-khadel-gris": "-v2",
  "marbre-jurassic": "-v2",
  "marbre-gioa-classique": "-v3",
  "marbre-noir-portoro": "-v3",
  "travertin-noce": "-v2",
  "granit-baltic-brown": "-v2",
  "granit-black-cosmic": "-v2",
  "granit-gris-perla": "-v2",
  "granit-jaune-topaze": "-v2",
  "granit-rosa-porrino": "-v2",
  "granit-bleu-sodalite": "-v2",
  "onyx-blanc": "-v2",
  "onyx-bleu": "-v2",
  "onyx-fantastique": "-v2",
  "onyx-rose": "-v2",
};

// White kitchen Labrador fix (2026-11-22): Labrador Bleu +
// Labrador Noir 2 were regenerated with the Labrador Noir white
// render as a scale reference (small fine grain, like Noir) and
// published under -v2 Blob paths. Consulted first by the white
// kitchen scene's swapImageFor.
const WHITE_LAYER_VERSIONS: Record<string, string> = {
  "granit-labrador-bleu": "-v2",
  "granit-labrador-noir-2": "-v2",
  // White granit fine-texture fixes (2026-12-06, user-approved renders):
  // Baltic v2 (small brown speckle, no big blobs), Gris Perla v2
  // (pinpricks), Jaune Topaze v2 (fine golden speckle), Rosa Porrino
  // v2 (fine pink-beige speckle), Bleu Sodalite v2 (thin white veins).
  "granit-baltic-brown": "-v3",
  "granit-gris-perla": "-v3",
  "granit-jaune-topaze": "-v3",
  "granit-rosa-porrino": "-v3",
  "granit-bleu-sodalite": "-v2",
  // White kitchen plan de travail fix (2026-12-06, user-approved renders):
  // for these 35 stones the back counters stayed white while the island
  // switched. Each layer is a strip-swap: the CURRENT island pixels are
  // kept byte-identical, only the back-counter strips (16,804 px) come
  // from the new render. Baltic + Rosa Porrino go to -v3 (they were
  // already -v2 from the granit batch above); the rest are -v2.
  "marbre-noir-aziza": "-v2",
  "marbre-black-marquina": "-v2",
  "marbre-noir-portoro": "-v2",
  "marbre-marron-emperador": "-v2",
  "marbre-azul-macaubas": "-v2",
  "marbre-bronze-armani": "-v2",
  "marbre-dark-emperador": "-v2",
  "marbre-grey-foussana": "-v2",
  "marbre-jaune-imperador": "-v2",
  "marbre-jaune-sienna": "-v2",
  "marbre-khadel-clair": "-v2",
  "marbre-khadel-gris-clair": "-v2",
  "marbre-khadel-gris": "-v2",
  "marbre-marron-imperador-light": "-v2",
  "marbre-noir-portoro-2": "-v2",
  "marbre-rouge-alicante": "-v2",
  "marbre-serpagenti": "-v2",
  "marbre-thela-gris": "-v2",
  "marbre-vert-guatemala": "-v2",
  "granit-black-cosmic": "-v2",
  "granit-black-galaxy": "-v2",
  "granit-labrador-bleu-1": "-v2",
  "granit-labrador-noir": "-v2",
  "granit-noir-absolu": "-v2",
  "granit-orissa-bleu": "-v2",
  "travertin-noce": "-v3",
  "travertin-romain-classique-resine-transparente": "-v3",
  "onyx-bleu": "-v2",
  "onyx-fantastique": "-v2",
  "onyx-vert": "-v2",
  "onyx-vert-perse": "-v2",
  "patagonia": "-v2",
  // White kitchen 12-stone fix (2026-12-14, user-approved renders):
  // Botticino zoomed out; Romain Classique RT / Romain Navona RT /
  // Travertin Noce smaller black points; veins up-to-down on the island
  // side faces for those four; back plan de travail strip-swaps (island
  // kept) for Romain Classique mastiqué, Jaune Topaze, Gris Perla,
  // Onyx Rose, Onyx Vert du Pakistan crosscut, Thela Beige, Zebrino,
  // Galaxy. Stones already on -v2 move to -v3 above.
  "marbre-botticino": "-v2",
  "travertin-navona-2": "-v2",
  "travertin-romain-classique-ciment": "-v2",
  "onyx-rose": "-v2",
  "onyx-vert-pakistan": "-v2",
  "marbre-thela-beige": "-v2",
  "marbre-zebrino": "-v2",
  "marbre-galaxy": "-v2",
};

// Wood kitchen Labrador fix (2026-11-22): Labrador Bleu +
// Labrador Noir 2 were regenerated with the Labrador Noir wood
// render as a scale reference (small fine grain, like Noir) and
// published under -v2 Blob paths. Consulted first by the wood
// kitchen scene's swapImageFor.
const WOOD_LAYER_VERSIONS: Record<string, string> = {
  "granit-labrador-bleu": "-v2",
  "granit-labrador-noir-2": "-v2",
  // Wood kitchen 12-stone redo (2026-12-14, user-approved renders):
  // Zebrino / Serpagenti / Travertin Noce veins run down the waterfall
  // side; Botticino + Labrador Bleu 1 / Rosa Porrino / Baltic Brown /
  // Jaune Topaze / Gris Perla / Bleu Sodalite zoomed out (finer grain);
  // Romain Classique RT / Navona RT / Travertin Noce black points much
  // smaller. All published as -v2 layers.
  "marbre-zebrino": "-v2",
  "marbre-serpagenti": "-v2",
  "travertin-noce": "-v2",
  "marbre-botticino": "-v2",
  "granit-labrador-bleu-1": "-v2",
  "granit-rosa-porrino": "-v2",
  "granit-baltic-brown": "-v2",
  "granit-jaune-topaze": "-v2",
  "granit-gris-perla": "-v2",
  "granit-bleu-sodalite": "-v2",
  // Wood kitchen travertin redo (2026-12-14, user-approved renders):
  // every travertin except Travertin Noce (already -v2 above) with the
  // veins/bands running down the waterfall side and much smaller black
  // points. The two Résine Transparente stones move from -v2 to -v3.
  "travertin-romain-classique-ciment": "-v2",
  "travertin-romain-classique-resine-transparente": "-v3",
  "travertin-classique": "-v2",
  "travertin-navona-2": "-v2",
  "travertin-navona": "-v2",
  "travertin-navona-resine-transparente": "-v3",
};

// Oval table versioned layers: Galaxy's batch-2 fix (2026-11-18, light,
// matching its texture file) and the Labrador Bleu + Noir 2 small-grain
// fixes (2026-11-22, regenerated with the Labrador Noir oval render as
// a scale reference) live under -v2 Blob paths — Blob serves
// max-age=30d, so a corrected layer is published under a NEW path,
// never by overwriting the visible layer in place. Consulted first
// by the oval table scene's swapImageFor.
const OVAL_LAYER_VERSIONS: Record<string, string> = {
  "marbre-galaxy": "-v3",
  "granit-labrador-bleu": "-v2",
  "granit-labrador-noir-2": "-v2",
  // Oval granit fine-texture fixes (2026-12-06, user-approved renders):
  // Gris Perla v2 (pinprick speckles), Jaune Topaze v3 (fine speckle
  // on the top, like the legs), Rosa Porrino v3 (fine speckle on the
  // top, no large dark patches), Bleu Sodalite v2 (thin white veins).
  "granit-gris-perla": "-v2",
  "granit-jaune-topaze": "-v2",
  "granit-rosa-porrino": "-v2",
  "granit-bleu-sodalite": "-v2",
  // Oval Travertin Noce fix (2026-12-06, user-approved v3 render):
  // both legs now show horizontal wavy bands (the left leg had
  // vertical streaks) and the top's black spots are tiny pinpricks.
  "travertin-noce": "-v2",
  // Oval vein removal (2026-12-06, user-approved renders): Thela Beige
  // and Crema Marfil re-rendered plain, veins removed from top + legs.
  "marbre-thela-beige": "-v2",
  "marbre-crema-marfil": "-v2",
  // 2026-12-19 oval round: Gioa like user slab, Galaxy/Blanc de
  // Blanc redone, Botticino zoom strong, Zebrino legs up-down,
  // travertine black points smaller, Crystalus red removed.
  "marbre-gioa-classique": "-v2",
  "marbre-blanc-de-blanc": "-v2",
  "marbre-botticino": "-v2",
  "marbre-zebrino": "-v2",
  "travertin-romain-classique-ciment": "-v2",
  "travertin-romain-classique-resine-transparente": "-v2",
  "travertin-navona-2": "-v2",
  "quartzite-crystalus": "-v2",
};

// Dining pedestal layer (2026-11-23): the pedestal is a second,
// independent marble surface on the dining table — the visitor picks
// the tabletop marble (linked: the pedestal follows) or a different
// marble for the pedestal alone. One pedestal layer per hero,
// extracted with the user's v1 pedestal mask
// (~/workspace/sam-tables-new/mask_pedestal_user_v1.png, 109,179 px,
// zero overlap with the tabletop mask). Client-added marbles have no
// pedestal layer yet — the composer leaves the photo's grey pedestal
// when the layer 404s (same as before this surface existed).
// Dining granit fine-texture batch (2026-12-06, user-approved): 7 granits
// re-rendered finer (Baltic v4, Gris Perla v2, Jaune Topaze v3,
// Labrador Bleu 1 v3, Labrador Noir 2 v2, Rosa Porrino v2,
// Bleu Sodalite v2), tabletop + pedestal from the same render so the
// two surfaces match. Versioned -v2 paths, consulted by both the
// dining swapImageFor and the pedestal URL below.
const DINING_LAYER_VERSIONS: Record<string, string> = {
  // 2026-12-19: granit legs matched to tops (v3); Botticino zoomed
  // out strong; Crystalus red spots removed.
  "granit-baltic-brown": "-v3",
  "granit-gris-perla": "-v3",
  "granit-jaune-topaze": "-v3",
  "granit-labrador-bleu-1": "-v3",
  "granit-labrador-noir-2": "-v3",
  "granit-rosa-porrino": "-v3",
  "granit-bleu-sodalite": "-v2",
  "marbre-botticino": "-v2",
  "quartzite-crystalus": "-v2",
};

const pedestalLayerUrl = (slug: string) =>
  `${BLOB_LAYERS_BASE}/tables/dining/pedestal-${slug}${DINING_LAYER_VERSIONS[slug] ?? ""}.webp`;

const SCENES: Record<PhotoShowroomScene, SceneConfig> = {
  kitchen: {
    referenceImage:
      "/configurateur/photo-kitchen/bl5814/bl5814-original.webp",
    // Kitchen (2026-11-14, layer system; layers moved to Blob
    // 2026-11-18): the swap is a small transparent marble layer
    // (1024x772, ~32-50 KB) served from the Vercel Blob store, NOT
    // a full AI photo. The composer draws it on top of the original
    // photo. No next/image optimisation — the layers are already at
    // the canvas size and tiny, and the optimiser would re-encode
    // the transparency.
    // Vein-continuity fix (2026-11-19): 7 marbre were regenerated
    // with a stronger one-slab-wrapped-around-the-edge instruction
    // (Noir Aziza, Azul Macaubas, Galaxy, Gioa Blanc, Gioia
    // Classique, Noir Portoro, Noir Portoro 2). Like the oval Galaxy
    // fix, the new layers are published under NEW -v2 paths — Blob
    // serves max-age=30d, so overwriting at the same URL can stay
    // invisible. The original paths still hold the old layers.
    swapImageFor: (slug: string) => {
      const version = BL5814_LAYER_VERSIONS[slug];
      if (version)
        return `${BLOB_LAYERS_BASE}/kitchen/bl5814/marble-${slug}${version}.webp`;
      return BL5814_V2_SLUGS.has(slug)
        ? `${BLOB_LAYERS_BASE}/kitchen/bl5814/marble-${slug}-v2.webp`
        : `${BLOB_LAYERS_BASE}/kitchen/bl5814/marble-${slug}.webp`;
    },
    textNamespace: "configurator",
    intro: {
      fr: "Choisissez un marbre pour voir la cuisine avec ce plan de travail. La photo montre le rendu avec le marbre choisi — changez aussi les meubles, le mur et le sol pour imaginer votre cuisine.",
      en: "Choose a marble to see the kitchen with that worktop. The photo shows the render with your chosen marble — also change the cabinetry, the wall and the floor to imagine your kitchen.",
    },
  },
  tables: {
    referenceImage: "/configurateur/photo-tables/dining/dining-original.webp",
    // Tables (2026-11-14, layer system; layers moved to Blob
    // 2026-11-18): the swap is a small transparent marble layer
    // (1024x1024, ~16-23 KB) served from the Vercel Blob store, NOT
    // a full AI photo. The composer draws it on top of the original
    // photo. No next/image optimisation — the layers are already at
    // the canvas size and tiny, and the optimiser would re-encode
    // the transparency.
    swapImageFor: (slug: string) =>
      `${BLOB_LAYERS_BASE}/tables/dining/marble-${slug}${DINING_LAYER_VERSIONS[slug] ?? ""}.webp`,
    textNamespace: "configuratorTables",
    intro: {
      fr: "Choisissez un marbre pour voir la table avec ce plateau et ce pied. La photo montre le rendu avec le marbre choisi — le pied suit le plateau, sauf si vous choisissez un autre marbre pour lui — et changez aussi le mur et le sol pour imaginer votre table.",
      en: "Choose a marble to see the table with that top and pedestal. The photo shows the render with your chosen marble — the pedestal follows the top, unless you pick a different marble for it — and also change the wall and the floor to imagine your table.",
    },
  },
  // Oval table (2026-11-18, scene 2): the same layer system, on the
  // square oval photo (1280x1280). The marble layers are the
  // user-approved heroes (Calacatta, Gris Bardiglio, Onyx Miel),
  // extracted with the user's v1 marble mask — the tabletop AND the
  // two marble slab legs. The wall and floor are composited live
  // (TablesSceneComposer, oval config) from the user's v1 masks.
  // Mask work lives in ~/workspace/sam-tables-scene2/. Layers moved
  // to Blob 2026-11-18.
  "tables-oval": {
    referenceImage: "/configurateur/photo-tables/oval/oval-original.webp",
    // Versioned layers live under -v2 paths (OVAL_LAYER_VERSIONS
    // above) — Blob serves max-age=30d, so a fix must be published
    // under a NEW path, never by overwriting the visible layer in
    // place.
    swapImageFor: (slug: string) => {
      const version = OVAL_LAYER_VERSIONS[slug];
      return version
        ? `${BLOB_LAYERS_BASE}/tables/oval/marble-${slug}${version}.webp`
        : `${BLOB_LAYERS_BASE}/tables/oval/marble-${slug}.webp`;
    },
    textNamespace: "configuratorTables",
    intro: {
      fr: "Choisissez un marbre pour voir cette table ovale avec ce plateau et ces pieds. La photo montre le rendu avec le marbre choisi — changez aussi le mur et le sol pour imaginer votre table.",
      en: "Choose a marble to see this oval table with that top and legs. The photo shows the render with your chosen marble — also change the wall and the floor to imagine your table.",
    },
  },
  // White kitchen (2026-11-17, scene 2): the same layer system as
  // the bl5814 kitchen, on the square white photo (1080x1080). The
  // marble layers are the v2 continuous-vein layers (user-approved),
  // extracted with the user's v1 marble mask. The cabinetry, floor
  // and wall are composited live (KitchenSceneComposer, white config)
  // from the user's v1 masks. Mask work lives in
  // ~/workspace/sam-kitchen-new-scenes/. Layers moved to Blob
  // 2026-11-18.
  "kitchen-white": {
    referenceImage: "/configurateur/photo-kitchen/white/white-original.webp",
    // Labrador fix (2026-11-22): Labrador Bleu + Labrador Noir 2
    // live under -v2 paths (WHITE_LAYER_VERSIONS above) — Blob
    // serves max-age=30d, so a fix must be published under a NEW
    // path, never by overwriting the visible layer in place.
    swapImageFor: (slug: string) => {
      const version = WHITE_LAYER_VERSIONS[slug];
      return version
        ? `${BLOB_LAYERS_BASE}/kitchen/white/marble-${slug}${version}.webp`
        : `${BLOB_LAYERS_BASE}/kitchen/white/marble-${slug}.webp`;
    },
    textNamespace: "configurator",
    intro: {
      fr: "Choisissez un marbre pour voir cette cuisine blanche avec ce plan de travail. La photo montre le rendu avec le marbre choisi — changez aussi les meubles, la crédence et le sol pour imaginer votre cuisine.",
      en: "Choose a marble to see this white kitchen with that worktop. The photo shows the render with your chosen marble — also change the cabinetry, the backsplash and the floor to imagine your kitchen.",
    },
  },
  // Wood kitchen (2026-11-17, scene 3): the same layer system, on
  // the portrait wood photo (896x1200). The marble layers are the
  // continuous-vein heroes (user-approved), extracted with the user's
  // v1 marble mask. The cabinetry and floor are composited live
  // (KitchenSceneComposer, wood config) from the user's v1 masks.
  // There is NO wall surface here (the user left no walls mask — the
  // backsplash is marble), so the intro mentions only the cabinetry
  // and the floor, and the wall control is hidden for this scene.
  // Layers moved to Blob 2026-11-18.
  "kitchen-wood": {
    referenceImage: "/configurateur/photo-kitchen/wood/wood-original.webp",
    // Labrador fix (2026-11-22): Labrador Bleu + Labrador Noir 2
    // live under -v2 paths (WOOD_LAYER_VERSIONS above) — Blob
    // serves max-age=30d, so a fix must be published under a NEW
    // path, never by overwriting the visible layer in place.
    swapImageFor: (slug: string) => {
      const version = WOOD_LAYER_VERSIONS[slug];
      return version
        ? `${BLOB_LAYERS_BASE}/kitchen/wood/marble-${slug}${version}.webp`
        : `${BLOB_LAYERS_BASE}/kitchen/wood/marble-${slug}.webp`;
    },
    textNamespace: "configurator",
    intro: {
      fr: "Choisissez un marbre pour voir cette cuisine en bois avec ce plan de travail. La photo montre le rendu avec le marbre choisi — changez aussi les meubles et le sol pour imaginer votre cuisine.",
      en: "Choose a marble to see this wood kitchen with that worktop. The photo shows the render with your chosen marble — also change the cabinetry and the floor to imagine your kitchen.",
    },
  },
};
// Kitchen 1 (bl5814) picker, catalogue (browse) order, 2026-12-07 —
// 88 stones: the 3 with no card home are out (Dark Emperador, Khadel
// Gris Clair, Travertin Navona Résine Transparente); marbre-noce stays
// out, as before (91 → 88).
// NOTE: every slug here must also exist in CONFIGURATOR_MARBLE_SLUGS
// (src/data/configuratorMarbles.ts) — the picker resolves this list
// through configuratorMarbles and .filter(Boolean) silently drops any
// slug missing from that pool (the 2026-11-22 living-room 62-vs-92 incident).
const PROTOTYPE_SLUGS = [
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
  "marbre-green-forest",
  "marbre-gris-bardiglio",
  "marbre-grey-foussana",
  "marbre-jaune-de-valence",
  "marbre-jaune-imperador",
  "marbre-jaune-sienna",
  "marbre-jurassic",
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
] as const;
// Tables scene (dining): the 4 heroes + all 51 remaining marbre
// (2026-11-23, user-approved batch). The picker list is replaced on
// mount by tables-marbles.json when that fetch succeeds, so the JSON
// in Blob must carry the same 55 entries (see
// ~/workspace/sam-tables-new/tables-marbles-55.json).
// Dining picker, catalogue (browse) order, 2026-12-07 — 89 stones
// (the 3 with no card home are out).
const TABLES_SLUGS = [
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
  "marbre-green-forest",
  "marbre-gris-bardiglio",
  "marbre-grey-foussana",
  "marbre-jaune-de-valence",
  "marbre-jaune-imperador",
  "marbre-jaune-sienna",
  "marbre-jurassic",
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
] as const;

// Oval table (2026-11-18, scene 2): the 3 user-approved heroes
// (Calacatta, Gris Bardiglio, Onyx Miel) + batch 1 (2026-11-18,
// user-approved): the next 10 marbre in catalogue order. Noir Aziza
// was missing — its generation failed upstream (400, transient) —
// but the user explicitly asked to retry it (2026-11-18, 'we need
// it') and the retry succeeded first attempt, so it is now included
// (batch 3) in its catalogue position, right after Calacatta.
// Oval picker, catalogue (browse) order, 2026-12-07 — 89 stones
// (the 3 with no card home are out).
// NOTE: every slug here must also exist in CONFIGURATOR_MARBLE_SLUGS
// (src/data/configuratorMarbles.ts) — the picker resolves this list
// through configuratorMarbles and .filter(Boolean) silently drops any
// slug missing from that pool (the 2026-11-22 living-room 62-vs-92 incident).
const OVAL_SLUGS = [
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
  "marbre-green-forest",
  "marbre-gris-bardiglio",
  "marbre-grey-foussana",
  "marbre-jaune-de-valence",
  "marbre-jaune-imperador",
  "marbre-jaune-sienna",
  "marbre-jurassic",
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
] as const;

// White kitchen (2026-11-17, scene 2): the 3 user-approved v2
// continuous-vein heroes, plus batch 1 and batch 2.
// White kitchen picker, catalogue (browse) order, 2026-12-07 —
// 88 stones: the 3 with no card home are out; marbre-noce stays
// out, as before (91 → 88).
// NOTE: every slug here must also exist in CONFIGURATOR_MARBLE_SLUGS
// (src/data/configuratorMarbles.ts) — the picker resolves this list
// through configuratorMarbles and .filter(Boolean) silently drops any
// slug missing from that pool (the 2026-11-22 living-room 62-vs-92 incident).
const WHITE_SLUGS = [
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
  "marbre-green-forest",
  "marbre-gris-bardiglio",
  "marbre-grey-foussana",
  "marbre-jaune-de-valence",
  "marbre-jaune-imperador",
  "marbre-jaune-sienna",
  "marbre-jurassic",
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
] as const;

// Wood kitchen (2026-11-17, scene 3): the 3 user-approved
// continuous-vein heroes, extracted with the user's v1 marble mask.
// Batch 1 (2026-11-19): +16 marbre, same mask — the Noir Aziza
// retry SUCCEEDED here (as it did for the oval and white kitchens),
// so the old "must not be repeated" note no longer applies.
// Wood kitchen picker, catalogue (browse) order, 2026-12-07 —
// 89 stones (the 3 with no card home are out).
const WOOD_SLUGS = [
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
  "marbre-green-forest",
  "marbre-gris-bardiglio",
  "marbre-grey-foussana",
  "marbre-jaune-de-valence",
  "marbre-jaune-imperador",
  "marbre-jaune-sienna",
  "marbre-jurassic",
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
] as const;

// Marble picker grouping (2026-11-15, both scenes): the picker groups
// the marbles by stone type, in this order, with a search box and a
// type filter on top. Module level (not inside the component) so the
// useMemo deps that use them stay stable.
const MARBLE_TYPE_ORDER: Array<Product["productType"]> = [
  "marbre",
  "travertin",
  "onyx",
  // Quartzite added 2026-11-22 with the 30 new stones. The picker groups
  // by this list — a type missing here is counted in "Tous" but never
  // shown in any group (the bl5814 92-vs-88 incident: the 4 quartzite
  // stones resolved fine but had no group, so the page showed 88).
  "quartzite",
  "granit",
  "patagonia",
  "autre",
];

const MARBLE_TYPE_LABELS: Record<
  Product["productType"],
  { fr: string; en: string }
> = {
  marbre: { fr: "Marbre", en: "Marble" },
  granit: { fr: "Granit", en: "Granite" },
  travertin: { fr: "Travertin", en: "Travertine" },
  onyx: { fr: "Onyx", en: "Onyx" },
  patagonia: { fr: "Patagonia", en: "Patagonia" },
  quartzite: { fr: "Quartzite", en: "Quartzite" },
  autre: { fr: "Autre", en: "Other" },
};

// TEST PROTOTYPE (2026-11-15): dynamic tables marbles (client
// self-service). A JSON entry from the Blob store becomes a full
// catalogue Product so the picker, the marble name label and the quote
// basket all work exactly as for the built-in heroes. The tag/category
// follow the entry's category.
const TABLES_CATEGORY_LABEL: Record<
  TablesMarbleCategory,
  { fr: string; en: string }
> = {
  marbre: { fr: "Marbre", en: "Marble" },
  granit: { fr: "Granit", en: "Granite" },
  travertin: { fr: "Travertin", en: "Travertine" },
  patagonia: { fr: "Patagonia", en: "Patagonia" },
  onyx: { fr: "Onyx", en: "Onyx" },
  autre: { fr: "Pierre", en: "Stone" },
};

function dynamicTablesMarbleToProduct(entry: DynamicTablesMarble): Product {
  const label =
    TABLES_CATEGORY_LABEL[entry.category] ?? TABLES_CATEGORY_LABEL.autre;
  return {
    id: entry.slug,
    slug: entry.slug,
    productType: entry.category,
    color: entry.color ?? "multicolore",
    image: entry.textureUrl,
    images: [entry.textureUrl],
    name: { fr: entry.nameFr, en: entry.nameEn },
    tag: label,
    category: label,
    description: {
      fr: "Marbre ajouté depuis l'admin — proposé en dalles et en ouvrages sur mesure.",
      en: "Marble added from the admin — available in slabs and made-to-measure work.",
    },
    finish: { fr: "Finition sur demande", en: "Finish on request" },
  };
}

export default function PhotoShowroom({
  locale,
  scene = "kitchen",
}: {
  locale: Locale;
  scene?: PhotoShowroomScene;
}) {
  const t = useTranslations("configurator.tool");
  const tConfig = useTranslations("configurator");
  const tTables = useTranslations("configuratorTables");
  const config = SCENES[scene];
  // Tables scene (2026-11-10): the dining-table photo is square
  // (1:1), so the wide landscape frame cropped ~17% of its height
  // (top of the art print and window, chair legs and pedestal base).
  // The tables frame is therefore square — the photo's own aspect —
  // so the whole photo shows uncropped, centred in its grid column
  // and capped to the same viewport-height budget as the sidebar.
  // The kitchen photo (4:3) keeps the wide frame unchanged.
  const isTables = scene === "tables";
  // Oval table (2026-11-18, scene 2): the same tables panel and
  // composer as the dining scene, but with the oval's own marble
  // list, wall/floor options and composer config. isTablesScene
  // covers both tables scenes wherever they share UI (frame, cap,
  // composer branch, panel); isTables stays dining-only (dynamic
  // Blob fetch, TABLES_SLUGS, dining hotspots).
  const isOvalTable = scene === "tables-oval";
  const isTablesScene = isTables || isOvalTable;
  // Oval 3D view + panel tabs (2026-11-24, prototype port): the oval
  // scene gets a Photo / Modèle 3D viewer switch and a one-list-at-a-
  // time panel (Marbre / Mur / Sol / Finition). The 3D viewer mounts
  // on first activation and stays mounted (hidden) after that, so
  // switching back is instant and the photo composer stays mounted
  // too (download keeps working from the 3D view).
  const [ovalView, setOvalView] = useState<"photo" | "3d">("photo");
  const [oval3dMounted, setOval3dMounted] = useState(false);
  const openOval3d = () => {
    setOval3dMounted(true);
    setOvalView("3d");
  };
  // Dining 3D view (2026-11-24, user request): the same Photo /
  // Modèle 3D switch as the oval, for the dining scene — the 3D
  // model is built from the user's labradorite pedestal sheet
  // (280×110×5 top, 100×70×70 barrel block base).
  const [diningView, setDiningView] = useState<"photo" | "3d">("photo");
  const [dining3dMounted, setDining3dMounted] = useState(false);
  const openDining3d = () => {
    setDining3dMounted(true);
    setDiningView("3d");
  };
  // The switcher tiles below the scene serve both tables scenes.
  const tablesView = isOvalTable ? ovalView : diningView;
  const openTables3d = isOvalTable ? openOval3d : openDining3d;
  const showTablesPhoto = () => {
    if (isOvalTable) setOvalView("photo");
    else setDiningView("photo");
  };
  // White kitchen 3D view (2026-11-24, user request): the same Photo /
  // Modèle 3D switch as the tables scenes, for the white kitchen —
  // the 3D model is the waterfall island built from the user's
  // orthographic sheet (250×110×91, 5 cm top slab, waterfall legs
  // both ends, 45° mitre, grain continuous over the mitre).
  const [whiteView, setWhiteView] = useState<"photo" | "3d">("photo");
  const [white3dMounted, setWhite3dMounted] = useState(false);
  const openWhite3d = () => {
    setWhite3dMounted(true);
    setWhiteView("3d");
  };
  const showWhitePhoto = () => {
    setWhiteView("photo");
  };
  // Wood kitchen 3D (2026-11-24, user request): Photo / Modèle 3D
  // switch as the white kitchen — the 3D model is the waterfall
  // island WITH SINK built from the user's orthographic sheet
  // (270×115×91, 5 cm top slab, 80×45 undermount sink cutout, tap
  // hole, timber cabinet body, waterfall legs both ends, 35 cm
  // seating overhang).
  const [woodView, setWoodView] = useState<"photo" | "3d">("photo");
  const [wood3dMounted, setWood3dMounted] = useState(false);
  const openWood3d = () => {
    setWood3dMounted(true);
    setWoodView("3d");
  };
  const showWoodPhoto = () => {
    setWoodView("photo");
  };
  // bl5814 kitchen 3D (2026-11-24, user request): Photo / Modèle 3D
  // switch as the white + wood kitchens — the 3D model is the
  // waterfall island WITH MARBLE PANEL built from the user's
  // orthographic sheet (270×115×91, 5 cm top slab, waterfall legs
  // both ends full depth, solid marble front panel 80 cm deep at
  // the back, 35 cm seating overhang open at the front, no sink).
  const [bl5814View, setBl5814View] = useState<"photo" | "3d">("photo");
  const [bl5814_3dMounted, setBl5814_3dMounted] = useState(false);
  const openBl5814_3d = () => {
    setBl5814_3dMounted(true);
    setBl5814View("3d");
  };
  const showBl5814Photo = () => {
    setBl5814View("photo");
  };
  const [ovalTab, setOvalTab] = useState<
    "marble" | "wall" | "floor" | "finish"
  >("marble");
  // Dining tab (2026-11-24, user request): the dining scene gets the
  // same one-list-at-a-time panel as the oval (Marbre / Mur / Sol).
  const [diningTab, setDiningTab] = useState<
    "marble" | "wall" | "floor" | "finish"
  >("marble");
  // Shared tab for both tables scenes — each scene keeps its own
  // state (so switching scenes keeps each tab), but the panel below
  // reads one alias.
  const tablesTab = isOvalTable ? ovalTab : diningTab;
  const setTablesTab = isOvalTable ? setOvalTab : setDiningTab;
  // White kitchen (2026-11-17, scene 2): same kitchen panel as
  // bl5814 (cabinetry + wall + floor), but the surface options are
  // the white scene's own lists (identity first, colours only — no
  // wood layers yet) and the composer gets the white config.
  const isWhiteKitchen = scene === "kitchen-white";
  // Wood kitchen (2026-11-17, scene 3): same kitchen panel, but the
  // surface options are the wood scene's own lists (identity first,
  // colours only) and the composer gets the wood config. There is NO
  // wall surface here (the user left no walls mask), so the wall
  // option list is empty and the Mur panel section is hidden.
  const isWoodKitchen = scene === "kitchen-wood";
  // White kitchen tab (2026-11-24, user request): the white scene
  // gets the same one-list-at-a-time panel as the tables scenes
  // (Marbre / Meubles / Crédence / Sol — no Mur tab since 2026-11-30,
  // the yellow wall band became the backsplash area; no Finition tab,
  // the finish stays Poli, like the oval).
  const [whiteTab, setWhiteTab] = useState<
    "marble" | "cabinetry" | "backsplash" | "floor" | "finish"
  >("marble");
  // Wood kitchen tab (2026-11-24, user request): the wood scene gets
  // the same one-list-at-a-time panel as the white kitchen, but with
  // NO wall tab — the wood scene has no wall surface (the user left
  // no walls mask).
  const [woodTab, setWoodTab] = useState<
    "marble" | "cabinetry" | "backsplash" | "floor" | "finish"
  >("marble");
  // bl5814 kitchen (scene 1, 2026-11-24, user request): the bl5814
  // scene gets the same one-list-at-a-time panel as the white
  // kitchen (Marbre / Meubles / Crédence / Mur / Sol — no Finition
  // tab, the finish stays Poli, like the oval). bl5814 HAS a wall
  // surface, like the white scene.
  const isBl5814Kitchen = scene === "kitchen";
  const [bl5814Tab, setBl5814Tab] = useState<
    "marble" | "cabinetry" | "backsplash" | "wall" | "floor" | "finish"
  >("marble");
  const cabinetryOptions = isWhiteKitchen
    ? WHITE_CABINETRY_OPTIONS
    : isWoodKitchen
      ? WOOD_CABINETRY_OPTIONS
      : CABINETRY_OPTIONS;
  const kitchenFloorOptions = isWhiteKitchen
    ? WHITE_KITCHEN_FLOOR_OPTIONS
    : isWoodKitchen
      ? WOOD_KITCHEN_FLOOR_OPTIONS
      : KITCHEN_FLOOR_OPTIONS;
  const kitchenWallOptions = isWhiteKitchen
    ? WHITE_KITCHEN_WALL_OPTIONS
    : KITCHEN_WALL_OPTIONS;
  // Title, description, surfaces note and reference labels come from
  // the scene's own namespace (kitchen: "configurator", tables:
  // "configuratorTables"). The rest of the tool copy (marble/finish
  // labels, add-to-quote, loading) is shared from "configurator.tool".
  const tText =
    config.textNamespace === "configuratorTables" ? tTables : tConfig;
  const referenceAlt =
    isTablesScene ? tTables("referenceAlt") : t("referenceAlt");
  const referenceCaption =
    isTablesScene
      ? tTables("referenceCaption")
      : t("referenceCaption");
  const surfacesNote =
    isTablesScene ? tTables("surfacesNote") : t("surfacesNote");
  const REFERENCE_IMAGE = config.referenceImage;
  const swapImageFor = config.swapImageFor;
  const activeLocale = useLocale() as Locale;
  const displayLocale = locale ?? activeLocale;

  // TEST PROTOTYPE (2026-11-15): dynamic tables marbles from the Blob
  // store. The tables picker starts with the 4 built-in heroes; on
  // mount it fetches tables-marbles.json and, if that succeeds, replaces
  // the list with the JSON entries (heroes + client-added marbles). If
  // the fetch fails for any reason, the 4 heroes stay — the page never
  // breaks. The kitchen is untouched (PROTOTYPE_SLUGS, hardcoded).
  const [tablesDynamic, setTablesDynamic] = useState<Product[] | null>(null);
  const [tablesLayerUrls, setTablesLayerUrls] = useState<
    Record<string, string>
  >({});

  const marbles = useMemo(
    () =>
      (scene === "tables"
        ? tablesDynamic ??
          TABLES_SLUGS.map((slug) =>
            configuratorMarbles.find((product) => product.slug === slug),
          )
        : scene === "tables-oval"
          ? OVAL_SLUGS.map((slug) =>
              configuratorMarbles.find((product) => product.slug === slug),
            )
        : scene === "kitchen-white"
          ? WHITE_SLUGS.map((slug) =>
              configuratorMarbles.find((product) => product.slug === slug),
            )
          : scene === "kitchen-wood"
            ? WOOD_SLUGS.map((slug) =>
                configuratorMarbles.find((product) => product.slug === slug),
              )
            : PROTOTYPE_SLUGS.map((slug) =>
                configuratorMarbles.find((product) => product.slug === slug),
              )
      ).filter((product): product is Product => Boolean(product)),
    [scene, tablesDynamic],
  );

  // Marble layer URL: a client-added marble's layer lives in Blob; the
  // 4 heroes use the built-in public/ paths. Kitchen is unchanged.
  const resolveLayerUrl = useCallback(
    (slug: string) =>
      scene === "tables"
        ? tablesLayerUrls[slug] ?? swapImageFor(slug)
        : swapImageFor(slug),
    [scene, tablesLayerUrls, swapImageFor],
  );

  // Calacatta is the default (approved first, 2026-11-09).
  const [selected, setSelected] = useState<Product>(
    marbles.find((product) => product.slug === "marbre-calacatta") ??
      marbles[0],
  );
  // Dining pedestal (2026-11-23): the pedestal's own marble. It
  // starts on the same stone as the tabletop (linked): picking a
  // tabletop marble sets the pedestal to the same stone; picking a
  // pedestal marble in the Pied section changes only the pedestal.
  const [selectedPedestal, setSelectedPedestal] = useState<Product>(
    marbles.find((product) => product.slug === "marbre-calacatta") ??
      marbles[0],
  );
  const handleSelectMarble = (product: Product) => {
    setSelected(product);
    // Dining only: the pedestal follows the tabletop (linked).
    // Kitchens and the oval are untouched (isTables is false there).
    if (isTables) setSelectedPedestal(product);
  };
  // The photograph shown: the swap for the selected marble (both
  // scenes: AI-generated from the original photo with the real
  // catalogue texture as reference — kitchen
  // ~/workspace/sam-bl5814/ai-kitchen/, tables ~/workspace/sam-tables/).
  // Tables: resolveLayerUrl returns the Blob layer for a client-added
  // marble, the built-in public/ layer for the 4 heroes.
  const displayImage = resolveLayerUrl(selected.slug);

  // TEST PROTOTYPE (2026-11-15): fetch the dynamic tables list (see the
  // state above). Runs once on mount for the tables scene only.
  useEffect(() => {
    if (scene !== "tables") return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `${TABLES_MARBLES_JSON_URL}?v=${Date.now()}`,
          { cache: "no-store" },
        );
        if (!res.ok) return;
        const data: unknown = await res.json();
        if (!Array.isArray(data) || data.length === 0) return;
        const entries = data.filter(
          (entry): entry is DynamicTablesMarble =>
            Boolean(entry) &&
            typeof entry === "object" &&
            typeof (entry as { slug?: unknown }).slug === "string" &&
            typeof (entry as { layerUrl?: unknown }).layerUrl === "string" &&
            typeof (entry as { textureUrl?: unknown }).textureUrl ===
              "string" &&
            // Marbre Noce removed site-wide (user 2026-12-13); the
            // dynamic tables JSON still carries it, so drop it here.
            (entry as { slug: string }).slug !== "marbre-noce",
        );
        if (entries.length === 0 || cancelled) return;
        setTablesDynamic(entries.map(dynamicTablesMarbleToProduct));
        const urls: Record<string, string> = {};
        for (const entry of entries) urls[entry.slug] = entry.layerUrl;
        setTablesLayerUrls(urls);
        // Keep the current selection, but point it at the dynamic entry
        // (same slug) so its name/thumbnail come from the list.
        setSelected((current) => {
          const match = entries.find((entry) => entry.slug === current.slug);
          return match ? dynamicTablesMarbleToProduct(match) : current;
        });
      } catch {
        // Fall back to the 4 built-in heroes.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [scene]);
  const [finish, setFinish] = useState<"lustre" | "ponceMat">("lustre");

  // Backsplash (2026-11-21): the 46 tile options for the kitchen
  // scenes only (the tables scenes have no backsplash surface).
  // Default is NONE — the strip keeps the selected marble, exactly as
  // before, until the visitor picks a backsplash. The layer URL is
  // per scene: bl5814 / white / wood.
  const isKitchenScene = !isTablesScene;
  const backsplashScene: KitchenBacksplashScene | null = isKitchenScene
    ? isWhiteKitchen
      ? "white"
      : isWoodKitchen
        ? "wood"
        : "bl5814"
    : null;
  const [selectedBacksplash, setSelectedBacksplash] =
    useState<BacksplashOption | null>(null);
  const [backsplashQuery, setBacksplashQuery] = useState("");
  const backsplashLayer = selectedBacksplash && backsplashScene
    ? backsplashLayerUrl(backsplashScene, selectedBacksplash.id)
    : null;
  const filteredBacksplashes = useMemo(() => {
    const base =
      backsplashScene === "bl5814"
        ? BACKSPLASH_OPTIONS.filter((option) =>
            BL5814_BACKSPLASH_IDS.has(option.id),
          )
        : BACKSPLASH_OPTIONS;
    const query = backsplashQuery.trim().toLowerCase();
    if (!query) return base;
    return base.filter((option) =>
      option.name.fr.toLowerCase().includes(query) ||
      option.name.en.toLowerCase().includes(query),
    );
  }, [backsplashQuery, backsplashScene]);

  // Marble picker search + type filter (2026-11-15, both scenes): a
  // search box filters by marble name (French or English,
  // case-insensitive) and the chips filter by stone type. The list
  // below is grouped by type in MARBLE_TYPE_ORDER. The selection
  // itself is untouched — filtering only hides options.
  const [marbleQuery, setMarbleQuery] = useState("");
  // Tables scenes + white + wood + bl5814 kitchens only (2026-11-24, user
  // request; dining 2026-11-24, white 2026-11-24, wood 2026-11-24,
  // bl5814 2026-11-24):
  // no "Tous" chip — the list defaults to Marbre.
  const [marbleTypeFilter, setMarbleTypeFilter] = useState<
    "all" | Product["productType"]
  >(isTablesScene || isWhiteKitchen || isWoodKitchen || isBl5814Kitchen ? "marbre" : "all");

  // Tables scenes + white + wood + bl5814 kitchens only (2026-11-24, user
  // request): if the visitor arrives on a tables or kitchen scene
  // with "all" selected (e.g. after another scene in the same
  // mount), switch the default to Marbre.
  useEffect(() => {
    if (
      (isTablesScene || isWhiteKitchen || isWoodKitchen || isBl5814Kitchen) &&
      marbleTypeFilter === "all"
    ) {
      setMarbleTypeFilter("marbre");
    }
  }, [isTablesScene, isWhiteKitchen, isWoodKitchen, isBl5814Kitchen, marbleTypeFilter]);

  // Counts per stone type present in the current list (for the filter
  // chips). Unfiltered by the search/type filter — a chip exists for
  // every type the list actually contains.
  const marbleTypeCounts = useMemo(() => {
    const counts = new Map<Product["productType"], number>();
    for (const product of marbles) {
      counts.set(product.productType, (counts.get(product.productType) ?? 0) + 1);
    }
    return counts;
  }, [marbles]);

  // Filtered + grouped marbles: the search matches the name in French
  // or English (case-insensitive), the chip restricts to one type.
  // Groups follow MARBLE_TYPE_ORDER and only groups with at least one
  // match are kept.
  const marbleGroups = useMemo(() => {
    const query = marbleQuery.trim().toLowerCase();
    const filtered = marbles.filter((product) => {
      if (marbleTypeFilter !== "all" && product.productType !== marbleTypeFilter) {
        return false;
      }
      if (!query) return true;
      return (
        product.name.fr.toLowerCase().includes(query) ||
        product.name.en.toLowerCase().includes(query)
      );
    });
    return MARBLE_TYPE_ORDER.map((type) => ({
      type,
      items: filtered.filter((product) => product.productType === type),
    })).filter((group) => group.items.length > 0);
  }, [marbles, marbleQuery, marbleTypeFilter]);

  // Tables scene (2026-11-11, new photo 2026-11-14): wall and floor
  // controls. The visitor changes the table marble, then the wall and
  // the floor — the three controls are independent and cumulative
  // (changing one never resets the others), because the wall/floor are
  // layers composited on top of whichever marble layer is showing.
  // Defaults reproduce the photo exactly: wall Gris #67615B (the
  // measured current wall) and floor Gris #897E76 (the measured
  // current floor), so the first paint is the photo itself. The
  // composer (TablesSceneComposer) applies the tint / wood layer live
  // on a canvas. The oval scene (2026-11-18) uses its own lists
  // (identity first, colours only — no wood layers yet) with its own
  // measured colours (wall Blanc #BFBDBC, floor Gris #AFA8A6).
  const tablesWallOptions = isOvalTable ? OVAL_WALL_OPTIONS : WALL_OPTIONS;
  const tablesFloorOptions = isOvalTable ? OVAL_FLOOR_OPTIONS : FLOOR_OPTIONS;
  const [wallOption, setWallOption] = useState<SurfaceOption>(
    tablesWallOptions[0],
  );
  const [floorOption, setFloorOption] = useState<SurfaceOption>(
    tablesFloorOptions[0],
  );

  // Kitchen scene (2026-11-12, walls added 2026-11-14): cabinetry,
  // floor and wall controls. Same pattern as the tables wall/floor:
  // the visitor changes the kitchen marble, then the cabinetry, the
  // floor and the wall — the four controls are independent and
  // cumulative (changing one never resets the others), because the
  // cabinetry/floor/wall are layers composited on top of the original
  // photo + the marble layer. Defaults reproduce the photo exactly:
  // cabinetry Chêne clair #A7846E (the measured current cabinetry),
  // floor Chêne clair #CDB7AC (the measured current floor) and wall
  // Blanc #E6DCD8 (the measured current wall), so the first paint is
  // the photo itself. The composer (KitchenSceneComposer) applies the
  // tint / wood layer live on a canvas. The wall control is the one
  // the user asked for in the 2026-11-14 layer workflow.
  const [cabinetryOption, setCabinetryOption] = useState<SurfaceOption>(
    cabinetryOptions[0],
  );
  const [kitchenFloorOption, setKitchenFloorOption] =
    useState<SurfaceOption>(kitchenFloorOptions[0]);
  const [kitchenWallOption, setKitchenWallOption] =
    useState<SurfaceOption>(kitchenWallOptions[0]);

  // Tables scene (2026-11-11) and kitchen scene (2026-11-12):
  // clickable surface indicators on the photo. Three hotspots —
  // marble, wall/cabinetry, floor — sit on the surfaces themselves
  // (positions verified against the masks, so each dot lands on its
  // surface and on nothing else). Clicking one shows the options for
  // that surface: it marks the hotspot active, scrolls the matching
  // sidebar section into view and highlights it for ~2 s, so the
  // visitor sees exactly what they can change there.
  type SurfaceId =
    | "marble"
    | "pedestal"
    | "wall"
    | "floor"
    | "cabinetry"
    | "backsplash";
  const [activeSurface, setActiveSurface] = useState<SurfaceId | null>(
    null,
  );
  const [highlighted, setHighlighted] = useState<SurfaceId | null>(null);
  // Hotspot labels (2026-11-23, user request): the name pill above
  // each dot is visible on arrival; clicking a hotspot hides THAT
  // hotspot's label (only its dot stays) until the page is refreshed
  // — the hidden set lives in component state, so a refresh (a fresh
  // mount) brings the names back.
  const [hiddenLabels, setHiddenLabels] = useState<Set<SurfaceId>>(
    new Set(),
  );
  // Download + share (2026-11-23): the scene wrapper holds the
  // composer's canvas (download exports it, watermarked); lecture
  // mode is a shared scene opened read-only (?lecture=1).
  const sceneWrapRef = useRef<HTMLDivElement>(null);
  const [lecture, setLecture] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const marbleSectionRef = useRef<HTMLDivElement>(null);
  const pedestalSectionRef = useRef<HTMLDivElement>(null);
  const wallSectionRef = useRef<HTMLDivElement>(null);
  const floorSectionRef = useRef<HTMLDivElement>(null);
  const cabinetrySectionRef = useRef<HTMLDivElement>(null);
  const backsplashSectionRef = useRef<HTMLDivElement>(null);
  const highlightTimerRef = useRef<number | undefined>(undefined);

  const focusSurface = (surface: SurfaceId) => {
    setActiveSurface(surface);
    // Tables scenes (2026-11-24, prototype port; dining 2026-11-24):
    // the hotspot also opens the matching panel tab (Marbre / Mur /
    // Sol). The pedestal hotspot opens the Marbre tab, where the
    // pedestal section lives.
    if (isTablesScene) {
      if (surface === "marble" || surface === "pedestal")
        setTablesTab("marble");
      else if (surface === "wall") setTablesTab("wall");
      else if (surface === "floor") setTablesTab("floor");
    }
    // White kitchen (2026-11-24): the hotspot also opens the
    // matching panel tab (no wall tab since 2026-11-30 — the yellow
    // wall band became the backsplash area).
    if (isWhiteKitchen) {
      if (surface === "marble") setWhiteTab("marble");
      else if (surface === "cabinetry") setWhiteTab("cabinetry");
      else if (surface === "backsplash") setWhiteTab("backsplash");
      else if (surface === "floor") setWhiteTab("floor");
    }
    // Wood kitchen (2026-11-24): the hotspot also opens the matching
    // panel tab (no wall tab — the wood scene has no wall surface).
    if (isWoodKitchen) {
      if (surface === "marble") setWoodTab("marble");
      else if (surface === "cabinetry") setWoodTab("cabinetry");
      else if (surface === "backsplash") setWoodTab("backsplash");
      else if (surface === "floor") setWoodTab("floor");
    }
    // bl5814 kitchen (2026-11-24): the hotspot also opens the
    // matching panel tab.
    if (isBl5814Kitchen) {
      if (surface === "marble") setBl5814Tab("marble");
      else if (surface === "cabinetry") setBl5814Tab("cabinetry");
      else if (surface === "backsplash") setBl5814Tab("backsplash");
      else if (surface === "wall") setBl5814Tab("wall");
      else if (surface === "floor") setBl5814Tab("floor");
    }
    const ref =
      surface === "marble"
        ? marbleSectionRef
        : surface === "pedestal"
          ? pedestalSectionRef
          : surface === "wall"
            ? wallSectionRef
            : surface === "cabinetry"
              ? cabinetrySectionRef
              : surface === "backsplash"
                ? backsplashSectionRef
                : floorSectionRef;
    ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    setHighlighted(surface);
    window.clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlighted(null);
    }, 2000);
  };

  // Hotspot positions (% of the photo, verified against the masks):
  // tables — marble on the tabletop left of the bowl (38.3%/57.3%,
  // 87 px from the nearest mask edge), wall on the right wall below
  // the art piece (83.0%/47.4%, 45 px from the nearest mask edge),
  // floor on the tiles at the bottom right, clear of the rug and the
  // chairs (92.7%/88.5%, 47 px from the nearest mask edge); kitchen
  // — marble on the island top (52.0%/66.5%, 164 px from the nearest
  // mask edge), cabinetry on the tall unit's face below the pendant
  // globe (46.6%/30.5%, 231 px from the globe centre), wall on the
  // main wall behind the stove between the hood and the stove
  // (20.0%/30.0%, verified in the walls mask), floor in the foreground
  // right of the stools (85.0%/83.6%, 162 px from the nearest mask
  // edge).
  // The kitchen frame is aspect-[1824/1376] (the photo's exact
  // aspect), so the photo shows uncropped and the % positions map exactly.
  const HOTSPOTS: Array<{
    id: SurfaceId;
    left: string;
    top: string;
    label: string;
  }> = isOvalTable
    ? [
        // Oval table (2026-11-18): positions verified against the
        // user's v1 masks — marble on the tabletop front-left
        // (35.2%/59.5%), wall on the back wall upper centre
        // (50.2%/11.2%), floor on the floor bottom centre-right
        // (61.3%/90.2%).
        { id: "marble", left: "35.2%", top: "59.5%", label: displayLocale === "fr" ? "Marbre" : "Marble" },
        { id: "wall", left: "50.2%", top: "11.2%", label: tTables("wallLabel") },
        { id: "floor", left: "61.3%", top: "90.2%", label: tTables("floorLabel") },
      ]
    : isTables
    ? [
        // Short label for the marble hotspot ("Marbre", not the
        // section header "Choisissez votre marbre") so the pills
        // match: Marbre / Pied / Mur / Sol. The pedestal hotspot
        // sits at the centre of the pedestal's front face
        // (50%/76%, verified against the user's v1 pedestal mask:
        // bbox x 522-923, y 948-1237 at 1440).
        { id: "marble", left: "38.3%", top: "57.3%", label: displayLocale === "fr" ? "Marbre" : "Marble" },
        { id: "pedestal", left: "50%", top: "76%", label: tTables("pedestalHotspotLabel") },
        { id: "wall", left: "83.0%", top: "47.4%", label: tTables("wallLabel") },
        { id: "floor", left: "92.7%", top: "88.5%", label: tTables("floorLabel") },
      ]
    : isWhiteKitchen
      ? [
          // White kitchen (2026-11-17): positions verified against
          // the user's v1 masks — marble on the island top
          // (64.1%/55.6%), cabinetry on the centre upper cabinet
          // (42.1%/31.5%), backsplash on the yellow wall band
          // (31.1%/36.9%), floor on the tiles bottom right
          // (88.0%/88.0%). No wall hotspot since 2026-11-30 — the
          // yellow wall band became the backsplash area.
          { id: "marble", left: "64.1%", top: "55.6%", label: displayLocale === "fr" ? "Marbre" : "Marble" },
          { id: "cabinetry", left: "42.1%", top: "31.5%", label: tConfig("cabinetryLabel") },
          { id: "backsplash", left: "31.1%", top: "36.9%", label: tConfig("backsplashLabel") },
          { id: "floor", left: "88.0%", top: "88.0%", label: tConfig("floorLabel") },
        ]
      : isWoodKitchen
        ? [
            // Wood kitchen (2026-11-17): positions verified against
            // the user's v1 masks — marble on the island countertop
            // (60.3%/58.3%), cabinetry on the light-oak upper cabinet
            // (22.3%/24.2%), floor on the herringbone floor bottom
            // right (82.6%/86.7%). NO wall hotspot — the user left no
            // walls mask, so there is no wall surface to point at.
            { id: "marble", left: "60.3%", top: "58.3%", label: displayLocale === "fr" ? "Marbre" : "Marble" },
            { id: "cabinetry", left: "22.3%", top: "24.2%", label: tConfig("cabinetryLabel") },
            { id: "backsplash", left: "76.0%", top: "47.1%", label: tConfig("backsplashLabel") },
            { id: "floor", left: "82.6%", top: "86.7%", label: tConfig("floorLabel") },
          ]
        : [
        { id: "marble", left: "52.0%", top: "66.5%", label: displayLocale === "fr" ? "Marbre" : "Marble" },
        { id: "cabinetry", left: "46.6%", top: "30.5%", label: tConfig("cabinetryLabel") },
        { id: "wall", left: "20.0%", top: "30.0%", label: tConfig("wallLabel") },
        { id: "backsplash", left: "12.0%", top: "40.1%", label: tConfig("backsplashLabel") },
        { id: "floor", left: "85.0%", top: "83.6%", label: tConfig("floorLabel") },
      ];

  // The marble layer actually shown (the swap URL for the selected
  // marble). The layers are preloaded on mount (see below), so a
  // marble change switches instantly with no loading flash.
  const [visibleImage, setVisibleImage] = useState(displayImage);
  // Dining pedestal (2026-11-23): the pedestal layer actually shown.
  const [visiblePedestalImage, setVisiblePedestalImage] = useState(
    pedestalLayerUrl(selectedPedestal.slug),
  );

  // Layer system (2026-11-14): the marble layers are tiny
  // (kitchen 32-50 KB each, tables 16-23 KB each), so preload them all
  // on mount. Switching marble is then instant — no loading flash.
  // Tables (prototype 2026-11-15): preload the current tables list's
  // layers — when the dynamic list loads, the client-added layers get
  // preloaded too.
  useEffect(() => {
    // Entry-lag fix (2026-12-14): do NOT preload every layer on mount —
    // 87 marble layers (~5-6.5 MB) + 48 backsplash layers competed with
    // the scene itself and the page sat black/grey for seconds on entry.
    // Collect the URLs, then load them quietly once the browser is idle,
    // a few at a time at low priority. The visible scene + selected stone
    // load first at full priority; switching stays instant once the
    // background preload has run (a few seconds in).
    const urls: string[] = [];
    if (scene === "kitchen") {
      for (const slug of PROTOTYPE_SLUGS) {
        urls.push(SCENES.kitchen.swapImageFor(slug));
      }
    } else {
      for (const product of marbles) {
        urls.push(resolveLayerUrl(product.slug));
        if (scene === "tables") {
          urls.push(pedestalLayerUrl(product.slug));
        }
      }
    }
    if (backsplashScene) {
      const preloadOptions =
        backsplashScene === "bl5814"
          ? BACKSPLASH_OPTIONS.filter((option) =>
              BL5814_BACKSPLASH_IDS.has(option.id),
            )
          : BACKSPLASH_OPTIONS;
      for (const option of preloadOptions) {
        urls.push(backsplashLayerUrl(backsplashScene, option.id));
      }
      for (const wood of KITCHEN_CABINETRY_WOODS) {
        urls.push(cabinetryWoodLayerUrl(backsplashScene, wood.id));
      }
    }
    let cancelled = false;
    let timer: number | undefined;
    let index = 0;
    const loadBatch = () => {
      if (cancelled) return;
      for (let n = 0; n < 6 && index < urls.length; n += 1, index += 1) {
        const img = new Image();
        img.fetchPriority = "low";
        img.src = urls[index];
      }
      if (index < urls.length) {
        timer = window.setTimeout(loadBatch, 150);
      }
    };
    const idleId =
      typeof window.requestIdleCallback === "function"
        ? window.requestIdleCallback(loadBatch, { timeout: 2500 })
        : undefined;
    if (idleId === undefined) {
      timer = window.setTimeout(loadBatch, 1200);
    }
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
      if (idleId !== undefined && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
    };
  }, [scene, marbles, resolveLayerUrl, backsplashScene]);

  // Both scenes are now layer-based (2026-11-14) and the layers are
  // preloaded above and tiny, so there is NO loading state on a marble
  // change — the composer redraws the canvas in place. (The old 500 ms
  // spinner floor left a dark flash on every marble change: the viewer
  // faded to the dark background and back, which read as a dark veil
  // over the whole room, worst on dark marbles.)

  useEffect(() => {
    const target = resolveLayerUrl(selected.slug);
    if (target === visibleImage) return;
    // Both scenes are layer-based (2026-11-14) and the layer is
    // preloaded, so switch instantly with no loading state and no
    // opacity fade — the composer redraws the canvas in place.
    // Showing the spinner / fading the viewer would flash the dark
    // background on every click.
    setVisibleImage(target);
  }, [selected, visibleImage, resolveLayerUrl]);

  // Dining pedestal (2026-11-23): same instant switch, same pattern.
  useEffect(() => {
    const target = pedestalLayerUrl(selectedPedestal.slug);
    if (target === visiblePedestalImage) return;
    setVisiblePedestalImage(target);
  }, [selectedPedestal, visiblePedestalImage]);

  // Share link (2026-11-23): restore a shared scene from the URL and
  // switch to lecture (read-only) mode when ?lecture=1 is present.
  // Only values that exist in this scene's own lists are applied;
  // anything unknown is ignored and the defaults stand.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const search = readSceneSearch();
    if (isLectureSearch(search)) setLecture(true);
    const marble = search.get("m");
    if (marble) {
      const match = configuratorMarbles.find(
        (product) => product.slug === marble,
      );
      if (match) {
        setSelected(match);
        if (isTables) setSelectedPedestal(match);
      }
    }
    const pied = search.get("pied");
    if (pied && isTables) {
      const match = configuratorMarbles.find(
        (product) => product.slug === pied,
      );
      if (match) setSelectedPedestal(match);
    }
    const mur = search.get("mur");
    if (mur) {
      const opt = (isTablesScene
        ? tablesWallOptions
        : kitchenWallOptions
      ).find((option) => option.id === mur);
      if (opt) {
        if (isTablesScene) setWallOption(opt);
        else setKitchenWallOption(opt);
      }
    }
    const sol = search.get("sol");
    if (sol) {
      const opt = (isTablesScene
        ? tablesFloorOptions
        : kitchenFloorOptions
      ).find((option) => option.id === sol);
      if (opt) {
        if (isTablesScene) setFloorOption(opt);
        else setKitchenFloorOption(opt);
      }
    }
    if (isKitchenScene) {
      const meu = search.get("meu");
      if (meu) {
        const opt = cabinetryOptions.find((option) => option.id === meu);
        if (opt) setCabinetryOption(opt);
      }
      const cre = search.get("cre");
      if (cre) {
        const pool =
          backsplashScene === "bl5814"
            ? BACKSPLASH_OPTIONS.filter((option) =>
                BL5814_BACKSPLASH_IDS.has(option.id),
              )
            : BACKSPLASH_OPTIONS;
        const opt = pool.find((option) => option.id === cre);
        if (opt) setSelectedBacksplash(opt);
      }
      const fin = search.get("fin");
      if (fin === "ponceMat") setFinish("ponceMat");
    }
  }, []);

  const {
    addCatalogueProduct,
    isCatalogueProductSelected,
    canAddCatalogueProduct,
  } = useQuoteBasket();

  const inQuote = isCatalogueProductSelected(selected);
  const canAdd = canAddCatalogueProduct(selected);

  const handleAdd = (event: React.MouseEvent<HTMLElement>) => {
    if (inQuote || !canAdd) return;
    addCatalogueProduct(selected);
    flyQuoteArrow(event.currentTarget);
  };

  // Download (2026-11-23): export the composer's canvas as a PNG
  // with the company logo + name watermarked in the corner.
  const handleDownload = async () => {
    const canvas = sceneWrapRef.current?.querySelector("canvas");
    if (!canvas) return;
    setDownloading(true);
    try {
      await downloadSceneImage(
        canvas,
        `marbrerie-tunis-carthage-${scene}-${selected.slug}.png`,
      );
    } finally {
      setDownloading(false);
    }
  };

  // Share (2026-11-23): the current choices as short query params;
  // buildShareUrl adds lecture=1 so the recipient opens it read-only.
  const shareParams: Record<string, string | undefined> = {
    m: selected.slug,
    pied: isTables ? selectedPedestal.slug : undefined,
    mur: isTablesScene
      ? wallOption.id
      : isWhiteKitchen
        ? undefined
        : kitchenWallOption.id,
    sol: isTablesScene ? floorOption.id : kitchenFloorOption.id,
    meu: isKitchenScene ? cabinetryOption.id : undefined,
    cre: selectedBacksplash?.id,
    fin: finish === "ponceMat" ? "ponceMat" : undefined,
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 pb-8 pt-24 md:px-8 md:pt-28">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold text-brand-dark md:text-4xl">
            {tText("title")}
          </h1>
          {/* Lecture (shared scene, 2026-12-02): the description is
              configurator instructions — the recipient can't change
              anything, so it stays out of the way and the scene
              starts higher. */}
          {!lecture && (
            <p className="mt-2 font-serif text-base leading-relaxed text-brand-dark/75">
              {tText("description")}
            </p>
          )}
          {/* Tables scenes + white + wood + bl5814 kitchens only (2026-11-24,
              user request; dining 2026-11-24, white 2026-11-24, wood
              2026-11-24, bl5814 2026-11-24): the intro paragraph is removed — the H1 +
              description stay. */}
          {!lecture &&
            (isTablesScene || isWhiteKitchen || isWoodKitchen || isBl5814Kitchen ? null : (
              <p className="mt-2 text-sm leading-relaxed text-brand-dark/65">
                {displayLocale === "fr" ? config.intro.fr : config.intro.en}
              </p>
            ))}
        </div>
        {/* Lecture (shared scene, 2026-12-02): the reference
            thumbnail is a configurator aid — hidden here so the
            scene starts higher. */}
        {!lecture && (
          <figure className="w-32 shrink-0">
            <NextImage
              src={REFERENCE_IMAGE}
              alt={referenceAlt}
              width={128}
              height={96}
              className="h-24 w-full rounded-xl object-cover shadow-md"
            />
            <figcaption className="mt-1.5 text-center text-xs text-brand-dark/60">
              {referenceCaption}
            </figcaption>
          </figure>
        )}
      </div>

      {lecture ? (
        <LectureBanner
          labels={{
            title: tConfig("lectureTitle"),
            text: tConfig("lectureText"),
            createOwn: tConfig("createOwnScene"),
          }}
          createHref={plainSceneHref()}
        />
      ) : null}

      {/* Roomvo-style layout (2026-11-14): the scene is on the LEFT
          and the changing panel is on the RIGHT, side by side on
          desktop. The container is wider than the site default so
          the scene stays large even with the panel beside it. */}
      <div
        className={
          lecture
            ? "mt-5 grid items-start gap-5"
            : isBl5814Kitchen
              ? // Kitchen 1 bl5814 (2026-12-10, user request): the
                // scene column is 506px (440px + 15%), like the
                // salon. (bl5814 was widened to 550px on 2026-12-05
                // and reverted the same evening at the user's
                // request — "get it back to the normal" — this is
                // the smaller 15% widening he asked for now.)
                "mt-5 grid items-start gap-5 gap-x-[30px] lg:grid-cols-[minmax(0,506px)_minmax(0,1fr)]"
              : isTablesScene || isWhiteKitchen || isWoodKitchen
              ? // Tables scenes + white + wood kitchens (2026-11-24,
                // prototype layout; dining 2026-11-24, white
                // 2026-11-24, wood 2026-11-24): a narrow scene column
                // (440px) and a wide panel, like the prototype's
                // "Table Ovale" page — the scene is small and
                // centred, the marble list flows in rows across the
                // wide panel. Column gap 30px between the scene and
                // the marble selection (2026-11-24, user request; was
                // 20px).
                "mt-5 grid items-start gap-5 gap-x-[30px] lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]"
              : "mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_360px]"
        }
      >
        {/* Sticky wrapper (2026-11-17): the sticky positioning lives on
            this plain wrapper, NOT on the scene box itself — the scene
            box has overflow-hidden, which stops position:sticky from
            working in the browser. The wrapper holds the scene in view
            while the long options panel scrolls. */}
        <div className="lg:sticky lg:top-24">
        <div
          className={`relative overflow-hidden rounded-3xl bg-[#1c1a18] shadow-xl${
            lecture
              ? // Lecture (shared scene, 2026-12-02): the panel is
                // gone, so the scene would stretch to the full
                // container width and stand taller than the viewport.
                // Cap it so it fits: height = viewport minus the
                // header, title and banner (~18rem desktop, ~26rem
                // on a phone where the banner wraps), width follows
                // from the photo's aspect — the same framing the
                // user sees in the 440px column.
                isWoodKitchen
                ? " mx-auto w-full max-w-[calc((100dvh_-_18rem)_*_0.7467)] max-md:max-w-[calc((100dvh_-_26rem)_*_0.7467)]"
                : isTablesScene || isWhiteKitchen
                  ? " mx-auto w-full max-w-[calc(100dvh_-_18rem)] max-md:max-w-[calc(100dvh_-_26rem)]"
                  : " mx-auto w-full max-w-[calc((100dvh_-_18rem)_*_1.3256)] max-md:max-w-[calc((100dvh_-_26rem)_*_1.3256)]"
              : isTablesScene || isWhiteKitchen || isWoodKitchen || isBl5814Kitchen
              ? // Tables scenes + white + wood + bl5814 kitchens (2026-11-24,
                // prototype layout; dining 2026-11-24, white
                // 2026-11-24, wood 2026-11-24, bl5814 2026-11-24): the scene fills its
                // (narrow) column. The white photo is square, so it
                // fills the 440px column exactly; the wood photo is
                // portrait (896×1200), so it fills the column width
                // and stands ~587px tall; the bl5814 photo is
                // landscape (1824×1376), so it fills its 506px
                // column (2026-12-10, +15%) and stands ~382px tall
                // (both old viewport caps are gone).
                " mx-auto w-full"
              : // Kitchen (2026-11-15): cap the scene so it fills the
                // viewport — its height (width / 1.3256, the
                // 1824/1376 photo aspect) is the viewport minus the
                // header/title (~19rem), enlarged 20% at the user's
                // request (2026-11-15: the scene felt too small), so
                // the multiplier is 1.3256 x 1.2 = 1.5907. Tables
                // keeps its own cap, unchanged.
                // (Underscores are Tailwind's spaces inside calc.)
                " mx-auto w-full max-w-[calc((100dvh_-_19rem)_*_1.5907)]"
          }`}
        >
          <div
            ref={sceneWrapRef}
            className={
              isTablesScene || isWhiteKitchen
                ? "relative aspect-square w-full transition-opacity duration-500"
                : isWoodKitchen
                  ? // Wood kitchen (2026-11-17): the frame is the
                    // photo's EXACT portrait aspect, 896/1200, so the
                    // whole photo shows uncropped.
                    "relative mx-auto aspect-[896/1200] w-full transition-opacity duration-500"
                  : // Kitchen (2026-11-14): the frame is the photo's
                  // EXACT aspect, 1824/1376, so the whole photo shows
                  // uncropped, and it fills the left column (the
                  // container is widened to 1600 px so the scene
                  // stays large even with the panel on the right).
                  // No before/after slider — the composited render
                  // is the image.
                  "relative mx-auto aspect-[1824/1376] w-full transition-opacity duration-500"
            }
          >
            {isTablesScene ? (
              <>
                {/* 3D view (oval 2026-11-24, dining 2026-11-24): the
                    photo composer stays mounted (hidden) in the 3D
                    view so the download still exports the photo
                    scene; the 3D viewer mounts on first activation
                    and stays mounted after that, so switching back
                    is instant. */}
                <div
                  className={
                    (isOvalTable && ovalView === "3d") ||
                    (isTables && diningView === "3d")
                      ? "hidden"
                      : "contents"
                  }
                >
                  <TablesSceneComposer
                    baseImage={REFERENCE_IMAGE}
                    marbleLayer={visibleImage}
                    // Dining only (2026-11-23): the pedestal's own marble
                    // layer. The oval has no separate pedestal surface
                    // (its legs are inside the marble layer itself).
                    pedestalLayer={isTables ? visiblePedestalImage : undefined}
                    wall={wallOption}
                    floor={floorOption}
                    alt={referenceAlt}
                    config={isOvalTable ? OVAL_TABLES_CONFIG : undefined}
                  />
                </div>
                {isOvalTable && oval3dMounted ? (
                  <div
                    className={`absolute inset-0 ${
                      ovalView === "3d" ? "" : "hidden"
                    }`}
                  >
                    <OvalTable3DViewer
                      product={selected}
                      finish={finish}
                      active={ovalView === "3d"}
                      fallbackImage={REFERENCE_IMAGE}
                    />
                  </div>
                ) : null}
                {isTables && dining3dMounted ? (
                  <div
                    className={`absolute inset-0 ${
                      diningView === "3d" ? "" : "hidden"
                    }`}
                  >
                    <DiningTable3DViewer
                      topProduct={selected}
                      baseProduct={selectedPedestal}
                      finish={finish}
                      active={diningView === "3d"}
                      fallbackImage={REFERENCE_IMAGE}
                    />
                  </div>
                ) : null}
              </>
            ) : (
              // Kitchen scene (2026-11-14, layer system): the
              // composer draws the ORIGINAL photo as the base, then
              // the selected marble's transparent layer on top, then
              // the cabinetry, floor and wall layers (colour tint in
              // JS, wood as a pre-rendered transparent layer). The
              // old AI full-photo variants are gone — the room is
              // 100% the original photo, only the marble surface
              // changes.
              // White + wood + bl5814 kitchen 3D (2026-11-24): the
              // composer stays mounted (hidden) in the 3D view so
              // the download still exports the photo scene.
              <div
                className={
                  (isWhiteKitchen && whiteView === "3d") ||
                  (isWoodKitchen && woodView === "3d") ||
                  (isBl5814Kitchen && bl5814View === "3d")
                    ? "hidden"
                    : "contents"
                }
              >
                <KitchenSceneComposer
                  baseImage={REFERENCE_IMAGE}
                  marbleLayer={visibleImage}
                  cabinetry={cabinetryOption}
                  floor={kitchenFloorOption}
                  wall={isWoodKitchen || isWhiteKitchen ? undefined : kitchenWallOption}
                  backsplash={backsplashLayer}
                  alt={referenceAlt}
                  config={
                    isWhiteKitchen
                      ? WHITE_KITCHEN_CONFIG
                      : isWoodKitchen
                        ? WOOD_KITCHEN_CONFIG
                        : BL5814_KITCHEN_CONFIG
                  }
                />
              </div>
            )}
            {/* White kitchen 3D (2026-11-24, user request 2026-11-24
                21:06): the SAME panel island model as the bl5814
                kitchen (270×115×91, marble front panel, 35 cm
                overhang, no sink) instead of the white scene's own
                solid waterfall island (250×110×91). Mounted on first
                activation and staying mounted after that, so
                switching back is instant. */}
            {isWhiteKitchen && white3dMounted ? (
              <div
                className={`absolute inset-0 ${
                  whiteView === "3d" ? "" : "hidden"
                }`}
              >
                <WaterfallIslandPanel3DViewer
                  product={selected}
                  finish={finish}
                  active={whiteView === "3d"}
                  fallbackImage={REFERENCE_IMAGE}
                />
              </div>
            ) : null}
            {/* Wood kitchen 3D (2026-11-24): the waterfall island
                WITH SINK model, mounted on first activation and
                staying mounted after that, so switching back is
                instant. The timber body follows the selected
                cabinetry (Meubles tab). */}
            {isWoodKitchen && wood3dMounted ? (
              <div
                className={`absolute inset-0 ${
                  woodView === "3d" ? "" : "hidden"
                }`}
              >
                <WaterfallIslandSink3DViewer
                  product={selected}
                  finish={finish}
                  active={woodView === "3d"}
                  fallbackImage={REFERENCE_IMAGE}
                  cabinetry={cabinetryOption}
                />
              </div>
            ) : null}
            {/* bl5814 kitchen 3D (2026-11-24, user request 2026-11-24
                21:20): the SAME sink island model as the wood kitchen
                (270×115×91, 80×45 undermount sink cutout, tap hole,
                timber body, 35 cm overhang) instead of the panel
                island. Mounted on first activation and staying
                mounted after that, so switching back is instant. The
                timber body follows the selected cabinetry (Meubles
                tab). */}
            {isBl5814Kitchen && bl5814_3dMounted ? (
              <div
                className={`absolute inset-0 ${
                  bl5814View === "3d" ? "" : "hidden"
                }`}
              >
                <WaterfallIslandSink3DViewer
                  product={selected}
                  finish={finish}
                  active={bl5814View === "3d"}
                  fallbackImage={REFERENCE_IMAGE}
                  cabinetry={cabinetryOption}
                />
              </div>
            ) : null}
            {/* Both scenes: no before/after slider — the user asked to
                remove it (kitchen 2026-11-14, tables 2026-11-14) and
                see the composited image bigger. The composited render
                is the image. */}
            {/* Both scenes: clickable surface indicators. One
                hotspot per surface, sitting on the surface itself in
                the photo. Clicking one shows the options for that
                surface (scrolls to + highlights its sidebar section).
                Labels (2026-11-23, user request): the name pill above
                each dot is visible on arrival; clicking a hotspot
                hides THAT hotspot's label (only its dot stays) until
                the page is refreshed. The dot is 9 px; the active dot
                turns orange, and the label stays as the hover tooltip
                + screen-reader label. */}
            {/* Hotspots are photo-only: hidden in either tables 3D
                view and in the white + wood + bl5814 kitchen 3D views. */}
            {!lecture &&
            !(
              (isOvalTable && ovalView === "3d") ||
              (isTables && diningView === "3d") ||
              (isWhiteKitchen && whiteView === "3d") ||
              (isWoodKitchen && woodView === "3d") ||
              (isBl5814Kitchen && bl5814View === "3d")
            ) ? (
            <div className="absolute inset-0 z-10" aria-hidden={false}>
                {HOTSPOTS.map((spot) => {
                  const active = activeSurface === spot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => {
                        setHiddenLabels((prev) => new Set(prev).add(spot.id));
                        focusSurface(spot.id);
                      }}
                      aria-pressed={active}
                      aria-label={
                        displayLocale === "fr"
                          ? `Voir les options : ${spot.label}`
                          : `Show options: ${spot.label}`
                      }
                      title={spot.label}
                      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-2 transition"
                      style={{ left: spot.left, top: spot.top }}
                    >
                      {!hiddenLabels.has(spot.id) ? (
                        <span
                          className={`absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm ${
                            active ? "bg-brand-orange" : "bg-black/55"
                          }`}
                        >
                          {spot.label}
                        </span>
                      ) : null}
                      <span className="relative flex h-[9px] w-[9px] shrink-0">
                        {!active ? (
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                        ) : null}
                        <span
                          className={`relative inline-flex h-[9px] w-[9px] rounded-full shadow ring-1 ring-black/40 ${
                            active ? "bg-brand-orange" : "bg-white"
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
            </div>
            ) : null}
          </div>
          <p className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-full bg-black/55 px-3 py-1.5 text-xs text-white/90 backdrop-blur-sm">
            {localized(selected.name, displayLocale)}
          </p>
        </div>
        {/* Tables scenes (oval 2026-11-24, dining 2026-11-24): view
            switcher as square tiles, OUTSIDE the scene — a row at
            the left below the scene, above the download/share
            buttons. The 3D view is the real 3D model of the table
            (same stones, same wall/floor choices); the photo view is
            the composited scene as before. Visible in both views. */}
        {(isOvalTable || isTables) && !lecture ? (
          <div
            className="mt-3 flex gap-3"
            role="tablist"
            aria-label={tTables("title")}
          >
            <button
              type="button"
              role="tab"
              aria-selected={tablesView === "photo"}
              aria-label={tTables("viewPhoto")}
              title={tTables("viewPhoto")}
              onClick={showTablesPhoto}
              className={`block h-14 w-14 overflow-hidden rounded-lg transition ${
                tablesView === "photo"
                  ? "ring-[3px] ring-black"
                  : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={REFERENCE_IMAGE}
                alt=""
                className="h-full w-full object-cover"
              />
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tablesView === "3d"}
              aria-label={tTables("view3d")}
              title={tTables("view3d")}
              onClick={openTables3d}
              className={`relative flex h-14 w-14 items-center justify-center rounded-lg bg-white transition ${
                tablesView === "3d"
                  ? "ring-[3px] ring-black"
                  : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="absolute inset-0 h-full w-full p-1 text-brand-dark/60"
                aria-hidden="true"
              >
                <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
              </svg>
              <span className="relative text-[11px] font-bold text-brand-dark">
                360
              </span>
            </button>
          </div>
        ) : null}
        {/* White kitchen only (2026-11-24, user request): view
            switcher as square tiles, OUTSIDE the scene — a row at
            the left below the scene, above the download/share
            buttons, same as the tables scenes. The 3D view is the
            waterfall island model (same marble); the photo view is
            the composited scene as before. Visible in both views. */}
        {isWhiteKitchen && !lecture ? (
          <div
            className="mt-3 flex gap-3"
            role="tablist"
            aria-label={tConfig("title")}
          >
            <button
              type="button"
              role="tab"
              aria-selected={whiteView === "photo"}
              aria-label={tConfig("viewPhoto")}
              title={tConfig("viewPhoto")}
              onClick={showWhitePhoto}
              className={`block h-14 w-14 overflow-hidden rounded-lg transition ${
                whiteView === "photo"
                  ? "ring-[3px] ring-black"
                  : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={REFERENCE_IMAGE}
                alt=""
                className="h-full w-full object-cover"
              />
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={whiteView === "3d"}
              aria-label={tConfig("view3d")}
              title={tConfig("view3d")}
              onClick={openWhite3d}
              className={`relative flex h-14 w-14 items-center justify-center rounded-lg bg-white transition ${
                whiteView === "3d"
                  ? "ring-[3px] ring-black"
                  : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="absolute inset-0 h-full w-full p-1 text-brand-dark/60"
                aria-hidden="true"
              >
                <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
              </svg>
              <span className="relative text-[11px] font-bold text-brand-dark">
                360
              </span>
            </button>
          </div>
        ) : null}
        {/* Wood kitchen only (2026-11-24, user request): view
            switcher as square tiles, OUTSIDE the scene — a row at
            the left below the scene, above the download/share
            buttons, same as the white kitchen. The 3D view is the
            waterfall island WITH SINK model (same marble, timber
            body from the Meubles tab); the photo view is the
            composited scene as before. Visible in both views. */}
        {isWoodKitchen && !lecture ? (
          <div
            className="mt-3 flex gap-3"
            role="tablist"
            aria-label={tConfig("title")}
          >
            <button
              type="button"
              role="tab"
              aria-selected={woodView === "photo"}
              aria-label={tConfig("viewPhoto")}
              title={tConfig("viewPhoto")}
              onClick={showWoodPhoto}
              className={`block h-14 w-14 overflow-hidden rounded-lg transition ${
                woodView === "photo"
                  ? "ring-[3px] ring-black"
                  : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={REFERENCE_IMAGE}
                alt=""
                className="h-full w-full object-cover"
              />
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={woodView === "3d"}
              aria-label={tConfig("view3d")}
              title={tConfig("view3d")}
              onClick={openWood3d}
              className={`relative flex h-14 w-14 items-center justify-center rounded-lg bg-white transition ${
                woodView === "3d"
                  ? "ring-[3px] ring-black"
                  : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="absolute inset-0 h-full w-full p-1 text-brand-dark/60"
                aria-hidden="true"
              >
                <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
              </svg>
              <span className="relative text-[11px] font-bold text-brand-dark">
                360
              </span>
            </button>
          </div>
        ) : null}
        {/* bl5814 kitchen only (2026-11-24, user request): view
            switcher as square tiles, OUTSIDE the scene — a row at
            the left below the scene, above the download/share
            buttons, same as the white + wood kitchens. The 3D view
            is the waterfall island WITH MARBLE PANEL model (same
            marble, all faces); the photo view is the composited
            scene as before. Visible in both views. */}
        {isBl5814Kitchen && !lecture ? (
          <div
            className="mt-3 flex gap-3"
            role="tablist"
            aria-label={tConfig("title")}
          >
            <button
              type="button"
              role="tab"
              aria-selected={bl5814View === "photo"}
              aria-label={tConfig("viewPhoto")}
              title={tConfig("viewPhoto")}
              onClick={showBl5814Photo}
              className={`block h-14 w-14 overflow-hidden rounded-lg transition ${
                bl5814View === "photo"
                  ? "ring-[3px] ring-black"
                  : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={REFERENCE_IMAGE}
                alt=""
                className="h-full w-full object-cover"
              />
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={bl5814View === "3d"}
              aria-label={tConfig("view3d")}
              title={tConfig("view3d")}
              onClick={openBl5814_3d}
              className={`relative flex h-14 w-14 items-center justify-center rounded-lg bg-white transition ${
                bl5814View === "3d"
                  ? "ring-[3px] ring-black"
                  : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="absolute inset-0 h-full w-full p-1 text-brand-dark/60"
                aria-hidden="true"
              >
                <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
              </svg>
              <span className="relative text-[11px] font-bold text-brand-dark">
                360
              </span>
            </button>
          </div>
        ) : null}
        {!lecture ? (
          <SceneActions
            onDownload={handleDownload}
            shareParams={shareParams}
            downloading={downloading}
            darkDownload={isTablesScene || isWhiteKitchen || isWoodKitchen || isBl5814Kitchen}
            labels={{
              download: tConfig("downloadScene"),
              share: tConfig("shareScene"),
              copied: tConfig("linkCopied"),
            }}
          />
        ) : null}
        </div>

        {/* The changing panel sits on the right (Roomvo-style).
            SCROLL FIX (2026-11-17): the panel used to be a fixed-height
            box with its own internal scroll (lg:h-[calc(...)]
            lg:overflow-y-auto), the same height as the scene. That is a
            scroll trap: the kitchen panel holds ~8,000 px of content
            (62 marbles) in an ~833 px box, so the mouse wheel over the
            panel only scrolled the panel — the page never moved until
            all 62 marbles had been scrolled through, which felt like
            the page was blocked. The first fix (2026-11-15) removed
            that internal scroll, but the layout redesign the same day
            brought it back to make the panel the same height as the
            scene — that is why the block kept coming back. The fix
            that keeps both: the panel is now a normal full-height
            column (the page scrolls as one, no trap) and the SCENE
            is sticky (lg:sticky lg:top-24), so it stays in view while
            browsing the long options list — the same effect the
            fixed-height panel was trying to give, without the trap.
            The sticky lives on a plain wrapper around the scene box
            (not on the scene box itself — its overflow-hidden stops
            position:sticky from working). */}
        {!lecture ? (
        <aside className="flex flex-col gap-5">
          {/* Tables scenes only (2026-11-24, prototype port; dining
              2026-11-24): one list at a time — Marbre / Mur / Sol —
              instead of all sections stacked. Dlastone style (serif
              small caps); the lists below keep the live page's full
              content (91 marbles with search + filters, Finition,
              quote). */}
          {isTablesScene ? (
            <div
              className="flex gap-5 border-b border-black/10"
              role="tablist"
              aria-label={tTables("title")}
            >
              {(
                [
                  {
                    id: "marble",
                    label: displayLocale === "fr" ? "Marbre" : "Marble",
                  },
                  { id: "wall", label: tTables("wallLabel") },
                  { id: "floor", label: tTables("floorLabel") },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={tablesTab === tab.id}
                  onClick={() => setTablesTab(tab.id)}
                  className={`-mb-px border-b-2 pb-2 font-display text-sm font-bold uppercase tracking-[0.18em] transition ${
                    tablesTab === tab.id
                      ? // Active tab underline (2026-11-24, user
                        // request): orange, the logo colour — was black.
                        "border-brand-orange text-brand-dark"
                      : "border-transparent text-brand-dark/45 hover:text-brand-dark"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : null}
          {/* White kitchen only (2026-11-24, user request): one list
              at a time — Marbre / Meubles / Crédence / Sol — like
              the tables scenes. No Mur tab since 2026-11-30 (the
              yellow wall band became the backsplash area). No
              Finition tab (the finish stays Poli, like the oval). */}
          {isWhiteKitchen ? (
            <div
              className="flex gap-5 border-b border-black/10"
              role="tablist"
              aria-label={tConfig("title")}
            >
              {(
                [
                  {
                    id: "marble",
                    label: displayLocale === "fr" ? "Marbre" : "Marble",
                  },
                  { id: "cabinetry", label: tConfig("cabinetryLabel") },
                  { id: "backsplash", label: tConfig("backsplashLabel") },
                  { id: "floor", label: tConfig("floorLabel") },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={whiteTab === tab.id}
                  onClick={() => setWhiteTab(tab.id)}
                  className={`-mb-px border-b-2 pb-2 font-display text-sm font-bold uppercase tracking-[0.18em] transition ${
                    whiteTab === tab.id
                      ? // Active tab underline (2026-11-24, user
                        // request): orange, the logo colour — was black.
                        "border-brand-orange text-brand-dark"
                      : "border-transparent text-brand-dark/45 hover:text-brand-dark"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : null}
          {/* Wood kitchen only (2026-11-24, user request): one list at
              a time — Marbre / Meubles / Crédence / Sol — like the
              white kitchen, but with NO Mur tab (the wood scene has
              no wall surface). No Finition tab (the finish stays
              Poli, like the oval). */}
          {isWoodKitchen ? (
            <div
              className="flex gap-5 border-b border-black/10"
              role="tablist"
              aria-label={tConfig("title")}
            >
              {(
                [
                  {
                    id: "marble",
                    label: displayLocale === "fr" ? "Marbre" : "Marble",
                  },
                  { id: "cabinetry", label: tConfig("cabinetryLabel") },
                  { id: "backsplash", label: tConfig("backsplashLabel") },
                  { id: "floor", label: tConfig("floorLabel") },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={woodTab === tab.id}
                  onClick={() => setWoodTab(tab.id)}
                  className={`-mb-px border-b-2 pb-2 font-display text-sm font-bold uppercase tracking-[0.18em] transition ${
                    woodTab === tab.id
                      ? // Active tab underline (2026-11-24, user
                        // request): orange, the logo colour — was black.
                        "border-brand-orange text-brand-dark"
                      : "border-transparent text-brand-dark/45 hover:text-brand-dark"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : null}
          {/* bl5814 kitchen only (2026-11-24, user request): one list
              at a time — Marbre / Meubles / Crédence / Mur / Sol —
              like the white kitchen. bl5814 HAS a wall surface. No
              Finition tab (the finish stays Poli, like the oval). */}
          {isBl5814Kitchen ? (
            <div
              className="flex gap-5 border-b border-black/10"
              role="tablist"
              aria-label={tConfig("title")}
            >
              {(
                [
                  {
                    id: "marble",
                    label: displayLocale === "fr" ? "Marbre" : "Marble",
                  },
                  { id: "cabinetry", label: tConfig("cabinetryLabel") },
                  { id: "backsplash", label: tConfig("backsplashLabel") },
                  { id: "wall", label: tConfig("wallLabel") },
                  { id: "floor", label: tConfig("floorLabel") },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={bl5814Tab === tab.id}
                  onClick={() => setBl5814Tab(tab.id)}
                  className={`-mb-px border-b-2 pb-2 font-display text-sm font-bold uppercase tracking-[0.18em] transition ${
                    bl5814Tab === tab.id
                      ? // Active tab underline (2026-11-24, user
                        // request): orange, the logo colour — was black.
                        "border-brand-orange text-brand-dark"
                      : "border-transparent text-brand-dark/45 hover:text-brand-dark"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : null}
          <div
            ref={marbleSectionRef}
            className={`scroll-mt-28 rounded-2xl transition-all duration-500 ${
              highlighted === "marble"
                ? "-m-3 bg-brand-orange/5 p-3 ring-2 ring-brand-orange"
                : ""
            }${((isTablesScene && tablesTab !== "marble") || (isWhiteKitchen && whiteTab !== "marble") || (isWoodKitchen && woodTab !== "marble") || (isBl5814Kitchen && bl5814Tab !== "marble")) ? " hidden" : ""}`}
          >
            <h2 className="font-display text-lg font-bold text-brand-dark">
              {t("marbleLabel")}
            </h2>
            {/* Marble search (2026-11-15, both scenes): filters by
                marble name in French or English, case-insensitive. */}
            <input
              type="search"
              value={marbleQuery}
              onChange={(event) => setMarbleQuery(event.target.value)}
              placeholder={t("marbleSearchPlaceholder")}
              aria-label={t("marbleSearchPlaceholder")}
              className="mt-3 w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-sm text-brand-dark placeholder:text-brand-dark/40 focus:border-brand-orange focus:outline-none"
            />
            {/* Type filter chips (2026-11-15, both scenes): "Tous" plus
                one chip per stone type present in the current list,
                each with its count. */}
            <div
              className="mt-3 flex flex-wrap gap-2"
              role="group"
              aria-label={t("marbleLabel")}
            >
              {/* Tables scenes + white + wood kitchens only
                  (2026-11-24, user request; dining 2026-11-24, white
                  2026-11-24, wood 2026-11-24): no "Tous" chip — the
                  list defaults to Marbre. */}
              {isTablesScene || isWhiteKitchen || isWoodKitchen || isBl5814Kitchen ? null : (
                <button
                  type="button"
                  onClick={() => setMarbleTypeFilter("all")}
                  aria-pressed={marbleTypeFilter === "all"}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    marbleTypeFilter === "all"
                      ? "border-brand-orange bg-brand-orange text-white"
                      : "border-black/10 bg-white text-brand-dark/70 hover:border-brand-orange/50"
                  }`}
                >
                  {t("marbleFilterAll")} ({marbles.length})
                </button>
              )}
              {MARBLE_TYPE_ORDER.filter((type) =>
                marbleTypeCounts.has(type),
              ).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setMarbleTypeFilter(type)}
                  aria-pressed={marbleTypeFilter === type}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    marbleTypeFilter === type
                      ? "border-brand-orange bg-brand-orange text-white"
                      : "border-black/10 bg-white text-brand-dark/70 hover:border-brand-orange/50"
                  }`}
                >
                  {MARBLE_TYPE_LABELS[type][displayLocale]} (
                  {marbleTypeCounts.get(type)})
                </button>
              ))}
            </div>
            {/* Grouped marble list (2026-11-15, both scenes): grouped
                by stone type in MARBLE_TYPE_ORDER, each group with its
                own header (label + count) and 2-col grid. A group with
                zero matches is hidden; with no matches at all, a short
                "no results" line shows instead. */}
            {marbleGroups.length === 0 ? (
              <p className="mt-3 text-sm text-brand-dark/65">
                {t("marbleNoResults")}
              </p>
            ) : isTablesScene || isWhiteKitchen || isWoodKitchen || isBl5814Kitchen ? (
              /* Tables scenes + white + wood kitchens only (2026-11-24,
                 prototype layout; dining 2026-11-24, white
                 2026-11-24, wood 2026-11-24): one continuous flow of
                 round swatches across the wide panel, like the
                 prototype's "Sélection de la matière" — no group
                 titles. Search and type chips above still filter the
                 flow. */
              <div className="mt-4 flex flex-wrap gap-2.5">
                {marbleGroups.flatMap((group) => group.items).map((product) => {
                  const active = product.slug === selected.slug;
                  return (
                    <span key={product.slug} className="group relative">
                      <button
                        type="button"
                        onClick={() => handleSelectMarble(product)}
                        aria-pressed={active}
                        aria-label={localized(product.name, displayLocale)}
                        title={localized(product.name, displayLocale)}
                        className={`block h-[45px] w-[45px] overflow-hidden rounded-full transition ${
                          active
                            ? "ring-[3px] ring-black"
                            : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={pickerThumb(product.image, 96)}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </button>
                      <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden w-44 -translate-x-1/2 rounded-xl bg-white p-3 text-left shadow-xl ring-1 ring-black/10 group-hover:block">
                        <span className="block font-display text-sm font-bold text-brand-dark">
                          {localized(product.name, displayLocale)}
                        </span>
                        <span className="block text-xs text-brand-dark/60">
                          {localized(product.tag, displayLocale)}
                        </span>
                        <span className="block text-xs text-brand-dark/60">
                          {t("finishLabel")} :{" "}
                          {finish === "lustre"
                            ? t("finishPolished")
                            : t("finishMatte")}
                        </span>
                      </span>
                    </span>
                  );
                })}
              </div>
            ) : (
              marbleGroups.map((group) => (
                <div key={group.type} className="mt-4">
                  <h3 className="font-display text-sm font-bold text-brand-dark">
                    {MARBLE_TYPE_LABELS[group.type][displayLocale]} —{" "}
                    {group.items.length}
                  </h3>
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    {group.items.map((product) => {
                      const active = product.slug === selected.slug;
                      return (
                        <button
                          key={product.slug}
                          type="button"
                          onClick={() => handleSelectMarble(product)}
                          aria-pressed={active}
                          className={`group overflow-hidden rounded-2xl border-2 bg-white text-left shadow-sm transition hover:shadow-md ${
                            active
                              ? "border-brand-orange"
                              : "border-black/[0.06] hover:border-brand-orange/50"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={pickerThumb(product.image, 384)}
                            alt={localized(product.name, displayLocale)}
                            loading="lazy"
                            className="aspect-[16/10] w-full object-cover"
                          />
                          <span className="block px-3 py-2">
                            <span className="block truncate text-sm font-semibold text-brand-dark">
                              {localized(product.name, displayLocale)}
                            </span>
                            <span className="block text-xs text-brand-dark/60">
                              {localized(product.tag, displayLocale)}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
            {/* Tables scenes + white + wood kitchens only (2026-11-24,
                prototype port; dining 2026-11-24, white 2026-11-24,
                wood 2026-11-24): the selected stone's name under the
                swatches (Dlastone detail line), since the round
                swatches carry no name. */}
            {isTablesScene || isWhiteKitchen || isWoodKitchen || isBl5814Kitchen ? (
              <p className="mt-4 border-t border-black/10 pt-3">
                <span className="font-display text-lg font-bold text-brand-dark">
                  {localized(selected.name, displayLocale)}
                </span>
                <span className="block text-xs text-brand-dark/60">
                  {localized(selected.tag, displayLocale)} ·{" "}
                  {t("finishLabel")} :{" "}
                  {finish === "lustre"
                    ? t("finishPolished")
                    : t("finishMatte")}
                </span>
              </p>
            ) : null}
            <p className="mt-3 text-xs leading-relaxed text-brand-dark/65">
              {surfacesNote}
            </p>
          </div>

          {/* Dining table only (2026-11-23): the pedestal's own
              marble. The visitor picks the pedestal stone here and
              only the pedestal changes; picking a tabletop marble in
              the Marbre section above sets the pedestal to the same
              stone (linked). A client-added marble has no pedestal
              layer yet, so the pedestal stays grey for it until its
              layer is made. (2026-11-24, oval layout applied to the
              dining scene): the list is the same new style as the
              tabletop list — one continuous flow of round swatches,
              no group titles, filtered by the Marbre section's
              search + type chips above, since both pickers share
              the same 91 stones. It lives in the Marbre tab with
              the tabletop list. */}
          {isTables ? (
            <div
              ref={pedestalSectionRef}
              className={`scroll-mt-28 rounded-2xl transition-all duration-500 ${
                highlighted === "pedestal"
                  ? "-m-3 bg-brand-orange/5 p-3 ring-2 ring-brand-orange"
                  : ""
              }${tablesTab !== "marble" ? " hidden" : ""}`}
            >
              <h2 className="font-display text-lg font-bold text-brand-dark">
                {tTables("pedestalLabel")}
              </h2>
              {marbleGroups.length === 0 ? (
                <p className="mt-3 text-sm text-brand-dark/65">
                  {t("marbleNoResults")}
                </p>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {marbleGroups.flatMap((group) => group.items).map((product) => {
                    const active = product.slug === selectedPedestal.slug;
                    return (
                      <span key={product.slug} className="group relative">
                        <button
                          type="button"
                          onClick={() => setSelectedPedestal(product)}
                          aria-pressed={active}
                          aria-label={localized(product.name, displayLocale)}
                          title={localized(product.name, displayLocale)}
                          className={`block h-[45px] w-[45px] overflow-hidden rounded-full transition ${
                            active
                              ? "ring-[3px] ring-black"
                              : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={pickerThumb(product.image, 96)}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        </button>
                        <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden w-44 -translate-x-1/2 rounded-xl bg-white p-3 text-left shadow-xl ring-1 ring-black/10 group-hover:block">
                          <span className="block font-display text-sm font-bold text-brand-dark">
                            {localized(product.name, displayLocale)}
                          </span>
                          <span className="block text-xs text-brand-dark/60">
                            {localized(product.tag, displayLocale)}
                          </span>
                          <span className="block text-xs text-brand-dark/60">
                            {t("finishLabel")} :{" "}
                            {finish === "lustre"
                              ? t("finishPolished")
                              : t("finishMatte")}
                          </span>
                        </span>
                      </span>
                    );
                  })}
                </div>
              )}
              {/* The pedestal's selected stone, like the tabletop
                  detail line above. */}
              <p className="mt-4 border-t border-black/10 pt-3">
                <span className="font-display text-lg font-bold text-brand-dark">
                  {localized(selectedPedestal.name, displayLocale)}
                </span>
                <span className="block text-xs text-brand-dark/60">
                  {localized(selectedPedestal.tag, displayLocale)} ·{" "}
                  {t("finishLabel")} :{" "}
                  {finish === "lustre"
                    ? t("finishPolished")
                    : t("finishMatte")}
                </span>
              </p>
              <p className="mt-2 text-xs leading-relaxed text-brand-dark/65">
                {tTables("pedestalNote")}
              </p>
            </div>
          ) : null}

          {/* Kitchen scenes only (2026-11-21): backsplash. The 46 tile
              options, warped from the AI swatches with the user's own
              magenta backsplash masks. Default is NONE — the strip
              keeps the selected marble, exactly as before, until the
              visitor picks a backsplash. Independent of the marble,
              cabinetry, wall and floor: picking a backsplash never
              changes them, and vice versa. */}
          {isKitchenScene ? (
            <div
              ref={backsplashSectionRef}
              className={`scroll-mt-28 rounded-2xl transition-all duration-500 ${
                highlighted === "backsplash"
                  ? "-m-3 bg-brand-orange/5 p-3 ring-2 ring-brand-orange"
                  : ""
              }${((isWhiteKitchen && whiteTab !== "backsplash") || (isWoodKitchen && woodTab !== "backsplash") || (isBl5814Kitchen && bl5814Tab !== "backsplash")) ? " hidden" : ""}`}
            >
              <h2 className="font-display text-lg font-bold text-brand-dark">
                {tConfig("backsplashLabel")}
              </h2>
              <input
                type="search"
                value={backsplashQuery}
                onChange={(event) => setBacksplashQuery(event.target.value)}
                placeholder={tConfig("backsplashSearchPlaceholder")}
                aria-label={tConfig("backsplashSearchPlaceholder")}
                className="mt-3 w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-sm text-brand-dark placeholder:text-brand-dark/40 focus:border-brand-orange focus:outline-none"
              />
              {filteredBacksplashes.length === 0 ? (
                <p className="mt-3 text-sm text-brand-dark/65">
                  {tConfig("backsplashNoResults")}
                </p>
              ) : (
                <div
                  className={
                    isWhiteKitchen || isWoodKitchen || isBl5814Kitchen
                      ? "mt-3 flex flex-wrap gap-3"
                      : "mt-3 grid grid-cols-3 gap-2"
                  }
                >
                  {isWhiteKitchen || isWoodKitchen || isBl5814Kitchen ? (
                    <button
                      key="none"
                      type="button"
                      onClick={() => setSelectedBacksplash(null)}
                      aria-pressed={selectedBacksplash === null}
                      aria-label={tConfig("backsplashNone")}
                      title={tConfig("backsplashNone")}
                      className="flex w-16 flex-col items-center gap-1.5"
                    >
                      <span
                        className={`block h-12 w-12 rounded-full transition ${
                          selectedBacksplash === null
                            ? "ring-[3px] ring-black"
                            : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
                        }`}
                        style={{ backgroundColor: "#EDEAE5" }}
                        aria-hidden="true"
                      />
                      <span className="text-center text-[11px] leading-tight text-brand-dark/70">
                        {tConfig("backsplashNone")}
                      </span>
                    </button>
                  ) : (
                  <button
                    key="none"
                    type="button"
                    onClick={() => setSelectedBacksplash(null)}
                    aria-pressed={selectedBacksplash === null}
                    className={`group overflow-hidden rounded-xl border-2 bg-white text-left shadow-sm transition hover:shadow-md ${
                      selectedBacksplash === null
                        ? "border-brand-orange"
                        : "border-black/[0.06] hover:border-brand-orange/50"
                    }`}
                  >
                    <span
                      className="block aspect-square w-full"
                      style={{ backgroundColor: "#EDEAE5" }}
                      aria-hidden="true"
                    />
                    <span className="block truncate px-2 py-1.5 text-xs font-medium text-brand-dark">
                      {tConfig("backsplashNone")}
                    </span>
                  </button>
                  )}
                  {filteredBacksplashes.map((option) => {
                    const active = option.id === selectedBacksplash?.id;
                    // White + wood kitchens only (2026-11-24, prototype
                    // port): round circles instead of square tiles,
                    // like the marble swatches.
                    if (isWhiteKitchen || isWoodKitchen || isBl5814Kitchen) {
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setSelectedBacksplash(option)}
                          aria-pressed={active}
                          aria-label={localized(option.name, displayLocale)}
                          title={localized(option.name, displayLocale)}
                          className="flex w-16 flex-col items-center gap-1.5"
                        >
                          <span
                            className={`block h-12 w-12 overflow-hidden rounded-full transition ${
                              active
                                ? "ring-[3px] ring-black"
                                : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
                            }`}
                            aria-hidden="true"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={backsplashThumbUrl(option.id)}
                              alt=""
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          </span>
                          <span className="text-center text-[11px] leading-tight text-brand-dark/70">
                            {localized(option.name, displayLocale)}
                          </span>
                        </button>
                      );
                    }
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setSelectedBacksplash(option)}
                        aria-pressed={active}
                        className={`group overflow-hidden rounded-xl border-2 bg-white text-left shadow-sm transition hover:shadow-md ${
                          active
                            ? "border-brand-orange"
                            : "border-black/[0.06] hover:border-brand-orange/50"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={backsplashThumbUrl(option.id)}
                          alt={localized(option.name, displayLocale)}
                          loading="lazy"
                          className="aspect-square w-full object-cover"
                        />
                        <span className="block truncate px-2 py-1.5 text-xs font-medium text-brand-dark">
                          {localized(option.name, displayLocale)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
              <p className="mt-2 text-xs leading-relaxed text-brand-dark/65">
                {tConfig("backsplashNote")}
              </p>
            </div>
          ) : null}

          {/* Tables scene only (2026-11-11): wall and floor. The two
              controls are independent of each other and of the marble:
              picking a wall colour or wood never changes the table
              marble or the floor, and vice versa. Colours are a ratio
              tint (exact, free, instant); woods are real textures
              (timber wall / hardwood floor) applied with the photo's
              light and perspective. The window frame, sill and glass
              stay white/original — only the wall and floor change. */}
          {isTablesScene ? (
            <>
              <div
                ref={wallSectionRef}
                className={`scroll-mt-28 rounded-2xl transition-all duration-500 ${
                  highlighted === "wall"
                    ? "-m-3 bg-brand-orange/5 p-3 ring-2 ring-brand-orange"
                    : ""
                }${isTablesScene && tablesTab !== "wall" ? " hidden" : ""}`}
              >
                <h2 className="font-display text-lg font-bold text-brand-dark">
                  {tTables("wallLabel")}
                </h2>
                <div
                  className={
                    isTablesScene
                      ? "mt-3 flex flex-wrap gap-3"
                      : "mt-3 grid grid-cols-3 gap-2"
                  }
                >
                  {tablesWallOptions.map((option) => {
                    const active = option.id === wallOption.id;
                    // Tables scenes only (2026-11-24, prototype port;
                    // dining 2026-11-24): solid colour circles
                    // instead of square tiles. A wood option (the
                    // dining lambris) has no hex, so it shows its
                    // thumb inside the circle instead.
                    if (isTablesScene) {
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setWallOption(option)}
                          aria-pressed={active}
                          aria-label={option.name[displayLocale]}
                          title={option.name[displayLocale]}
                          className="flex w-16 flex-col items-center gap-1.5"
                        >
                          <span
                            className={`block h-12 w-12 overflow-hidden rounded-full transition ${
                              active
                                ? "ring-[3px] ring-black"
                                : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
                            }`}
                            aria-hidden="true"
                          >
                            {option.kind === "wood" && option.thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={option.thumb}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span
                                className="block h-full w-full"
                                style={{ backgroundColor: option.hex }}
                              />
                            )}
                          </span>
                          <span className="text-center text-[11px] leading-tight text-brand-dark/70">
                            {option.name[displayLocale]}
                          </span>
                        </button>
                      );
                    }
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setWallOption(option)}
                        aria-pressed={active}
                        className={`group overflow-hidden rounded-xl border-2 bg-white text-left shadow-sm transition hover:shadow-md ${
                          active
                            ? "border-brand-orange"
                            : "border-black/[0.06] hover:border-brand-orange/50"
                        }`}
                      >
                        {option.kind === "wood" && option.thumb ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={option.thumb}
                            alt=""
                            className="aspect-square w-full object-cover"
                          />
                        ) : (
                          <span
                            className="block aspect-square w-full"
                            style={{ backgroundColor: option.hex }}
                            aria-hidden="true"
                          />
                        )}
                        <span className="block truncate px-2 py-1.5 text-xs font-medium text-brand-dark">
                          {option.name[displayLocale]}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-brand-dark/65">
                  {tTables("wallNote")}
                </p>
              </div>

              <div
                ref={floorSectionRef}
                className={`scroll-mt-28 rounded-2xl transition-all duration-500 ${
                  highlighted === "floor"
                    ? "-m-3 bg-brand-orange/5 p-3 ring-2 ring-brand-orange"
                    : ""
                }${isTablesScene && tablesTab !== "floor" ? " hidden" : ""}`}
              >
                <h2 className="font-display text-lg font-bold text-brand-dark">
                  {tTables("floorLabel")}
                </h2>
                <div
                  className={
                    isTablesScene
                      ? "mt-3 flex flex-wrap gap-3"
                      : "mt-3 grid grid-cols-3 gap-2"
                  }
                >
                  {tablesFloorOptions.map((option) => {
                    const active = option.id === floorOption.id;
                    // Tables scenes only (2026-11-24, prototype port;
                    // dining 2026-11-24): solid colour circles
                    // instead of square tiles. A wood option (the
                    // dining oak floor) has no hex, so it shows its
                    // thumb inside the circle instead.
                    if (isTablesScene) {
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setFloorOption(option)}
                          aria-pressed={active}
                          aria-label={option.name[displayLocale]}
                          title={option.name[displayLocale]}
                          className="flex w-16 flex-col items-center gap-1.5"
                        >
                          <span
                            className={`block h-12 w-12 overflow-hidden rounded-full transition ${
                              active
                                ? "ring-[3px] ring-black"
                                : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
                            }`}
                            aria-hidden="true"
                          >
                            {option.kind === "wood" && option.thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={option.thumb}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span
                                className="block h-full w-full"
                                style={{ backgroundColor: option.hex }}
                              />
                            )}
                          </span>
                          <span className="text-center text-[11px] leading-tight text-brand-dark/70">
                            {option.name[displayLocale]}
                          </span>
                        </button>
                      );
                    }
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setFloorOption(option)}
                        aria-pressed={active}
                        className={`group overflow-hidden rounded-xl border-2 bg-white text-left shadow-sm transition hover:shadow-md ${
                          active
                            ? "border-brand-orange"
                            : "border-black/[0.06] hover:border-brand-orange/50"
                        }`}
                      >
                        {option.kind === "wood" && option.thumb ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={option.thumb}
                            alt=""
                            className="aspect-square w-full object-cover"
                          />
                        ) : (
                          <span
                            className="block aspect-square w-full"
                            style={{ backgroundColor: option.hex }}
                            aria-hidden="true"
                          />
                        )}
                        <span className="block truncate px-2 py-1.5 text-xs font-medium text-brand-dark">
                          {option.name[displayLocale]}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-brand-dark/65">
                  {tTables("floorNote")}
                </p>
              </div>
            </>
          ) : null}

          {/* Kitchen scene only (2026-11-12, wall added 2026-11-14):
              cabinetry, wall and floor. The three controls are
              independent of each other and of the marble: picking a
              cabinetry colour or wood never changes the kitchen
              marble, the wall or the floor, and vice versa. Colours
              are a ratio tint (exact, free, instant); woods are real
              textures (dark walnut / honey oak) applied with the
              photo's light and perspective. The marble, the garden
              and the appliances stay untouched — only the cabinetry,
              the wall and the floor change. */}
          {!isTablesScene ? (
            <>
              <div
                ref={cabinetrySectionRef}
                className={`scroll-mt-28 rounded-2xl transition-all duration-500 ${
                  highlighted === "cabinetry"
                    ? "-m-3 bg-brand-orange/5 p-3 ring-2 ring-brand-orange"
                    : ""
                }${((isWhiteKitchen && whiteTab !== "cabinetry") || (isWoodKitchen && woodTab !== "cabinetry") || (isBl5814Kitchen && bl5814Tab !== "cabinetry")) ? " hidden" : ""}`}
              >
                <h2 className="font-display text-lg font-bold text-brand-dark">
                  {tConfig("cabinetryLabel")}
                </h2>
                <div
                  className={
                    isWhiteKitchen || isWoodKitchen || isBl5814Kitchen
                      ? "mt-3 flex flex-wrap gap-3"
                      : "mt-3 grid grid-cols-3 gap-2"
                  }
                >
                  {cabinetryOptions.map((option) => {
                    const active = option.id === cabinetryOption.id;
                    // White + wood kitchens only (2026-11-24, prototype
                    // port): round circles instead of square tiles —
                    // a wood option shows its thumb inside the circle.
                    if (isWhiteKitchen || isWoodKitchen || isBl5814Kitchen) {
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setCabinetryOption(option)}
                          aria-pressed={active}
                          aria-label={option.name[displayLocale]}
                          title={option.name[displayLocale]}
                          className="flex w-16 flex-col items-center gap-1.5"
                        >
                          <span
                            className={`block h-12 w-12 overflow-hidden rounded-full transition ${
                              active
                                ? "ring-[3px] ring-black"
                                : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
                            }`}
                            aria-hidden="true"
                          >
                            {option.kind === "wood" && option.thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={option.thumb}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span
                                className="block h-full w-full"
                                style={{ backgroundColor: option.hex }}
                              />
                            )}
                          </span>
                          <span className="text-center text-[11px] leading-tight text-brand-dark/70">
                            {option.name[displayLocale]}
                          </span>
                        </button>
                      );
                    }
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setCabinetryOption(option)}
                        aria-pressed={active}
                        className={`group overflow-hidden rounded-xl border-2 bg-white text-left shadow-sm transition hover:shadow-md ${
                          active
                            ? "border-brand-orange"
                            : "border-black/[0.06] hover:border-brand-orange/50"
                        }`}
                      >
                        {option.kind === "wood" && option.thumb ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={option.thumb}
                            alt=""
                            className="aspect-square w-full object-cover"
                          />
                        ) : (
                          <span
                            className="block aspect-square w-full"
                            style={{ backgroundColor: option.hex }}
                            aria-hidden="true"
                          />
                        )}
                        <span className="block truncate px-2 py-1.5 text-xs font-medium text-brand-dark">
                          {option.name[displayLocale]}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-brand-dark/65">
                  {tConfig("cabinetryNote")}
                </p>
              </div>

              {/* No wall section for the wood kitchen (2026-11-17)
                  or the white kitchen (2026-11-30): the user left no
                  walls mask (wood) / the yellow wall band became the
                  backsplash area (white), so there is no wall surface
                  to change — the Mur control is hidden. */}
              {!isWoodKitchen && !isWhiteKitchen && (
              <div
                ref={wallSectionRef}
                className={`scroll-mt-28 rounded-2xl transition-all duration-500 ${
                  highlighted === "wall"
                    ? "-m-3 bg-brand-orange/5 p-3 ring-2 ring-brand-orange"
                    : ""
                }${isBl5814Kitchen && bl5814Tab !== "wall" ? " hidden" : ""}`}
              >
                <h2 className="font-display text-lg font-bold text-brand-dark">
                  {tConfig("wallLabel")}
                </h2>
                <div
                  className={
                    isWhiteKitchen || isBl5814Kitchen
                      ? "mt-3 flex flex-wrap gap-3"
                      : "mt-3 grid grid-cols-3 gap-2"
                  }
                >
                  {kitchenWallOptions.map((option) => {
                    const active = option.id === kitchenWallOption.id;
                    // White + bl5814 kitchens only (2026-11-24, prototype
                    // port): round circles instead of square tiles.
                    if (isWhiteKitchen || isBl5814Kitchen) {
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setKitchenWallOption(option)}
                          aria-pressed={active}
                          aria-label={option.name[displayLocale]}
                          title={option.name[displayLocale]}
                          className="flex w-16 flex-col items-center gap-1.5"
                        >
                          <span
                            className={`block h-12 w-12 rounded-full transition ${
                              active
                                ? "ring-[3px] ring-black"
                                : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
                            }`}
                            style={{ backgroundColor: option.hex }}
                            aria-hidden="true"
                          />
                          <span className="text-center text-[11px] leading-tight text-brand-dark/70">
                            {option.name[displayLocale]}
                          </span>
                        </button>
                      );
                    }
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setKitchenWallOption(option)}
                        aria-pressed={active}
                        className={`group overflow-hidden rounded-xl border-2 bg-white text-left shadow-sm transition hover:shadow-md ${
                          active
                            ? "border-brand-orange"
                            : "border-black/[0.06] hover:border-brand-orange/50"
                        }`}
                      >
                        <span
                          className="block aspect-square w-full"
                          style={{ backgroundColor: option.hex }}
                          aria-hidden="true"
                        />
                        <span className="block truncate px-2 py-1.5 text-xs font-medium text-brand-dark">
                          {option.name[displayLocale]}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-brand-dark/65">
                  {tConfig("wallNote")}
                </p>
              </div>
              )}

              <div
                ref={floorSectionRef}
                className={`scroll-mt-28 rounded-2xl transition-all duration-500 ${
                  highlighted === "floor"
                    ? "-m-3 bg-brand-orange/5 p-3 ring-2 ring-brand-orange"
                    : ""
                }${((isWhiteKitchen && whiteTab !== "floor") || (isWoodKitchen && woodTab !== "floor") || (isBl5814Kitchen && bl5814Tab !== "floor")) ? " hidden" : ""}`}
              >
                <h2 className="font-display text-lg font-bold text-brand-dark">
                  {tConfig("floorLabel")}
                </h2>
                <div
                  className={
                    isWhiteKitchen || isWoodKitchen || isBl5814Kitchen
                      ? "mt-3 flex flex-wrap gap-3"
                      : "mt-3 grid grid-cols-3 gap-2"
                  }
                >
                  {kitchenFloorOptions.map((option) => {
                    const active = option.id === kitchenFloorOption.id;
                    // White + wood kitchens only (2026-11-24, prototype
                    // port): round circles instead of square tiles —
                    // a wood option shows its thumb inside the circle.
                    if (isWhiteKitchen || isWoodKitchen || isBl5814Kitchen) {
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setKitchenFloorOption(option)}
                          aria-pressed={active}
                          aria-label={option.name[displayLocale]}
                          title={option.name[displayLocale]}
                          className="flex w-16 flex-col items-center gap-1.5"
                        >
                          <span
                            className={`block h-12 w-12 overflow-hidden rounded-full transition ${
                              active
                                ? "ring-[3px] ring-black"
                                : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
                            }`}
                            aria-hidden="true"
                          >
                            {option.kind === "wood" && option.thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={option.thumb}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span
                                className="block h-full w-full"
                                style={{ backgroundColor: option.hex }}
                              />
                            )}
                          </span>
                          <span className="text-center text-[11px] leading-tight text-brand-dark/70">
                            {option.name[displayLocale]}
                          </span>
                        </button>
                      );
                    }
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setKitchenFloorOption(option)}
                        aria-pressed={active}
                        className={`group overflow-hidden rounded-xl border-2 bg-white text-left shadow-sm transition hover:shadow-md ${
                          active
                            ? "border-brand-orange"
                            : "border-black/[0.06] hover:border-brand-orange/50"
                        }`}
                      >
                        {option.kind === "wood" && option.thumb ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={option.thumb}
                            alt=""
                            className="aspect-square w-full object-cover"
                          />
                        ) : (
                          <span
                            className="block aspect-square w-full"
                            style={{ backgroundColor: option.hex }}
                            aria-hidden="true"
                          />
                        )}
                        <span className="block truncate px-2 py-1.5 text-xs font-medium text-brand-dark">
                          {option.name[displayLocale]}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-brand-dark/65">
                  {tConfig("floorNote")}
                </p>
              </div>
            </>
          ) : null}

          <div
            className={
              (isTablesScene && tablesTab !== "finish") ||
              (isWhiteKitchen && whiteTab !== "finish") || (isWoodKitchen && woodTab !== "finish") || (isBl5814Kitchen && bl5814Tab !== "finish")
                ? "hidden"
                : undefined
            }
          >
            <h2 className="font-display text-lg font-bold text-brand-dark">
              {t("finishLabel")}
            </h2>
            {isTablesScene ? (
              // Tables scenes only (2026-11-24, prototype port; dining
              // 2026-11-24): round swatches — Poli glossy, Mat flat —
              // instead of the pill toggle.
              <div className="mt-3 flex gap-4">
                {(
                  [
                    {
                      value: "lustre",
                      label: t("finishPolished"),
                      swatch:
                        "bg-[radial-gradient(circle_at_35%_30%,#ffffff,#cfcfcf)]",
                    },
                    {
                      value: "ponceMat",
                      label: t("finishMatte"),
                      swatch: "bg-[#b5b0a8]",
                    },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFinish(option.value)}
                    aria-pressed={finish === option.value}
                    aria-label={option.label}
                    title={option.label}
                    className="flex w-16 flex-col items-center gap-1.5"
                  >
                    <span
                      className={`block h-12 w-12 rounded-full transition ${option.swatch} ${
                        finish === option.value
                          ? "ring-[3px] ring-black"
                          : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-center text-[11px] leading-tight text-brand-dark/70">
                      {option.label}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-3 flex rounded-full border border-black/10 bg-white p-1">
                {(
                  [
                    { value: "lustre", label: t("finishPolished") },
                    { value: "ponceMat", label: t("finishMatte") },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFinish(option.value)}
                    aria-pressed={finish === option.value}
                    className={`flex-1 rounded-full px-4 py-2 text-sm font-medium transition ${
                      finish === option.value
                        ? "bg-brand-dark text-white"
                        : "text-brand-dark/70 hover:text-brand-dark"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
            <p className="mt-2 text-xs leading-relaxed text-brand-dark/65">
              {t("finishNote")}
            </p>
          </div>

          {/* Tables scenes only (2026-11-24, user request; dining
              2026-11-24): "Votre scène" — the current picks (or the
              defaults) for Marbre / Mur / Sol, always visible
              whatever tab is open. The dining scene adds the
              pedestal's own marble. It reads the same state as the
              scene, so it updates live in both the photo and the 3D
              view. */}
          {isTablesScene ? (
            <div className="rounded-2xl bg-white p-4 ring-1 ring-black/10">
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-brand-dark">
                {tTables("yourScene")}
              </h2>
              <dl className="mt-3 space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                    {displayLocale === "fr" ? "Marbre" : "Marble"}
                  </dt>
                  <dd className="text-right font-display text-sm font-bold text-brand-dark">
                    {localized(selected.name, displayLocale)}
                  </dd>
                </div>
                {/* Dining only (2026-11-24): the pedestal's own
                    marble, next to the tabletop marble above. */}
                {isTables ? (
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                      {tTables("pedestalLabel")}
                    </dt>
                    <dd className="text-right font-display text-sm font-bold text-brand-dark">
                      {localized(selectedPedestal.name, displayLocale)}
                    </dd>
                  </div>
                ) : null}
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                    {tTables("wallLabel")}
                  </dt>
                  <dd className="text-right font-display text-sm font-bold text-brand-dark">
                    {wallOption.name[displayLocale]}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                    {tTables("floorLabel")}
                  </dt>
                  <dd className="text-right font-display text-sm font-bold text-brand-dark">
                    {floorOption.name[displayLocale]}
                  </dd>
                </div>
              </dl>
            </div>
          ) : null}

          {/* White kitchen only (2026-11-24, user request): "Votre
              scène" — the current picks (or the defaults) for Marbre
              / Meubles / Crédence / Sol (no Mur since 2026-11-30 —
              the yellow wall band became the backsplash area),
              always visible whatever tab is open. It reads the same
              state as the scene, so it updates live. */}
          {isWhiteKitchen ? (
            <div className="rounded-2xl bg-white p-4 ring-1 ring-black/10">
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-brand-dark">
                {tConfig("yourScene")}
              </h2>
              <dl className="mt-3 space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                    {displayLocale === "fr" ? "Marbre" : "Marble"}
                  </dt>
                  <dd className="text-right font-display text-sm font-bold text-brand-dark">
                    {localized(selected.name, displayLocale)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                    {tConfig("cabinetryLabel")}
                  </dt>
                  <dd className="text-right font-display text-sm font-bold text-brand-dark">
                    {cabinetryOption.name[displayLocale]}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                    {tConfig("backsplashLabel")}
                  </dt>
                  <dd className="text-right font-display text-sm font-bold text-brand-dark">
                    {selectedBacksplash
                      ? localized(selectedBacksplash.name, displayLocale)
                      : tConfig("backsplashNone")}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                    {tConfig("floorLabel")}
                  </dt>
                  <dd className="text-right font-display text-sm font-bold text-brand-dark">
                    {kitchenFloorOption.name[displayLocale]}
                  </dd>
                </div>
              </dl>
            </div>
          ) : null}

          {/* Wood kitchen only (2026-11-24, user request): "Votre
              scène" — the current picks (or the defaults) for Marbre
              / Meubles / Crédence / Sol (no Mur — the wood scene has
              no wall surface), always visible whatever tab is open.
              It reads the same state as the scene, so it updates
              live. */}
          {isWoodKitchen ? (
            <div className="rounded-2xl bg-white p-4 ring-1 ring-black/10">
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-brand-dark">
                {tConfig("yourScene")}
              </h2>
              <dl className="mt-3 space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                    {displayLocale === "fr" ? "Marbre" : "Marble"}
                  </dt>
                  <dd className="text-right font-display text-sm font-bold text-brand-dark">
                    {localized(selected.name, displayLocale)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                    {tConfig("cabinetryLabel")}
                  </dt>
                  <dd className="text-right font-display text-sm font-bold text-brand-dark">
                    {cabinetryOption.name[displayLocale]}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                    {tConfig("backsplashLabel")}
                  </dt>
                  <dd className="text-right font-display text-sm font-bold text-brand-dark">
                    {selectedBacksplash
                      ? localized(selectedBacksplash.name, displayLocale)
                      : tConfig("backsplashNone")}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                    {tConfig("floorLabel")}
                  </dt>
                  <dd className="text-right font-display text-sm font-bold text-brand-dark">
                    {kitchenFloorOption.name[displayLocale]}
                  </dd>
                </div>
              </dl>
            </div>
          ) : null}

          {/* bl5814 kitchen only (2026-11-24, user request): "Votre
              scène" — the current picks (or the defaults) for Marbre
              / Meubles / Crédence / Mur / Sol, always visible
              whatever tab is open. It reads the same state as the
              scene, so it updates live. */}
          {isBl5814Kitchen ? (
            <div className="rounded-2xl bg-white p-4 ring-1 ring-black/10">
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-brand-dark">
                {tConfig("yourScene")}
              </h2>
              <dl className="mt-3 space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                    {displayLocale === "fr" ? "Marbre" : "Marble"}
                  </dt>
                  <dd className="text-right font-display text-sm font-bold text-brand-dark">
                    {localized(selected.name, displayLocale)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                    {tConfig("cabinetryLabel")}
                  </dt>
                  <dd className="text-right font-display text-sm font-bold text-brand-dark">
                    {cabinetryOption.name[displayLocale]}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                    {tConfig("backsplashLabel")}
                  </dt>
                  <dd className="text-right font-display text-sm font-bold text-brand-dark">
                    {selectedBacksplash
                      ? localized(selectedBacksplash.name, displayLocale)
                      : tConfig("backsplashNone")}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                    {tConfig("wallLabel")}
                  </dt>
                  <dd className="text-right font-display text-sm font-bold text-brand-dark">
                    {kitchenWallOption.name[displayLocale]}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                    {tConfig("floorLabel")}
                  </dt>
                  <dd className="text-right font-display text-sm font-bold text-brand-dark">
                    {kitchenFloorOption.name[displayLocale]}
                  </dd>
                </div>
              </dl>
            </div>
          ) : null}

          <div>
            {isTablesScene || isWhiteKitchen || isWoodKitchen || isBl5814Kitchen ? (
              // Tables scenes + white + wood kitchens only (2026-11-24,
              // user request; dining 2026-11-24, white 2026-11-24,
              // wood 2026-11-24): solid black button with white text,
              // instead of the orange ghost button. Same label, size
              // and disabled behaviour.
              <button
                type="button"
                disabled={inQuote || !canAdd}
                onClick={handleAdd}
                className="lux-btn lux-double-frame w-full transition disabled:cursor-not-allowed disabled:opacity-60"
              >
                {inQuote ? t("addedToQuote") : t("addToQuote")}
              </button>
            ) : (
              <GhostButton
                variant="black"
                size="lg"
                fullWidth
                disabled={inQuote || !canAdd}
                fillEffect="none"
                className="lux-double-frame"
                onClick={handleAdd}
              >
                {inQuote ? t("addedToQuote") : t("addToQuote")}
              </GhostButton>
            )}
            {!canAdd && !inQuote ? (
              <p className="mt-2 text-center text-sm text-brand-dark/65">
                {t("quoteFull")}
              </p>
            ) : null}
            {inQuote ? (
              <div className="mt-2 text-center">
                <Link
                  href="/devis"
                  className="text-sm font-medium text-brand-orange underline-offset-4 hover:underline"
                >
                  {t("viewQuote")}
                </Link>
              </div>
            ) : null}
          </div>
        </aside>
        ) : null}
      </div>
    </div>
  );
}
