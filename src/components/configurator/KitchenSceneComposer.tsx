"use client";

import { useEffect, useRef } from "react";
import type { SurfaceOption } from "@/components/configurator/TablesSceneComposer";
import {
  KITCHEN_CABINETRY_WOODS,
  cabinetryWoodLayerUrl,
  cabinetryWoodThumbUrl,
  type KitchenCabinetryScene,
} from "@/data/kitchenCabinetryWoods";
import { configuratorMarbles } from "@/data/configuratorMarbles";
import {
  WHITE_FLOOR_MARBLE_SLUGS,
  whiteFloorMarbleLayerUrl,
} from "@/data/kitchenWhiteFloorMarbles";
import { BLOB_LAYERS_BASE } from "@/lib/admin/marbles";

// ---------------------------------------------------------------------------
// Kitchen scene — live layer composer (2026-11-14, replaces the 2026-11-12
// AI-variant composer). The visitor changes the kitchen marble, the
// cabinetry, the floor and the wall. All four controls are independent
// and cumulative: changing one never resets the others.
//
// How it works (the surface-only layer workflow, user-approved
// 2026-11-14): the base is the ORIGINAL bl5814 photo (never an AI
// variant), and the marble is a small transparent layer drawn on top
// of it — one layer per marble, extracted from the AI photo with the
// user's own mask (1824x1376, resized to 1024x772). The room is 100%
// the original photo; only the marble surface changes. Layers are
// ~32-50 KB each (vs ~450-650 KB per full AI photo), so the whole
// catalogue of 62 marbles would be ~2-3 MB of layers, not ~35 MB of
// photos. The marble layers live in
// public/configurateur/photo-kitchen/bl5814/layers/; the extraction
// lives in ~/workspace/sam-bl5814/ (marble_layer_*.webp).
//
// The cabinetry, floor and wall are live ratio tints / wood layers on
// top of the base + marble (same math as the offline Python scripts,
// so the live result matches the test renders):
//  - COLOURS: ratio tint, new = base x (target / ref), applied inside
//    the feathered mask. Refs are the measured current colours on the
//    original photo inside the masks: cabinetry (167,132,110), floor
//    (205,183,172), wall (230,220,216). Done in JS with getImageData
//    at 1024x772 (the display is ~700 px, so 1024 is plenty).
//  - WOOD: pre-rendered transparent layers (lighting baked from the
//    original photo — the cabinetry/floor luminance is the same on
//    every marble, because the base is the original photo now, so the
//    baked light reads right on every marble). The browser just draws
//    the layer over the base. The layers carry the floor perspective
//    warp, so no warp runs in the browser.
//  - The masks are the user's own, fixed in the mask editor v2 with
//    the ruler (2026-11-14): green = cabinetry, blue = floor,
//    red = marble, yellow = walls, sent back as
//    kitchen-masks-combined-v2__6.png and applied as mask_*_v3.png.
//    The marble mask is untouched by the cabinetry/floor/wall
//    (the green fringe on the marble was removed).
// Masks and wood layers live in public/configurateur/photo-kitchen/
// bl5814/; the render script is
// ~/workspace/sam-bl5814/render_wood_layers_kitchen.py (v3 masks,
// original photo as the lighting base).
// ---------------------------------------------------------------------------

export const CABINETRY_REF: [number, number, number] = [167, 132, 110];
export const KITCHEN_FLOOR_REF: [number, number, number] = [205, 183, 172];
// Wall ref: measured mean RGB of the original photo inside the walls
// mask (2026-11-14). The wall is plain white, so the default "Blanc"
// option uses this exact colour and is the identity (no change).
export const KITCHEN_WALL_REF: [number, number, number] = [230, 220, 216];

// Meubles order (user 2026-12-05, all three kitchens): 1 Chêne clair,
// 2 Piémont, 3 Périgord, 4 Limousin, 5 Black, 6 Chêne miel, 7 Salers,
// 8 Mokka, 9 Anthracite, 10 Bois foncé, 11 Sauge, 12 Blanc. Beige chaud
// and Aubrac are dropped. The 6 cabinet woods are picked in the user's
// order, not the data-file order. Each scene keeps its own identity
// FIRST (default = options[0]): Chêne clair in bl5814, Blanc in white,
// Bois in wood — so the first paint is still the photo itself. White
// and wood have no Chêne miel / Bois foncé cabinetry layers (only
// bl5814 does), so those two appear in bl5814 only.
function cabWoodOptions(
  scene: KitchenCabinetryScene,
  ids: string[],
): SurfaceOption[] {
  return KITCHEN_CABINETRY_WOODS.filter((w) => ids.includes(w.id))
    .sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
    .map(
      (w): SurfaceOption => ({
        id: `cab-${w.id}`,
        kind: "wood",
        layer: cabinetryWoodLayerUrl(scene, w.id),
        thumb: cabinetryWoodThumbUrl(w.id),
        name: w.name,
      }),
    );
}

export const CABINETRY_OPTIONS: SurfaceOption[] = [
  { id: "cheneclair", kind: "color", hex: "#A7846E", name: { fr: "Chêne clair", en: "Light oak" } },
  ...cabWoodOptions("bl5814", ["piemont", "perigord", "limousin"]),
  { id: "black", kind: "color", hex: "#000000", name: { fr: "Black", en: "Black" } },
  {
    id: "miel",
    kind: "wood",
    layer: "/configurateur/photo-kitchen/bl5814/wood/cabinetry-miel.webp",
    thumb: "/configurateur/photo-kitchen/bl5814/thumbs/cabinetry-miel.jpg",
    name: { fr: "Chêne miel", en: "Honey oak" },
  },
  ...cabWoodOptions("bl5814", ["salers", "mokka"]),
  { id: "anthracite", kind: "color", hex: "#3A3A3C", name: { fr: "Anthracite", en: "Anthracite" } },
  {
    id: "dark",
    kind: "wood",
    layer: "/configurateur/photo-kitchen/bl5814/wood/cabinetry-dark.webp",
    thumb: "/configurateur/photo-kitchen/bl5814/thumbs/cabinetry-dark.jpg",
    name: { fr: "Bois foncé", en: "Dark wood" },
  },
  { id: "sauge", kind: "color", hex: "#A8B5A0", name: { fr: "Sauge", en: "Sage" } },
  { id: "blanc", kind: "color", hex: "#C7C7C2", name: { fr: "Blanc", en: "White" } },
];

// bl5814 floor marbles (2026-12-05, user request): the 10 stones the
// user picked for the kitchen-1 floor, in their order. Layers live at
// layers/kitchen/bl5814/floor-<slug>.webp on Pages.
const BL5814_FLOOR_MARBLE_SLUGS = [
  "travertin-navona",
  "travertin-navona-2",
  "marbre-blanc-veine",
  "marbre-gioa-classique",
  "marbre-gris-bardiglio",
  "marbre-thela-beige",
  "marbre-marron-emperador",
  "granit-black-cosmic",
  "granit-labrador-noir",
  "granit-labrador-bleu-1",
];

const bl5814FloorMarbleLayerUrl = (slug: string): string =>
  `${BLOB_LAYERS_BASE}/kitchen/bl5814/floor-${slug}.webp`;

export const KITCHEN_FLOOR_OPTIONS: SurfaceOption[] = [
  { id: "cheneclair", kind: "color", hex: "#CDB7AC", name: { fr: "Chêne clair", en: "Light oak" } },
  { id: "blanc", kind: "color", hex: "#EDEAE5", name: { fr: "Blanc", en: "White" } },
  { id: "beige", kind: "color", hex: "#D9C7A7", name: { fr: "Beige chaud", en: "Warm beige" } },
  { id: "anthracite", kind: "color", hex: "#3A3A3C", name: { fr: "Anthracite", en: "Anthracite" } },
  {
    id: "dark",
    kind: "wood",
    layer: "/configurateur/photo-kitchen/bl5814/wood/floor-dark.webp",
    thumb: "/configurateur/photo-kitchen/bl5814/thumbs/floor-dark.jpg",
    name: { fr: "Bois foncé", en: "Dark wood" },
  },
  {
    id: "miel",
    kind: "wood",
    layer: "/configurateur/photo-kitchen/bl5814/wood/floor-miel.webp",
    thumb: "/configurateur/photo-kitchen/bl5814/thumbs/floor-miel.jpg",
    name: { fr: "Chêne miel", en: "Honey oak" },
  },
  // bl5814 floor marbles (2026-12-05, user request): 10 stones as large
  // tiles, same layer mechanism as the white kitchen floor (kind
  // "wood" = has a layer + thumb). Appended after the 6 tints/woods so
  // the default stays Chêne clair (options[0] = the photo itself).
  ...BL5814_FLOOR_MARBLE_SLUGS.map((slug): SurfaceOption => {
    const product = configuratorMarbles.find((p) => p.slug === slug);
    return {
      id: slug,
      kind: "wood",
      layer: bl5814FloorMarbleLayerUrl(slug),
      thumb: product?.image,
      name: product?.name ?? { fr: slug, en: slug },
    };
  }),
];

// Kitchen walls (2026-11-14): the wall control the user asked for in
// the layer workflow. Six colours, no wood. The default "Blanc" is
// the measured wall colour (#E6DCD8 = the KITCHEN_WALL_REF), so the
// first paint is the photo itself. The five accent colours match the
// tables wall palette.
export const KITCHEN_WALL_OPTIONS: SurfaceOption[] = [
  { id: "blanc", kind: "color", hex: "#E6DCD8", name: { fr: "Blanc", en: "White" } },
  { id: "beige", kind: "color", hex: "#D9C7A7", name: { fr: "Beige chaud", en: "Warm beige" } },
  { id: "anthracite", kind: "color", hex: "#3A3A3C", name: { fr: "Anthracite", en: "Anthracite" } },
];

const CABINETRY_MASK_URL =
  "/configurateur/photo-kitchen/bl5814/masks/cabinetry.png";
const KITCHEN_FLOOR_MASK_URL =
  "/configurateur/photo-kitchen/bl5814/masks/floor.png";
const KITCHEN_WALL_MASK_URL =
  "/configurateur/photo-kitchen/bl5814/masks/walls.png";
// Working resolution: the masks, wood layers and marble layers are
// 1024x772 (the photo's exact aspect, 1824/1376 = 1.3256), the
// display is ~700 px, so 1024 is sharp and the tint loop stays fast
// (~0.8M px).
const SIZE_W = 1024;
const SIZE_H = 772;

// ---------------------------------------------------------------------------
// Second kitchen scene — the white kitchen (2026-11-17). Same composer,
// different photo: the masks are the user's own v1 masks for the white
// photo (1080x1080, resized to 1024x1024 + feathered), and the refs
// are the measured mean colours of the original white photo inside
// those masks (cabinetry 199/199/194, floor 183/182/177). The photo
// is square, so the working size is 1024x1024. The cabinetry options
// are colours + the 6 bathroom cabinet woods (2026-11-21, AI-rendered
// per scene); the first option of each list is the identity, so the
// first paint is the photo itself. 2026-11-30: the wall is gone — the
// yellow wall band became the backsplash (crédence) area (user
// request), so there is no wall surface left to tint (see
// WHITE_KITCHEN_CONFIG below).
// ---------------------------------------------------------------------------

export type KitchenComposerConfig = {
  cabinetryMaskUrl: string;
  floorMaskUrl: string;
  // The wall is optional: the wood kitchen has no wall surface (the
  // user left no walls mask — the backsplash is marble and the ceiling
  // is unpainted), so its config sets both to null and the composer
  // skips the wall tint entirely.
  wallMaskUrl: string | null;
  cabinetryRef: [number, number, number];
  floorRef: [number, number, number];
  wallRef: [number, number, number] | null;
  sizeW: number;
  sizeH: number;
};

export const BL5814_KITCHEN_CONFIG: KitchenComposerConfig = {
  cabinetryMaskUrl: CABINETRY_MASK_URL,
  floorMaskUrl: KITCHEN_FLOOR_MASK_URL,
  wallMaskUrl: KITCHEN_WALL_MASK_URL,
  cabinetryRef: CABINETRY_REF,
  floorRef: KITCHEN_FLOOR_REF,
  wallRef: KITCHEN_WALL_REF,
  sizeW: SIZE_W,
  sizeH: SIZE_H,
};

export const WHITE_KITCHEN_CONFIG: KitchenComposerConfig = {
  cabinetryMaskUrl: "/configurateur/photo-kitchen/white/masks/cabinetry.png",
  floorMaskUrl: "/configurateur/photo-kitchen/white/masks/floor.png",
  // NO wall (2026-11-30, user request): the yellow wall band became
  // the backsplash (crédence) area, so there is no wall surface left
  // to tint — like the wood kitchen. The old walls mask
  // (white/masks/walls.png) is now the backsplash mask for the
  // re-warped white backsplash layers (v2/).
  wallMaskUrl: null,
  cabinetryRef: [199, 199, 194],
  floorRef: [183, 182, 177],
  wallRef: null,
  sizeW: 1024,
  sizeH: 1024,
};

// Wood kitchen (2026-11-17, scene 3): the user's v1 masks, at the
// photo's native 896x1200 (portrait). Refs measured from the photo
// inside the user's masks — cabinetry [118,95,70] #765F46 (the mean of
// the light-oak + dark-grey cabinets), floor [141,116,89] #8D7459 (the
// herringbone parquet). NO wall (wallMaskUrl/wallRef null) — the user
// left no walls mask, so the wall control is hidden for this scene.
export const WOOD_KITCHEN_CONFIG: KitchenComposerConfig = {
  cabinetryMaskUrl: "/configurateur/photo-kitchen/wood/masks/cabinetry.png",
  floorMaskUrl: "/configurateur/photo-kitchen/wood/masks/floor.png",
  wallMaskUrl: null,
  cabinetryRef: [118, 95, 70],
  floorRef: [141, 116, 89],
  wallRef: null,
  sizeW: 896,
  sizeH: 1200,
};

export const WHITE_CABINETRY_OPTIONS: SurfaceOption[] = [
  { id: "blanc", kind: "color", hex: "#C7C7C2", name: { fr: "Blanc", en: "White" } },
  { id: "cheneclair", kind: "color", hex: "#A7846E", name: { fr: "Chêne clair", en: "Light oak" } },
  ...cabWoodOptions("white", ["piemont", "perigord", "limousin"]),
  { id: "black", kind: "color", hex: "#000000", name: { fr: "Black", en: "Black" } },
  ...cabWoodOptions("white", ["salers", "mokka"]),
  { id: "anthracite", kind: "color", hex: "#3A3A3C", name: { fr: "Anthracite", en: "Anthracite" } },
  { id: "sauge", kind: "color", hex: "#A8B5A0", name: { fr: "Sauge", en: "Sage" } },
];

export const WHITE_KITCHEN_FLOOR_OPTIONS: SurfaceOption[] =
  // White kitchen floor marbles (2026-12-01, user request): real
  // marble textures instead of the old colour tints (Marbre / Blanc /
  // Beige chaud / Anthracite — removed). Each option reuses the
  // pre-rendered layer mechanism (kind "wood" = has a layer + thumb):
  // the composer draws the transparent floor layer, the panel shows
  // the stone texture in the round swatch. Calacatta is first (the
  // default, matching the island marble). Old shared links with
  // sol=blanc|beige|anthracite|marbre fall back to the default — the
  // restore code guards with if (opt).
  WHITE_FLOOR_MARBLE_SLUGS.map((slug): SurfaceOption => {
    const product = configuratorMarbles.find((p) => p.slug === slug);
    return {
      id: slug,
      kind: "wood",
      layer: whiteFloorMarbleLayerUrl(slug),
      thumb: product?.image,
      name: product?.name ?? { fr: slug, en: slug },
    };
  });

export const WHITE_KITCHEN_WALL_OPTIONS: SurfaceOption[] = [
  { id: "blanc", kind: "color", hex: "#B7B6AF", name: { fr: "Blanc", en: "White" } },
  { id: "beige", kind: "color", hex: "#D9C7A7", name: { fr: "Beige chaud", en: "Warm beige" } },
  { id: "anthracite", kind: "color", hex: "#3A3A3C", name: { fr: "Anthracite", en: "Anthracite" } },
];

// Wood kitchen options (2026-11-17, scene 3): colours + the 6 bathroom
// cabinet woods (2026-11-21, AI-rendered per scene). First option of
// each list is the identity (the measured ref), so the first paint is
// the photo itself. NO wall options — the user left no walls mask, so
// the wood scene has no wall control.
export const WOOD_CABINETRY_OPTIONS: SurfaceOption[] = [
  { id: "bois", kind: "color", hex: "#765F46", name: { fr: "Bois", en: "Wood" } },
  { id: "cheneclair", kind: "color", hex: "#A7846E", name: { fr: "Chêne clair", en: "Light oak" } },
  ...cabWoodOptions("wood", ["piemont", "perigord", "limousin"]),
  { id: "black", kind: "color", hex: "#000000", name: { fr: "Black", en: "Black" } },
  ...cabWoodOptions("wood", ["salers", "mokka"]),
  { id: "anthracite", kind: "color", hex: "#3A3A3C", name: { fr: "Anthracite", en: "Anthracite" } },
  { id: "sauge", kind: "color", hex: "#A8B5A0", name: { fr: "Sauge", en: "Sage" } },
  { id: "blanc", kind: "color", hex: "#C7C7C2", name: { fr: "Blanc", en: "White" } },
];

export const WOOD_KITCHEN_FLOOR_OPTIONS: SurfaceOption[] = [
  { id: "parquet", kind: "color", hex: "#8D7459", name: { fr: "Parquet", en: "Parquet" } },
  { id: "blanc", kind: "color", hex: "#EDEAE5", name: { fr: "Blanc", en: "White" } },
  { id: "beige", kind: "color", hex: "#D9C7A7", name: { fr: "Beige chaud", en: "Warm beige" } },
  { id: "anthracite", kind: "color", hex: "#3A3A3C", name: { fr: "Anthracite", en: "Anthracite" } },
  { id: "marbre", kind: "color", hex: "#B7B6B1", name: { fr: "Marbre", en: "Marble" } },
];

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // CORS (2026-11-18, Blob migration): the marble layers now come
    // from Vercel Blob (a different origin). Without crossOrigin the
    // canvas is tainted by the layer and getImageData throws, which
    // blanks the whole scene. Blob sends Access-Control-Allow-Origin:
    // *, so anonymous CORS keeps the canvas clean.
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`failed to load ${src}`));
    img.src = src;
  });
}

type KitchenSceneComposerProps = {
  /** The original photo (the base — never an AI variant). */
  baseImage: string;
  /** Transparent marble layer for the selected marble. */
  marbleLayer: string;
  cabinetry: SurfaceOption;
  floor: SurfaceOption;
  /** Optional: the wood scene has no wall surface, so no wall option. */
  wall?: SurfaceOption;
  /** Optional transparent backsplash layer (2026-11-21): one per
      backsplash option per scene, warped from the AI swatch with the
      user's own magenta mask. Null = no backsplash — the strip keeps
      the selected marble, as before. Drawn LAST, after the wall tint:
      the wall tint uses the pre-backsplash wall mask (which still
      covers the strip), so drawing the backsplash before the tint
      would let a non-default wall colour paint over it. */
  backsplash?: string | null;
  alt: string;
  /** Scene config (masks, refs, working size). Defaults to bl5814. */
  config?: KitchenComposerConfig;
};

export default function KitchenSceneComposer({
  baseImage,
  marbleLayer,
  cabinetry,
  floor,
  wall,
  backsplash,
  alt,
  config = BL5814_KITCHEN_CONFIG,
}: KitchenSceneComposerProps) {
  const SIZE_W = config.sizeW;
  const SIZE_H = config.sizeH;
  const CABINETRY_MASK_URL = config.cabinetryMaskUrl;
  const KITCHEN_FLOOR_MASK_URL = config.floorMaskUrl;
  const KITCHEN_WALL_MASK_URL = config.wallMaskUrl;
  const CABINETRY_REF = config.cabinetryRef;
  const KITCHEN_FLOOR_REF = config.floorRef;
  const KITCHEN_WALL_REF = config.wallRef;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Image cache so switching options never re-downloads.
  const cacheRef = useRef(new Map<string, HTMLImageElement>());
  // Mask pixel data (grayscale alpha, SIZE_W x SIZE_H), loaded once.
  const maskDataRef = useRef<{
    cabinetry: Uint8ClampedArray | null;
    floor: Uint8ClampedArray | null;
    wall: Uint8ClampedArray | null;
  }>({ cabinetry: null, floor: null, wall: null });
  const seqRef = useRef(0);

  useEffect(() => {
    const seq = ++seqRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const getCached = async (src: string) => {
      const cached = cacheRef.current.get(src);
      if (cached) return cached;
      const img = await loadImage(src);
      cacheRef.current.set(src, img);
      return img;
    };

    const getMaskData = async (
      url: string,
      key: "cabinetry" | "floor" | "wall",
    ): Promise<Uint8ClampedArray | null> => {
      if (maskDataRef.current[key]) return maskDataRef.current[key];
      try {
        const img = await getCached(url);
        const off = document.createElement("canvas");
        off.width = SIZE_W;
        off.height = SIZE_H;
        const octx = off.getContext("2d");
        if (!octx) return null;
        octx.drawImage(img, 0, 0, SIZE_W, SIZE_H);
        // The mask is grayscale; the red channel carries the alpha.
        const data = octx.getImageData(0, 0, SIZE_W, SIZE_H).data;
        const alpha = new Uint8ClampedArray(SIZE_W * SIZE_H);
        for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4];
        maskDataRef.current[key] = alpha;
        return alpha;
      } catch {
        return null;
      }
    };

    // Ratio tint inside a mask: new = base x (target / ref), blended
    // by the mask alpha. The identity colour (target == ref) is a
    // no-op and is skipped by the caller.
    const applyTint = (
      imageData: ImageData,
      mask: Uint8ClampedArray,
      target: [number, number, number],
      ref: [number, number, number],
    ) => {
      const d = imageData.data;
      const rr = target[0] / ref[0];
      const gg = target[1] / ref[1];
      const bb = target[2] / ref[2];
      for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
        const a = mask[i] / 255;
        if (a === 0) continue;
        const r = d[p];
        const g = d[p + 1];
        const b = d[p + 2];
        const nr = Math.min(255, r * rr);
        const ng = Math.min(255, g * gg);
        const nb = Math.min(255, b * bb);
        d[p] = r + (nr - r) * a;
        d[p + 1] = g + (ng - g) * a;
        d[p + 2] = b + (nb - b) * a;
      }
    };

    const isIdentity = (
      option: SurfaceOption,
      ref: [number, number, number],
    ) => {
      if (option.kind !== "color" || !option.hex) return false;
      const t = hexToRgb(option.hex);
      // ±1 tolerance (2026-11-18): the refs are measured means and
      // the identity hexes are rounded from them, so they can differ
      // by 1 per channel (e.g. dining floor #897E76 = [137,126,118]
      // vs ref [137,127,118]). A 1-unit tint is invisible, so treat
      // it as identity and skip the getImageData pass.
      return (
        Math.abs(t[0] - ref[0]) <= 1 &&
        Math.abs(t[1] - ref[1]) <= 1 &&
        Math.abs(t[2] - ref[2]) <= 1
      );
    };

    const compose = async () => {
      try {
        const base = await getCached(baseImage);
        if (seq !== seqRef.current) return;
        // Composite offscreen, then paint once, so a control change
        // never flashes a half-finished frame.
        const off = document.createElement("canvas");
        off.width = SIZE_W;
        off.height = SIZE_H;
        const octx = off.getContext("2d");
        if (!octx) return;
        octx.drawImage(base, 0, 0, SIZE_W, SIZE_H);

        // The marble layer on top of the original photo (transparent
        // WebP — the room stays the original photo, only the marble
        // surface changes). If the layer fails to load, the photo
        // shows as-is (no marble) rather than a blank canvas.
        try {
          const layer = await getCached(marbleLayer);
          if (seq !== seqRef.current) return;
          octx.drawImage(layer, 0, 0, SIZE_W, SIZE_H);
        } catch {
          // A missing marble layer leaves the original photo.
        }

        // Cabinetry, floor, then wall (they never overlap, so order
        // is free). The wall is skipped when the scene has none (the
        // wood kitchen: no wall mask, no wall option).
        const tintEntries: Array<
          [
            SurfaceOption,
            string,
            "cabinetry" | "floor" | "wall",
            [number, number, number],
          ]
        > = [
          [cabinetry, CABINETRY_MASK_URL, "cabinetry", CABINETRY_REF],
          [floor, KITCHEN_FLOOR_MASK_URL, "floor", KITCHEN_FLOOR_REF],
        ];
        if (wall && KITCHEN_WALL_MASK_URL && KITCHEN_WALL_REF) {
          tintEntries.push([
            wall,
            KITCHEN_WALL_MASK_URL,
            "wall",
            KITCHEN_WALL_REF,
          ]);
        }
        for (const [option, maskUrl, maskKey, ref] of tintEntries) {
          if (seq !== seqRef.current) return;
          if (option.kind === "wood" && option.layer) {
            try {
              const layer = await getCached(option.layer);
              if (seq !== seqRef.current) return;
              octx.drawImage(layer, 0, 0, SIZE_W, SIZE_H);
            } catch {
              // A missing wood layer leaves the surface as-is.
            }
          } else if (
            option.kind === "color" &&
            option.hex &&
            !isIdentity(option, ref)
          ) {
            const mask = await getMaskData(maskUrl, maskKey);
            if (seq !== seqRef.current) return;
            if (mask) {
              const imageData = octx.getImageData(0, 0, SIZE_W, SIZE_H);
              applyTint(imageData, mask, hexToRgb(option.hex), ref);
              octx.putImageData(imageData, 0, 0);
            }
          }
        }

        if (seq !== seqRef.current) return;
        ctx.clearRect(0, 0, SIZE_W, SIZE_H);
        ctx.drawImage(off, 0, 0);
      } catch {
        // If the base fails, the canvas stays blank and the parent's
        // loading state / fallback image covers it.
      }
    };

    // Backsplash (2026-11-21): drawn on the DISPLAY canvas, after the
    // offscreen composite is painted — i.e. after the wall tint, which
    // uses the pre-backsplash wall mask. A missing layer leaves the
    // strip as the selected marble, as before.
    const drawBacksplash = async () => {
      if (!backsplash) return;
      try {
        const layer = await getCached(backsplash);
        if (seq !== seqRef.current) return;
        const canvas = canvasRef.current;
        const ctx2 = canvas?.getContext("2d");
        if (!canvas || !ctx2) return;
        ctx2.drawImage(layer, 0, 0, SIZE_W, SIZE_H);
      } catch {
        // A missing backsplash layer leaves the strip as-is.
      }
    };

    compose().then(() => {
      if (seq === seqRef.current) drawBacksplash();
    });
  }, [baseImage, marbleLayer, cabinetry, floor, wall, backsplash, config]);

  return (
    <canvas
      ref={canvasRef}
      width={SIZE_W}
      height={SIZE_H}
      role="img"
      aria-label={alt}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}
