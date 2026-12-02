"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useLocale } from "next-intl";
import type { Product } from "@/types/content";
import type { SurfaceOption } from "./TablesSceneComposer";
import type { ConfiguratorFinish } from "./KitchenViewer";

type WaterfallIslandSink3DViewerProps = {
  product: Product;
  finish: ConfiguratorFinish;
  active: boolean;
  fallbackImage: string;
  /** The selected cabinetry option (Meubles tab) — drives the timber body. */
  cabinetry: SurfaceOption;
};

const HOME_POSITION = new THREE.Vector3(230, 180, 310);
const HOME_TARGET = new THREE.Vector3(0, 44, 0);

/**
 * Waterfall island WITH SINK (2026-11-24, user's 2D orthographic
 * sheet waterfall_island_with_sink_orthographic_sheet.png — the
 * dimensions are the source of truth, read off the sheet):
 * - Top slab: 270 long (x) x 115 deep (z) x 5 thick (y 86..91),
 *   white marble with gold veining, 35 cm seating overhang.
 * - Body: timber cabinets, 80 deep (z -57.5..22.5, flush with the
 *   back edge), 86 high (y 0..86), flush with the waterfall legs.
 *   The body spans between the legs (260 long, x -130..130); the
 *   sheet's "270" is the island's overall length including the legs.
 * - Legs: 5 cm marble at each end (x -135..-130 and 130..135),
 *   80 deep (z -57.5..22.5), 86 high, flush with the body.
 * - Sink cutout (undermount): 80 x 45 cm, R3 corners, centre
 *   (-37, -23) in (x, z) — measured off the top view (sink x
 *   58..138.5 cm from the left edge, z 11.7..57.1 cm from the back
 *   edge). Tap hole: Ø5 cm at (-37, -52.5), 8 cm behind the sink
 *   per the sheet (measured 6.6 cm centre-to-edge on the drawing;
 *   the drawn position is used).
 * - The basin is an undermount bowl below the cutout (not
 *   dimensioned on the sheet): 20 cm deep, stainless steel.
 * Coordinates: x = length (-135..135), z = depth (-57.5..57.5,
 * back edge -57.5, seating/front edge +57.5), y = height (0..91).
 */
const TOP_LENGTH = 270;
const TOP_DEPTH = 115;
const TOP_THICK = 5;
const ISLAND_HEIGHT = 91;
const BODY_LENGTH = 260;
const BODY_DEPTH = 80;
const BODY_Z0 = -57.5;
const BODY_Z1 = 22.5;
const LEG_THICK = 5;
const SINK_W = 80;
const SINK_D = 45;
const SINK_R = 3;
const SINK_CX = -37;
const SINK_CZ = -23;
const TAP_D = 5;
const TAP_CX = -37;
const TAP_CZ = -52.5;
const BASIN_W = 77;
const BASIN_D = 42;
const BASIN_R = 3;
const BASIN_DEPTH = 20;
const CAVITY_W = 78;
const CAVITY_D = 43;

/** The three maps derived from one catalogue texture photo, plus the
 * brightness factor that drives the white-stone material fix. */
type StoneMaps = {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  factor: number;
};

type ViewerState = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  material: THREE.MeshPhysicalMaterial;
  cabinetryMaterial: THREE.MeshStandardMaterial;
  cache: Map<string, StoneMaps>;
  cabinetryCache: Map<string, THREE.Texture>;
  seq: number;
  maxAniso: number;
  applyMaterial: () => void;
  applyCabinetry: () => void;
  resize: () => void;
  renderOnce: () => void;
  dispose: () => void;
};

function webglSupported(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") || canvas.getContext("webgl"),
    );
  } catch {
    return false;
  }
}

function smoothstep01(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

/** Rounded rectangle centred at (cx, cy), w along x, d along y,
 * corner radius r. Appended to a Shape or Path. */
function roundedRectPath(
  path: THREE.Path,
  cx: number,
  cy: number,
  w: number,
  d: number,
  r: number,
) {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = cy - d / 2;
  const y1 = cy + d / 2;
  path.moveTo(x0 + r, y0);
  path.lineTo(x1 - r, y0);
  path.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x1, y1 - r);
  path.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
  path.lineTo(x0 + r, y1);
  path.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(x0, y0 + r);
  path.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
  path.closePath();
}

/**
 * Top slab: 270 x 115 x 5, with the sink cutout (80 x 45 R3) and
 * the tap hole (Ø5) through it. Drawn in (x, z) — shape x = world
 * x, shape y = world z — extruded 5, then rotated so the extrusion
 * runs along world Y (y 86..91). The slab is one marble piece; the
 * grain continuity over the mitre is handled by the UV mapping
 * below, not by geometry.
 */
function buildTopSlabGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-TOP_LENGTH / 2, -TOP_DEPTH / 2);
  shape.lineTo(TOP_LENGTH / 2, -TOP_DEPTH / 2);
  shape.lineTo(TOP_LENGTH / 2, TOP_DEPTH / 2);
  shape.lineTo(-TOP_LENGTH / 2, TOP_DEPTH / 2);
  shape.closePath();
  const sink = new THREE.Path();
  roundedRectPath(sink, SINK_CX, SINK_CZ, SINK_W, SINK_D, SINK_R);
  shape.holes.push(sink);
  const tap = new THREE.Path();
  tap.absarc(TAP_CX, TAP_CZ, TAP_D / 2, 0, Math.PI * 2, true);
  shape.holes.push(tap);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: TOP_THICK,
    bevelEnabled: false,
    steps: 1,
    curveSegments: 24,
  });
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, ISLAND_HEIGHT, 0);
  return geometry;
}

/** One waterfall leg: 5 (x) x 86 (y) x 80 (z), at one end, flush
 * with the body (z -57.5..22.5). */
function buildLegGeometry(isRight: boolean): THREE.BoxGeometry {
  const geometry = new THREE.BoxGeometry(
    LEG_THICK,
    ISLAND_HEIGHT - TOP_THICK,
    BODY_DEPTH,
  );
  geometry.translate(
    isRight
      ? TOP_LENGTH / 2 - LEG_THICK / 2
      : -TOP_LENGTH / 2 + LEG_THICK / 2,
    (ISLAND_HEIGHT - TOP_THICK) / 2,
    (BODY_Z0 + BODY_Z1) / 2,
  );
  return geometry;
}

/**
 * Timber body: 260 x 80 x 86, between the legs, with a vertical
 * cavity (78 x 43 R3) for the undermount basin — the body has no
 * top panel over the sink, so the basin hangs in the cavity and is
 * visible through the cutout. Drawn in (x, z), extruded 86
 * vertically, same transform as the top slab.
 */
function buildBodyGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-BODY_LENGTH / 2, BODY_Z0);
  shape.lineTo(BODY_LENGTH / 2, BODY_Z0);
  shape.lineTo(BODY_LENGTH / 2, BODY_Z1);
  shape.lineTo(-BODY_LENGTH / 2, BODY_Z1);
  shape.closePath();
  const cavity = new THREE.Path();
  roundedRectPath(cavity, SINK_CX, SINK_CZ, CAVITY_W, CAVITY_D, SINK_R);
  shape.holes.push(cavity);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: ISLAND_HEIGHT - TOP_THICK,
    bevelEnabled: false,
    steps: 1,
    curveSegments: 24,
  });
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, ISLAND_HEIGHT - TOP_THICK, 0);
  return geometry;
}

/** One cabinet door panel on the seating side: 85 wide, 84 high,
 * 1 cm proud of the body front (z 22.5..23.5). Three doors across
 * the 260 body with 2.5 cm gaps. */
function buildDoorGeometry(centreX: number): THREE.BoxGeometry {
  const geometry = new THREE.BoxGeometry(85, 84, 1);
  geometry.translate(centreX, 43, BODY_Z1 + 0.5);
  return geometry;
}

/**
 * Undermount basin, stainless steel: a rounded-rect ring (outer
 * 77 x 42 R3, inner 73 x 38 R3) 20 deep, hanging from the slab
 * underside (y 86) down to y 66. The ring is 0.5 cm smaller than
 * the body cavity all round, so no faces coincide (no z-fighting).
 */
function buildBasinRingGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  roundedRectPath(shape, SINK_CX, SINK_CZ, BASIN_W, BASIN_D, BASIN_R);
  const inner = new THREE.Path();
  roundedRectPath(inner, SINK_CX, SINK_CZ, BASIN_W - 4, BASIN_D - 4, BASIN_R);
  shape.holes.push(inner);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: BASIN_DEPTH,
    bevelEnabled: false,
    steps: 1,
    curveSegments: 24,
  });
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, ISLAND_HEIGHT - TOP_THICK, 0);
  return geometry;
}

/** Basin bottom plate: 73 x 38 R3, 1 thick, at y 66..67. */
function buildBasinBottomGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  roundedRectPath(shape, SINK_CX, SINK_CZ, BASIN_W - 4, BASIN_D - 4, BASIN_R);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 1,
    bevelEnabled: false,
    steps: 1,
    curveSegments: 24,
  });
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, ISLAND_HEIGHT - TOP_THICK - BASIN_DEPTH + 1, 0);
  return geometry;
}

/**
 * Box-projected UVs for the top slab, in world space. One texture
 * spans the whole slab (a single slab, no tiling), and the grain
 * runs CONTINUOUSLY over the 45° mitre (the sheet's requirement,
 * and the client's vein rule): the top face maps the full texture
 * (u along the 270 length, v along the 115 depth), and each outer
 * edge wall continues the top's edge strip down — the right edge
 * from u = 1, the left edge from u = 0, the front edge from v = 1,
 * the back edge from v = 0, all at the same vein scale (270 cm per
 * texture unit in u, 115 cm in v). The cutout walls (sink / tap)
 * sample the texture at the cutout's own location (planar x-z
 * projection), so the vein runs straight down from the top surface
 * into the cutout instead of jumping to an unrelated strip.
 */
function topSlabUVs(geometry: THREE.BufferGeometry) {
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const nor = geometry.attributes.normal as THREE.BufferAttribute;
  const count = pos.count;
  const uv = new Float32Array(count * 2);
  for (let i = 0; i < count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    const nz = Math.abs(nor.getZ(i));
    let u = 0;
    let v = 0;
    if (ny >= nx && ny >= nz) {
      // Top / underside: full texture, 270 x 115.
      u = (x + TOP_LENGTH / 2) / TOP_LENGTH;
      v = (z + TOP_DEPTH / 2) / TOP_DEPTH;
    } else if (Math.abs(x) >= TOP_LENGTH / 2 - 0.5 || Math.abs(z) >= TOP_DEPTH / 2 - 0.5) {
      // Outer edge wall: continue the top's edge strip.
      if (nx >= nz) {
        u = x > 0 ? 1 - (ISLAND_HEIGHT - y) / TOP_LENGTH : (ISLAND_HEIGHT - y) / TOP_LENGTH;
        v = (z + TOP_DEPTH / 2) / TOP_DEPTH;
      } else if (nor.getZ(i) > 0) {
        u = (x + TOP_LENGTH / 2) / TOP_LENGTH;
        v = 1 - (ISLAND_HEIGHT - y) / TOP_DEPTH;
      } else {
        u = (x + TOP_LENGTH / 2) / TOP_LENGTH;
        v = (ISLAND_HEIGHT - y) / TOP_DEPTH;
      }
    } else {
      // Cutout wall (sink / tap): the texture at the cutout's location.
      u = (x + TOP_LENGTH / 2) / TOP_LENGTH;
      v = (z + TOP_DEPTH / 2) / TOP_DEPTH;
    }
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

/**
 * UVs for one waterfall leg (BoxGeometry, already translated to its
 * world position). The outer face is the waterfall: it continues
 * the top's edge strip down (right leg from u = 1, left leg from
 * u = 0, at the same 270 cm per unit as the top), so the vein runs
 * straight over the mitre and down the leg. The thin front/back
 * strips sample the texture at the leg's own location.
 */
function legUVs(geometry: THREE.BufferGeometry, isRight: boolean) {
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const nor = geometry.attributes.normal as THREE.BufferAttribute;
  const count = pos.count;
  const uv = new Float32Array(count * 2);
  for (let i = 0; i < count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    let u = 0;
    let v = 0;
    if (ny >= nx && ny >= Math.abs(nor.getZ(i))) {
      u = (x + TOP_LENGTH / 2) / TOP_LENGTH;
      v = (z + TOP_DEPTH / 2) / TOP_DEPTH;
    } else if (nx >= Math.abs(nor.getZ(i))) {
      u = isRight
        ? 1 - (ISLAND_HEIGHT - y) / TOP_LENGTH
        : (ISLAND_HEIGHT - y) / TOP_LENGTH;
      v = (z + TOP_DEPTH / 2) / TOP_DEPTH;
    } else {
      u = (x + TOP_LENGTH / 2) / TOP_LENGTH;
      v = y / TOP_DEPTH;
    }
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

/**
 * UVs for the timber body and door panels: the wood texture tiled
 * at ~130 cm per tile, so the grain scale is the same on the body
 * and the doors and the doors' grain aligns with the body's front.
 * (For a flat-colour cabinetry option the material has no map, so
 * these UVs are inert.)
 */
function bodyUVs(geometry: THREE.BufferGeometry) {
  const TILE = 130;
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const nor = geometry.attributes.normal as THREE.BufferAttribute;
  const count = pos.count;
  const uv = new Float32Array(count * 2);
  for (let i = 0; i < count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    const nz = Math.abs(nor.getZ(i));
    let u = 0;
    let v = 0;
    if (ny >= nx && ny >= nz) {
      u = (x + BODY_LENGTH / 2) / TILE;
      v = (z - BODY_Z0) / TILE;
    } else if (nx >= nz) {
      u = (z - BODY_Z0) / TILE;
      v = y / TILE;
    } else {
      u = (x + BODY_LENGTH / 2) / TILE;
      v = y / TILE;
    }
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

function drawImageToCanvas(
  image: HTMLImageElement,
  maxSide: number,
): HTMLCanvasElement {
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const w = Math.max(1, Math.round(image.width * scale));
  const h = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement("canvas");
  // Portrait textures are rotated -90 degrees so the vein flow runs
  // along the island length (x axis) instead of across it.
  const portrait = h > w;
  canvas.width = portrait ? h : w;
  canvas.height = portrait ? w : h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  if (portrait) {
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(image, -w / 2, -h / 2, w, h);
    ctx.restore();
  } else {
    ctx.drawImage(image, 0, 0, w, h);
  }
  return canvas;
}

/**
 * Builds the colour, bump and roughness maps for one stone from its
 * catalogue photo, plus the white-stone brightness factor. All three
 * maps come from the SAME single canvas (one slab, no mirroring, no
 * tiling) so they line up. The factor is a smoothstep of the average
 * Rec.709 luminance from 0.55 to 0.85, scaled back by the share of
 * near-black pixels so high-contrast stones like Panda stay at 0:
 * Calacatta and Calacatta Gold measure 1.0, Taj Mahal 0.81, Panda
 * and Noir Aziza 0.
 */
function buildStoneMaps(
  image: HTMLImageElement,
  maxAniso: number,
): StoneMaps {
  const canvas = drawImageToCanvas(image, 1024);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2d context unavailable");
  }
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  const count = canvas.width * canvas.height;
  const lum = new Float32Array(count);
  let lumSum = 0;
  let dark = 0;
  for (let i = 0; i < count; i += 1) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    lum[i] = l;
    lumSum += l;
    if (l < 64 / 255) dark += 1;
  }
  const avgLum = lumSum / count;
  const darkFrac = dark / count;
  const factor =
    smoothstep01((avgLum - 0.55) / 0.3) *
    THREE.MathUtils.clamp(1 - darkFrac / 0.15, 0, 1);

  // Bright stones only: darken slightly and raise the contrast around
  // the darkened mean luminance so the grey/gold veins read against
  // the white base instead of washing out. Done BEFORE deriving the
  // bump/roughness maps so all three stay aligned.
  const darken = 1 - 0.08 * factor;
  const contrast = 1 + 0.35 * factor;
  const meanDark = avgLum * 255 * darken;
  for (let i = 0; i < count; i += 1) {
    for (let c = 0; c < 3; c += 1) {
      const idx = i * 4 + c;
      const value = meanDark + (data[idx] * darken - meanDark) * contrast;
      data[idx] = Math.min(255, Math.max(0, value));
    }
    // Recompute luminance from the adjusted pixels for the maps below.
    lum[i] =
      (0.2126 * data[i * 4] +
        0.7152 * data[i * 4 + 1] +
        0.0722 * data[i * 4 + 2]) /
      255;
  }
  ctx.putImageData(imageData, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.repeat.set(1, 1);
  map.anisotropy = maxAniso;

  // Bump: luminance of the adjusted texture, subtle (flat print, not
  // carved relief).
  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = canvas.width;
  bumpCanvas.height = canvas.height;
  const bumpCtx = bumpCanvas.getContext("2d");
  const bumpData = bumpCtx
    ? bumpCtx.createImageData(canvas.width, canvas.height)
    : null;
  if (bumpCtx && bumpData) {
    for (let i = 0; i < count; i += 1) {
      const gray = Math.round(lum[i] * 255);
      bumpData.data[i * 4] = gray;
      bumpData.data[i * 4 + 1] = gray;
      bumpData.data[i * 4 + 2] = gray;
      bumpData.data[i * 4 + 3] = 255;
    }
    bumpCtx.putImageData(bumpData, 0, 0);
  }
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.ClampToEdgeWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.repeat.set(1, 1);
  bumpMap.anisotropy = maxAniso;

  // Roughness: bright base is glossy, dark veins are rougher. The
  // base/vein values themselves scale with the brightness factor, so
  // white stones are rougher overall.
  const baseRough = 0.1 + 0.4 * factor;
  const veinRough = 0.35 + 0.3 * factor;
  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = canvas.width;
  roughCanvas.height = canvas.height;
  const roughCtx = roughCanvas.getContext("2d");
  const roughData = roughCtx
    ? roughCtx.createImageData(canvas.width, canvas.height)
    : null;
  if (roughCtx && roughData) {
    for (let i = 0; i < count; i += 1) {
      const rough = veinRough + (baseRough - veinRough) * lum[i];
      const gray = Math.round(Math.min(1, Math.max(0, rough)) * 255);
      roughData.data[i * 4] = gray;
      roughData.data[i * 4 + 1] = gray;
      roughData.data[i * 4 + 2] = gray;
      roughData.data[i * 4 + 3] = 255;
    }
    roughCtx.putImageData(roughData, 0, 0);
  }
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.ClampToEdgeWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.repeat.set(1, 1);
  roughnessMap.anisotropy = maxAniso;

  return { map, bumpMap, roughnessMap, factor };
}

export default function WaterfallIslandSink3DViewer({
  product,
  finish,
  active,
  fallbackImage,
  cabinetry,
}: WaterfallIslandSink3DViewerProps) {
  const locale = useLocale();
  const wrapRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<ViewerState | null>(null);
  const currentMapsRef = useRef<StoneMaps | null>(null);
  const finishRef = useRef<ConfiguratorFinish>(finish);
  finishRef.current = finish;
  const cabinetryRef = useRef<SurfaceOption>(cabinetry);
  cabinetryRef.current = cabinetry;
  const cabSeqRef = useRef(0);
  const activeRef = useRef(active);
  activeRef.current = active;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [supported] = useState(webglSupported);
  const [isFullscreen, setIsFullscreen] = useState(false);
  // Drag hint (2026-11-24, user request): shown centred with a fade
  // each time the 3D view opens, then fades out on its own (or as
  // soon as the user starts dragging).
  const [showHint, setShowHint] = useState(false);

  // UI strings are locale-based, not from the configuratorTables
  // dictionary: those keys describe a dining table ("Chargement de
  // la table 3D…", oval-table alt text), which would be wrong here.
  const loadingLabel =
    locale === "fr" ? "Chargement de l'îlot 3D…" : "Loading the 3D island…";
  const zoomInLabel = locale === "fr" ? "Zoom avant" : "Zoom in";
  const zoomOutLabel = locale === "fr" ? "Zoom arrière" : "Zoom out";
  const fullscreenLabel = locale === "fr" ? "Plein écran" : "Fullscreen";
  const webglUnavailableLabel =
    locale === "fr"
      ? "La vue 3D n'est pas disponible sur cet appareil ou ce navigateur. Voici la photo de référence :"
      : "The 3D view is not available on this device or browser. Here is the reference photo:";
  const referenceAltLabel =
    locale === "fr"
      ? "Cuisine en bois avec îlot central en marbre"
      : "Wood kitchen with a central marble island";
  const dragHint =
    locale === "fr" ? "Glisser pour tourner" : "Drag to rotate";
  const resetLabel =
    locale === "fr" ? "Réinitialiser la vue" : "Reset view";

  // The scene is built once, on first mount; stone, cabinetry and
  // finish are synced by the effects below.
  useEffect(() => {
    if (!supported) return;
    const mount = mountRef.current;
    const wrap = wrapRef.current;
    if (!mount || !wrap) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xece7de);

    const camera = new THREE.PerspectiveCamera(
      38,
      mount.clientWidth / Math.max(mount.clientHeight, 1),
      1,
      2000,
    );
    camera.position.copy(HOME_POSITION);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(HOME_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 150;
    controls.maxDistance = 800;
    controls.maxPolarAngle = (85 * Math.PI) / 180;

    // The canvas must not trap page scrolling. OrbitControls swallows
    // every wheel event over the canvas to zoom, so plain wheel events
    // are stopped before the controls see them (the page scrolls
    // normally); only Ctrl/Cmd + wheel reaches the controls and zooms.
    // Touch: vertical drags scroll the page while drags still rotate.
    renderer.domElement.style.touchAction = "pan-y";
    const wheelGuard = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) return;
      event.stopImmediatePropagation();
    };
    mount.addEventListener("wheel", wheelGuard, {
      capture: true,
      passive: true,
    });

    // Reflections and ambient light come from a studio environment
    // (RoomEnvironment through PMREM), like the kitchen viewer.
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0xfff6e8, 0x8a7a68, 0.35));

    const sun = new THREE.DirectionalLight(0xffffff, 0.55);
    sun.position.set(150, 220, 120);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -200;
    sun.shadow.camera.right = 200;
    sun.shadow.camera.top = 200;
    sun.shadow.camera.bottom = -200;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 800;
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.03;
    sun.target.position.set(0, 0, 0);
    scene.add(sun, sun.target);

    const fill = new THREE.DirectionalLight(0xeaf2ff, 0.12);
    fill.position.set(-180, 120, -150);
    scene.add(fill);

    const disposables: Array<{ dispose(): void }> = [envTexture];

    // Ground: only the shadow shows.
    const groundGeometry = new THREE.CircleGeometry(420, 48);
    const groundMaterial = new THREE.ShadowMaterial({ opacity: 0.22 });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = true;
    scene.add(ground);
    disposables.push(groundGeometry, groundMaterial);

    // Marble: top slab + two waterfall legs (one material, one stone).
    const material = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.18,
      metalness: 0,
      clearcoat: 0.4,
      clearcoatRoughness: 0.25,
      envMapIntensity: 1.0,
      bumpScale: 0.02,
    });
    disposables.push(material);

    const topSlabGeometry = buildTopSlabGeometry();
    topSlabUVs(topSlabGeometry);
    disposables.push(topSlabGeometry);
    const topSlabMesh = new THREE.Mesh(topSlabGeometry, material);
    topSlabMesh.castShadow = true;
    topSlabMesh.receiveShadow = true;
    scene.add(topSlabMesh);

    for (const isRight of [false, true]) {
      const legGeometry = buildLegGeometry(isRight);
      legUVs(legGeometry, isRight);
      disposables.push(legGeometry);
      const legMesh = new THREE.Mesh(legGeometry, material);
      legMesh.castShadow = true;
      legMesh.receiveShadow = true;
      scene.add(legMesh);
    }

    // Timber body + doors (cabinetry option: wood texture or colour).
    const cabinetryMaterial = new THREE.MeshStandardMaterial({
      color: 0x765f46,
      roughness: 0.6,
      metalness: 0,
      envMapIntensity: 0.7,
    });
    disposables.push(cabinetryMaterial);

    const bodyGeometry = buildBodyGeometry();
    bodyUVs(bodyGeometry);
    disposables.push(bodyGeometry);
    const bodyMesh = new THREE.Mesh(bodyGeometry, cabinetryMaterial);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    scene.add(bodyMesh);

    for (const centreX of [-87.5, 0, 87.5]) {
      const doorGeometry = buildDoorGeometry(centreX);
      bodyUVs(doorGeometry);
      disposables.push(doorGeometry);
      const doorMesh = new THREE.Mesh(doorGeometry, cabinetryMaterial);
      doorMesh.castShadow = true;
      doorMesh.receiveShadow = true;
      scene.add(doorMesh);
    }

    // Undermount basin, stainless steel.
    const steelMaterial = new THREE.MeshStandardMaterial({
      color: 0xd6d9db,
      metalness: 0.85,
      roughness: 0.35,
      envMapIntensity: 1.0,
    });
    disposables.push(steelMaterial);

    const basinRingGeometry = buildBasinRingGeometry();
    disposables.push(basinRingGeometry);
    const basinRingMesh = new THREE.Mesh(basinRingGeometry, steelMaterial);
    basinRingMesh.castShadow = true;
    basinRingMesh.receiveShadow = true;
    scene.add(basinRingMesh);

    const basinBottomGeometry = buildBasinBottomGeometry();
    disposables.push(basinBottomGeometry);
    const basinBottomMesh = new THREE.Mesh(basinBottomGeometry, steelMaterial);
    basinBottomMesh.receiveShadow = true;
    scene.add(basinBottomMesh);

    const cache = new Map<string, StoneMaps>();
    const cabinetryCache = new Map<string, THREE.Texture>();
    const seq = 0;

    const applyMaterial = () => {
      const maps = currentMapsRef.current;
      const matte = finishRef.current === "ponceMat";
      if (!maps) {
        // Texture failed to load: a plain light stone, never a crash.
        material.map = null;
        material.bumpMap = null;
        material.roughnessMap = null;
        material.color.set(0xe8e4dc);
        material.roughness = 0.55;
        material.clearcoat = 0;
        material.clearcoatRoughness = 0.5;
        material.envMapIntensity = 0.6;
      } else {
        material.map = maps.map;
        material.bumpMap = maps.bumpMap;
        material.bumpScale = 0.02;
        material.color.set(0xffffff);
        // White stones reflect far less (the brightness factor); dark
        // stones keep the full gloss. Matte drops the clearcoat and
        // forces a flat roughness instead of the map-driven one.
        material.envMapIntensity = 1.0 - 0.85 * maps.factor;
        if (matte) {
          material.roughnessMap = null;
          material.roughness = 0.62;
          material.clearcoat = 0;
          material.clearcoatRoughness = 0.5;
        } else {
          material.roughnessMap = maps.roughnessMap;
          material.roughness = 1;
          material.clearcoat = 0.4 * (1 - maps.factor);
          material.clearcoatRoughness = 0.25;
        }
      }
      material.needsUpdate = true;
    };

    // Cabinetry: a wood option shows its 240x240 texture crop
    // (tiled by the body UVs); a colour option is a flat tint. The
    // default "Bois" is the photo's own wood colour (#765F46).
    const applyCabinetry = () => {
      const cab = cabinetryRef.current;
      if (cab.kind === "wood" && cab.thumb) {
        const cached = cabinetryCache.get(cab.thumb);
        if (cached) {
          cabinetryMaterial.map = cached;
          cabinetryMaterial.color.set(0xffffff);
          cabinetryMaterial.needsUpdate = true;
          return;
        }
        const mySeq = ++cabSeqRef.current;
        new THREE.ImageLoader().load(
          cab.thumb,
          (image) => {
            if (mySeq !== cabSeqRef.current) return;
            const texture = new THREE.CanvasTexture(image);
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.wrapS = THREE.RepeatWrapping;
            texture.wrapT = THREE.RepeatWrapping;
            texture.anisotropy = maxAniso;
            cabinetryCache.set(cab.thumb as string, texture);
            cabinetryMaterial.map = texture;
            cabinetryMaterial.color.set(0xffffff);
            cabinetryMaterial.needsUpdate = true;
            if (activeRef.current) stateRef.current?.renderOnce();
          },
          undefined,
          () => {
            if (mySeq !== cabSeqRef.current) return;
            cabinetryMaterial.map = null;
            cabinetryMaterial.color.set(0x8a6f52);
            cabinetryMaterial.needsUpdate = true;
            if (activeRef.current) stateRef.current?.renderOnce();
          },
        );
      } else {
        cabinetryMaterial.map = null;
        cabinetryMaterial.color.set(cab.hex ?? "#765F46");
        cabinetryMaterial.needsUpdate = true;
      }
    };

    const resize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(mount);

    const renderOnce = () => {
      renderer.render(scene, camera);
      setReady(true);
    };

    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      resize();
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);

    let frameId = 0;
    let firstFrame = true;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      controls.update();
      if (activeRef.current) {
        renderer.render(scene, camera);
        if (firstFrame) {
          firstFrame = false;
          setReady(true);
        }
      }
    };
    animate();

    const state: ViewerState = {
      renderer,
      scene,
      camera,
      controls,
      material,
      cabinetryMaterial,
      cache,
      cabinetryCache,
      seq,
      maxAniso,
      applyMaterial,
      applyCabinetry,
      resize,
      renderOnce,
      dispose: () => {
        cancelAnimationFrame(frameId);
        observer.disconnect();
        mount.removeEventListener("wheel", wheelGuard, { capture: true });
        document.removeEventListener("fullscreenchange", onFullscreenChange);
        controls.dispose();
        for (const maps of cache.values()) {
          maps.map.dispose();
          maps.bumpMap.dispose();
          maps.roughnessMap.dispose();
        }
        cache.clear();
        for (const texture of cabinetryCache.values()) texture.dispose();
        cabinetryCache.clear();
        for (const item of disposables) item.dispose();
        renderer.dispose();
        if (renderer.domElement.parentElement === mount) {
          mount.removeChild(renderer.domElement);
        }
      },
    };
    stateRef.current = state;
    // Apply the initial cabinetry once the scene exists.
    state.applyCabinetry();

    return () => {
      state.dispose();
      stateRef.current = null;
      currentMapsRef.current = null;
    };
    // The scene is built once; stone, cabinetry, finish and
    // visibility are synced by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supported]);

  // Live stone swap, cached per texture URL. A sequence guard drops
  // slow loads that finish after a newer selection.
  useEffect(() => {
    const state = stateRef.current;
    if (!state || !supported) return;
    const imageUrl = product.image;
    const cached = state.cache.get(imageUrl);
    if (cached) {
      currentMapsRef.current = cached;
      state.applyMaterial();
      if (activeRef.current) state.renderOnce();
      return;
    }
    const seq = ++state.seq;
    new THREE.ImageLoader().load(
      imageUrl,
      (image) => {
        if (seq !== state.seq) return;
        const maps = buildStoneMaps(image, state.maxAniso);
        state.cache.set(imageUrl, maps);
        currentMapsRef.current = maps;
        state.applyMaterial();
        if (activeRef.current) state.renderOnce();
      },
      undefined,
      () => {
        if (seq !== state.seq) return;
        currentMapsRef.current = null;
        state.applyMaterial();
        if (activeRef.current) state.renderOnce();
      },
    );
  }, [product, supported]);

  // Live cabinetry swap (Meubles tab): wood texture or flat colour.
  useEffect(() => {
    const state = stateRef.current;
    if (!state) return;
    state.applyCabinetry();
    if (activeRef.current) state.renderOnce();
  }, [cabinetry]);

  // Finish preview: polished keeps the adaptive gloss, matte is honed
  // and flat (no clearcoat, roughness forced up).
  useEffect(() => {
    const state = stateRef.current;
    if (!state) return;
    state.applyMaterial();
    if (activeRef.current) state.renderOnce();
  }, [finish]);

  // The parent keeps this mounted (hidden) after first activation; when
  // it becomes visible again the container has a real size, so
  // re-measure and resize before the next frame.
  useEffect(() => {
    if (!active) return;
    const state = stateRef.current;
    if (!state) return;
    state.resize();
    state.renderOnce();
  }, [active]);

  // Drag hint (2026-11-24, user request): each time the 3D view
  // opens, "Glisser pour tourner" fades in at the centre, then fades
  // out after a few seconds.
  useEffect(() => {
    if (!active || !ready) return;
    setShowHint(true);
    const timer = window.setTimeout(() => setShowHint(false), 3200);
    return () => window.clearTimeout(timer);
  }, [active, ready]);

  const zoomBy = (factor: number) => {
    const state = stateRef.current;
    if (!state) return;
    const offset = state.camera.position
      .clone()
      .sub(state.controls.target);
    const length = THREE.MathUtils.clamp(
      offset.length() * factor,
      state.controls.minDistance,
      state.controls.maxDistance,
    );
    state.camera.position
      .copy(state.controls.target)
      .addScaledVector(offset.normalize(), length);
    state.controls.update();
    state.renderOnce();
  };

  const resetView = () => {
    const state = stateRef.current;
    if (!state) return;
    state.camera.position.copy(HOME_POSITION);
    state.controls.target.copy(HOME_TARGET);
    state.controls.update();
    state.renderOnce();
  };

  const toggleFullscreen = () => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    } else {
      void wrap.requestFullscreen().catch(() => undefined);
    }
  };

  if (!supported || failed) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#1c1a18] p-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={fallbackImage}
          alt={referenceAltLabel}
          className="max-h-56 w-auto rounded-xl object-cover"
        />
        <p className="max-w-md text-sm leading-relaxed text-white/80">
          {webglUnavailableLabel}
        </p>
      </div>
    );
  }

  const controlButtonClass =
    "pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-white/70 text-neutral-800 shadow-md backdrop-blur transition hover:bg-white";

  return (
    <div
      ref={wrapRef}
      className="absolute inset-0"
      onPointerDown={() => setShowHint(false)}
    >
      <div ref={mountRef} className="h-full w-full" />
      {!ready ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#1c1a18]">
          <p className="animate-pulse text-sm text-white/80">
            {loadingLabel}
          </p>
        </div>
      ) : null}
      {ready ? (
        <>
          {/* Drag hint (2026-11-24, user request): centred, fades in
              when the 3D view opens, fades out on its own. */}
          <div
            className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center transition-opacity duration-700 ${
              showHint ? "opacity-100" : "opacity-0"
            }`}
            aria-hidden={!showHint}
          >
            <p className="rounded-full bg-black/55 px-4 py-2 text-sm text-white backdrop-blur-sm">
              {dragHint}
            </p>
          </div>
          {/* 3D controls (2026-11-24, user request): the four circular
              buttons in a vertical line at the top right. */}
          <div className="pointer-events-none absolute right-3 top-3 z-10 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => zoomBy(0.8)}
              aria-label={zoomInLabel}
              title={zoomInLabel}
              className={controlButtonClass}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => zoomBy(1.25)}
              aria-label={zoomOutLabel}
              title={zoomOutLabel}
              className={controlButtonClass}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
              </svg>
            </button>
            <button
              type="button"
              onClick={resetView}
              aria-label={resetLabel}
              title={resetLabel}
              className={controlButtonClass}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 12a9 9 0 1 0 3-6.7" />
                <path d="M3 4v5h5" />
              </svg>
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={fullscreenLabel}
              title={fullscreenLabel}
              className={controlButtonClass}
            >
              {isFullscreen ? (
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M8 3H5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                </svg>
              )}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
