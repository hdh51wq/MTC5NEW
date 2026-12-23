"use client";

import { useEffect, useRef } from "react";

import { configuratorMarbles } from "@/data/configuratorMarbles";
import { BLOB_LAYERS_BASE } from "@/lib/admin/marbles";

// ---------------------------------------------------------------------------
// Tables scene — live marble / wall / floor composer (2026-11-14, new
// dining photo). Same layer system as the kitchen (KitchenSceneComposer):
// the base is the ORIGINAL photo, the marble is a small transparent
// layer drawn on top of it (one layer per marble, extracted from the AI
// photo with the user's own mask — the far strip fixed in mask v2), then
// the wall and the floor are composited live on top. The three controls
// are independent and cumulative: changing one never resets the others,
// because the marble, wall and floor are layers on the same photo
// (4 marbles x 10 walls x 8 floors = 320 combinations from 1 photo +
// 4 marble layers + 2 masks + 5 wood layers, no pre-rendered explosion).
//
// How it works (same math as the offline Python scripts, so the live
// result matches the test renders):
//  - MARBLE: transparent WebP layer (1024, ~16-23 KB), drawn over the
//    base. The layer is the AI marble cut by the user's v2 marble mask
//    (tabletop only). PEDESTAL (2026-11-23, dining only): a second
//    transparent WebP layer for the pedestal, cut by the user's v1
//    pedestal mask — drawn right after the tabletop layer. The two
//    masks never overlap, so the order is free. The oval has no
//    separate pedestal surface (its legs are inside the marble layer).
//  - COLOURS: ratio tint, new = base x (target / ref), applied inside
//    the feathered mask. Refs are the measured current colours of the
//    NEW photo: wall (103,97,91) — dark grey plaster — floor
//    (137,127,118) — grey-brown tiles. Done in JS with getImageData
//    at 1024 (the display is ~700 px, so 1024 is plenty).
//  - WOOD: pre-rendered transparent layers (lighting baked from the
//    original photo — the wall/floor luminance is the photo itself, so
//    the baked light reads right on every marble). The layers carry
//    the floor perspective warp and the wall foreshortening, so no
//    warp runs in the browser. The art piece on the right wall is NOT
//    in the wall mask (the user left its faces unpainted), so it stays
//    white — a separate object, not wall — and the rug is NOT in the
//    floor mask, so it stays woven.
// Masks, marble layers and wood layers live in
// public/configurateur/photo-tables/dining/; the render scripts are
// ~/workspace/sam-tables-new/ (extract_layers_tables.py,
// render_wood_layers_new.py).
// ---------------------------------------------------------------------------

export type SurfaceKind = "color" | "wood";

export type SurfaceOption = {
  id: string;
  kind: SurfaceKind;
  /** Colour hex, e.g. "#C67B5C" (colour options only). */
  hex?: string;
  /** Pre-rendered transparent layer URL (wood options only). */
  layer?: string;
  /** Small thumbnail for the swatch (wood options only). */
  thumb?: string;
  name: { fr: string; en: string };
};

// Measured on the NEW photo (2026-11-14) inside the user's masks:
// wall = mean of the right-wall mask, floor = mean of the floor mask.
export const WALL_REF: [number, number, number] = [103, 97, 91];
export const FLOOR_REF: [number, number, number] = [137, 127, 118];

// ---------------------------------------------------------------------------
// Second tables scene — the oval table (2026-11-18). Same composer,
// different photo: the masks are the user's own v1 masks for the oval
// photo (1280x1280, resized to 1024x1024 + feathered), and the refs
// are the measured mean colours of the original oval photo inside
// those masks (wall 191/189/189, floor 176/169/166). The photo is
// square, so the working size is 1024x1024. The surface options are
// colours only (no wood layers yet — the dining wood layers are baked
// to the dining masks and do not fit this photo); the first option of
// each list is the identity, so the first paint is the photo itself.
// ---------------------------------------------------------------------------

export type TablesComposerConfig = {
  wallMaskUrl: string;
  floorMaskUrl: string;
  wallRef: [number, number, number];
  floorRef: [number, number, number];
  size: number;
};

export const DINING_TABLES_CONFIG: TablesComposerConfig = {
  wallMaskUrl: "/configurateur/photo-tables/dining/masks/wall.png",
  floorMaskUrl: "/configurateur/photo-tables/dining/masks/floor.png",
  wallRef: WALL_REF,
  floorRef: FLOOR_REF,
  size: 1024,
};

export const OVAL_TABLES_CONFIG: TablesComposerConfig = {
  wallMaskUrl: "/configurateur/photo-tables/oval/masks/wall.png",
  floorMaskUrl: "/configurateur/photo-tables/oval/masks/floor.png",
  wallRef: [191, 189, 189],
  floorRef: [176, 169, 166],
  size: 1024,
};

// Oval wall options: Blanc only (2026-12-06, user request — Beige chaud
// and Anthracite removed). The hex is pure white #FFFFFF, NOT the
// measured wall #BFBDBC, so the circle icon reads white AND the wall
// itself repaints white on load (ratio tint 255/191) instead of
// staying the photo's grey — that is the point of "Mur blanc".
export const OVAL_WALL_OPTIONS: SurfaceOption[] = [
  // 2026-12-19: Blanc is no longer the default — "Par défaut" (the
  // photo's own measured wall #BFBDBC, identity tint) comes first.
  { id: "defaut", kind: "color", hex: "#BFBDBC", name: { fr: "Par défaut", en: "Default" } },
  { id: "blanc", kind: "color", hex: "#FFFFFF", name: { fr: "Blanc", en: "White" } },
];

// Oval floor marble options (2026-12-06, user request): the 7 stones
// the user picked, in their order. Layers live at
// layers/tables/oval/floor-<slug>.webp on Pages, extracted from the
// user-approved renders with the oval floor mask (1024x1024).
const OVAL_FLOOR_MARBLE_SLUGS = [
  "marbre-calacatta-micheal-angelo",
  "marbre-botticino",
  "marbre-crema-marfil",
  "marbre-blanc-veine",
  "travertin-romain-classique-ciment",
  "travertin-romain-classique-resine-transparente",
  "travertin-navona-resine-transparente",
];

// 2026-12-19: Botticino floor zoomed out, Navona Résine floor black
// points a little smaller — v2 layer paths.
const OVAL_FLOOR_LAYER_VERSIONS: Record<string, string> = {
  "marbre-botticino": "-v2",
  "travertin-navona-resine-transparente": "-v2",
};
const ovalFloorMarbleLayerUrl = (slug: string) =>
  `${BLOB_LAYERS_BASE}/tables/oval/floor-${slug}${OVAL_FLOOR_LAYER_VERSIONS[slug] ?? ""}.webp`;

// Oval floor options (2026-12-06, user request): the tints are gone
// except Gris, renamed "Par défaut" — it is the identity (the measured
// current floor #AFA8A6), so the first paint is the photo itself.
// The 7 marble floors follow it (kind "wood" = has a layer + thumb).
export const OVAL_FLOOR_OPTIONS: SurfaceOption[] = [
  { id: "gris", kind: "color", hex: "#AFA8A6", name: { fr: "Par défaut", en: "Default" } },
  ...OVAL_FLOOR_MARBLE_SLUGS.map((slug): SurfaceOption => {
    const product = configuratorMarbles.find((p) => p.slug === slug);
    return {
      id: slug,
      kind: "wood",
      layer: ovalFloorMarbleLayerUrl(slug),
      thumb: product?.image,
      name: product?.name ?? { fr: slug, en: slug },
    };
  }),
];

export const WALL_OPTIONS: SurfaceOption[] = [
  // Gris is the measured current wall (the identity — the first paint
  // is the photo itself), so it is the default.
  // Colours only (2026-11-26, user request): the three wood wall
  // options (Lambris brut / Lambris foncé / Lambris brun) were
  // removed from the wall list, so no "mur bois" remains. The floor
  // keeps its wood options; only the wall list is colours-only.
  { id: "gris", kind: "color", hex: "#67615B", name: { fr: "Gris", en: "Grey" } },
  { id: "blanc", kind: "color", hex: "#C1BDBC", name: { fr: "Blanc", en: "White" } },
  { id: "beige", kind: "color", hex: "#D9C7A7", name: { fr: "Beige chaud", en: "Warm beige" } },
  { id: "anthracite", kind: "color", hex: "#3A3A3C", name: { fr: "Anthracite", en: "Anthracite" } },
];

export const FLOOR_OPTIONS: SurfaceOption[] = [
  // Gris is the measured current floor (the identity — the first paint
  // is the photo itself), so it is the default.
  { id: "gris", kind: "color", hex: "#897E76", name: { fr: "Gris", en: "Grey" } },
  { id: "boisclair", kind: "color", hex: "#C9A876", name: { fr: "Bois clair", en: "Light wood" } },
  { id: "boisfonce", kind: "color", hex: "#7A5C3E", name: { fr: "Bois foncé", en: "Dark wood" } },
  { id: "charbon", kind: "color", hex: "#2E2E30", name: { fr: "Charbon", en: "Charcoal" } },
  { id: "blanc", kind: "color", hex: "#EDEAE5", name: { fr: "Blanc", en: "White" } },
  { id: "boismiel", kind: "color", hex: "#B98A4E", name: { fr: "Bois miel", en: "Honey wood" } },
  {
    id: "oak",
    kind: "wood",
    layer: "/configurateur/photo-tables/dining/wood/floor-oak.webp",
    thumb: "/configurateur/photo-tables/thumbs/floor-oak.jpg",
    name: { fr: "Chêne", en: "Oak" },
  },
  {
    id: "dark",
    kind: "wood",
    layer: "/configurateur/photo-tables/dining/wood/floor-dark.webp",
    thumb: "/configurateur/photo-tables/thumbs/floor-dark.jpg",
    name: { fr: "Bois foncé", en: "Dark wood" },
  },
];

// Working resolution: the masks, marble layers and wood layers are
// 1024, the display is ~700 px, so 1024 is sharp and the tint loop
// stays fast (~1M px). The dining and oval configs both use 1024.
// (The mask URLs and refs live in the configs above, not here.)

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

type TablesSceneComposerProps = {
  /** The original dining photo (the base — never changes). */
  baseImage: string;
  /** Transparent marble layer for the selected marble. */
  marbleLayer: string;
  /** Transparent marble layer for the pedestal (dining only, 2026-11-23).
      When absent (oval, or a marble with no pedestal layer yet) the
      photo's pedestal stays as it is. */
  pedestalLayer?: string;
  wall: SurfaceOption;
  floor: SurfaceOption;
  alt: string;
  /** Scene config (masks, refs, working size). Defaults to the
      dining scene; the oval scene passes OVAL_TABLES_CONFIG. */
  config?: TablesComposerConfig;
};

export default function TablesSceneComposer({
  baseImage,
  marbleLayer,
  pedestalLayer,
  wall,
  floor,
  alt,
  config = DINING_TABLES_CONFIG,
}: TablesSceneComposerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // The working size comes from the config (both scenes use 1024).
  const SIZE = config.size;
  const WALL_MASK_URL = config.wallMaskUrl;
  const FLOOR_MASK_URL = config.floorMaskUrl;
  const WALL_REF = config.wallRef;
  const FLOOR_REF = config.floorRef;
  // Image cache so switching options never re-downloads.
  const cacheRef = useRef(new Map<string, HTMLImageElement>());
  // Mask pixel data (grayscale alpha, SIZE x SIZE), loaded once.
  const maskDataRef = useRef<{
    wall: Uint8ClampedArray | null;
    floor: Uint8ClampedArray | null;
  }>({ wall: null, floor: null });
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
      key: "wall" | "floor",
    ): Promise<Uint8ClampedArray | null> => {
      if (maskDataRef.current[key]) return maskDataRef.current[key];
      try {
        const img = await getCached(url);
        const off = document.createElement("canvas");
        off.width = SIZE;
        off.height = SIZE;
        const octx = off.getContext("2d");
        if (!octx) return null;
        octx.drawImage(img, 0, 0, SIZE, SIZE);
        // The mask is grayscale; the red channel carries the alpha.
        const data = octx.getImageData(0, 0, SIZE, SIZE).data;
        const alpha = new Uint8ClampedArray(SIZE * SIZE);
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
        off.width = SIZE;
        off.height = SIZE;
        const octx = off.getContext("2d");
        if (!octx) return;
        octx.drawImage(base, 0, 0, SIZE, SIZE);

        // Marble layer on top of the original photo.
        try {
          const marble = await getCached(marbleLayer);
          if (seq !== seqRef.current) return;
          octx.drawImage(marble, 0, 0, SIZE, SIZE);
        } catch {
          // A missing marble layer leaves the original tabletop.
        }

        // Pedestal layer (2026-11-23, dining only): the pedestal's
        // own marble, drawn right after the tabletop layer.
        if (pedestalLayer) {
          try {
            const pedestal = await getCached(pedestalLayer);
            if (seq !== seqRef.current) return;
            octx.drawImage(pedestal, 0, 0, SIZE, SIZE);
          } catch {
            // A missing pedestal layer leaves the photo's grey pedestal.
          }
        }

        // Wall, then floor (they never overlap, so order is free).
        for (const [option, maskUrl, maskKey, ref] of [
          [wall, WALL_MASK_URL, "wall", WALL_REF],
          [floor, FLOOR_MASK_URL, "floor", FLOOR_REF],
        ] as const) {
          if (seq !== seqRef.current) return;
          if (option.kind === "wood" && option.layer) {
            try {
              const layer = await getCached(option.layer);
              if (seq !== seqRef.current) return;
              octx.drawImage(layer, 0, 0, SIZE, SIZE);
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
              const imageData = octx.getImageData(0, 0, SIZE, SIZE);
              applyTint(imageData, mask, hexToRgb(option.hex), ref);
              octx.putImageData(imageData, 0, 0);
            }
          }
        }

        if (seq !== seqRef.current) return;
        ctx.clearRect(0, 0, SIZE, SIZE);
        ctx.drawImage(off, 0, 0);
      } catch {
        // If the base fails, the canvas stays blank and the parent's
        // loading state / fallback image covers it.
      }
    };

    compose();
  }, [baseImage, marbleLayer, pedestalLayer, wall, floor, config]);

  return (
    <canvas
      ref={canvasRef}
      width={SIZE}
      height={SIZE}
      role="img"
      aria-label={alt}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}
