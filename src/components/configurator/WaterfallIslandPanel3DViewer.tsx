"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useLocale } from "next-intl";
import type { Product } from "@/types/content";
import type { ConfiguratorFinish } from "./KitchenViewer";

type WaterfallIslandPanel3DViewerProps = {
  product: Product;
  finish: ConfiguratorFinish;
  active: boolean;
  fallbackImage: string;
};

const HOME_POSITION = new THREE.Vector3(230, 180, 310);
const HOME_TARGET = new THREE.Vector3(0, 44, 0);

/**
 * Waterfall island WITH MARBLE PANEL (2026-11-24, user's 2D plan
 * Plan_technique_d_un_i_lot_en_marbre.png — the dimensions are the
 * source of truth, read off the sheet):
 * - Top slab: 270 long (x) x 115 deep (z) x 5 thick (y 86..91),
 *   white marble with gold veining.
 * - Legs: 5 cm marble at each end (x -135..-130 and 130..135),
 *   FULL 115 deep (z -57.5..57.5), 86 high — waterfall style,
 *   flush with the top slab's front and back edges.
 * - Front panel (marble, SOLID block): 260 long (x -130..130) x 80
 *   deep (z -57.5..22.5) x 86 high (y 0..86) — at the BACK, flush
 *   with the legs' back faces. Its front face is at z = +22.5,
 *   recessed 35 cm behind the top's front edge. The front 35 cm
 *   (z 22.5..57.5) is an OPEN void (seating overhang) — no material
 *   there between the legs.
 * - NO sink, NO tap hole, NO timber body. ALL faces are marble and
 *   follow the selected marble (the panel is marble, not wood).
 * Coordinates: x = length (-135..135), z = depth (-57.5..57.5,
 * back edge -57.5, seating/front edge +57.5), y = height (0..91).
 */
const TOP_LENGTH = 270;
const TOP_DEPTH = 115;
const TOP_THICK = 5;
const ISLAND_HEIGHT = 91;
const PANEL_LENGTH = 260;
const PANEL_DEPTH = 80;
const PANEL_Z0 = -57.5;
const PANEL_Z1 = 22.5;
const LEG_THICK = 5;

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
  cache: Map<string, StoneMaps>;
  seq: number;
  maxAniso: number;
  applyMaterial: () => void;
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

/**
 * Top slab: 270 x 115 x 5, no cutouts (unlike the sink island,
 * there is no sink or tap hole here). Drawn in (x, z) — shape x =
 * world x, shape y = world z — extruded 5, then rotated so the
 * extrusion runs along world Y (y 86..91). The slab is one marble
 * piece; the grain continuity over the mitre is handled by the UV
 * mapping below, not by geometry.
 */
function buildTopSlabGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-TOP_LENGTH / 2, -TOP_DEPTH / 2);
  shape.lineTo(TOP_LENGTH / 2, -TOP_DEPTH / 2);
  shape.lineTo(TOP_LENGTH / 2, TOP_DEPTH / 2);
  shape.lineTo(-TOP_LENGTH / 2, TOP_DEPTH / 2);
  shape.closePath();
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

/** One waterfall leg: 5 (x) x 86 (y) x 115 (z), at one end, FULL
 * depth (z -57.5..57.5), flush with the top slab's front and back
 * edges. */
function buildLegGeometry(isRight: boolean): THREE.BoxGeometry {
  const geometry = new THREE.BoxGeometry(
    LEG_THICK,
    ISLAND_HEIGHT - TOP_THICK,
    TOP_DEPTH,
  );
  geometry.translate(
    isRight
      ? TOP_LENGTH / 2 - LEG_THICK / 2
      : -TOP_LENGTH / 2 + LEG_THICK / 2,
    (ISLAND_HEIGHT - TOP_THICK) / 2,
    0,
  );
  return geometry;
}

/**
 * Front panel (marble, solid block): 260 x 80 x 86, between the
 * legs, at the back (z -57.5..22.5). Its front face is recessed
 * 35 cm behind the top's front edge; the front 35 cm is an open
 * void (seating overhang).
 */
function buildPanelGeometry(): THREE.BoxGeometry {
  const geometry = new THREE.BoxGeometry(
    PANEL_LENGTH,
    ISLAND_HEIGHT - TOP_THICK,
    PANEL_DEPTH,
  );
  geometry.translate(
    0,
    (ISLAND_HEIGHT - TOP_THICK) / 2,
    (PANEL_Z0 + PANEL_Z1) / 2,
  );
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
 * texture unit in u, 115 cm in v). This slab has no cutouts, so the
 * last branch never runs — it is kept for parity with the sink
 * island's slab UVs.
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
      // Cutout wall: none on this slab — unreachable.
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
 * straight over the mitre and down the leg. The front/back faces
 * are the same fold: this island's legs are FULL 115 deep, so
 * their front/back faces sit at the slab's front/back edges and
 * continue the slab's front/back edge walls down (the sink
 * island's legs are only 80 deep and recessed, so their thin
 * front/back strips use a planar v = y/115 instead).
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
    const nz = Math.abs(nor.getZ(i));
    let u = 0;
    let v = 0;
    if (ny >= nx && ny >= nz) {
      u = (x + TOP_LENGTH / 2) / TOP_LENGTH;
      v = (z + TOP_DEPTH / 2) / TOP_DEPTH;
    } else if (nx >= nz) {
      u = isRight
        ? 1 - (ISLAND_HEIGHT - y) / TOP_LENGTH
        : (ISLAND_HEIGHT - y) / TOP_LENGTH;
      v = (z + TOP_DEPTH / 2) / TOP_DEPTH;
    } else if (nor.getZ(i) > 0) {
      // Front face (z = +57.5): fold from the slab's front edge wall.
      u = (x + TOP_LENGTH / 2) / TOP_LENGTH;
      v = 1 - (ISLAND_HEIGHT - y) / TOP_DEPTH;
    } else {
      // Back face (z = -57.5): fold from the slab's back edge wall.
      u = (x + TOP_LENGTH / 2) / TOP_LENGTH;
      v = (ISLAND_HEIGHT - y) / TOP_DEPTH;
    }
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

/**
 * UVs for the marble front panel (BoxGeometry, already translated
 * to its world position). All faces sample the same single-slab
 * texture as the top and legs, at the same scale (270 cm per unit
 * in u, 115 cm in v):
 * - Top/bottom: the slab's underside projection, so the panel's
 *   top face matches the slab's underside exactly.
 * - End faces (x = ±130): planar, hidden against the legs' inner
 *   faces.
 * - Front face (z = +22.5, seating side): fold from the slab's
 *   underside — the underside at z = 22.5 samples v = 80/115, so
 *   the face starts there at y = 86 and runs down at the same
 *   scale. The face is 86 high but only 80 cm of texture remains
 *   below v = 80/115, so the bottom 6 cm clamps to the texture's
 *   v = 0 edge (ClampToEdge) — a stretched band at the floor, in
 *   shadow, invisible in practice.
 * - Back face (z = -57.5): fold from the slab's back edge wall,
 *   the same formula as the legs' back faces, so the whole back
 *   of the island reads as one continuous folded surface.
 */
function panelUVs(geometry: THREE.BufferGeometry) {
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const nor = geometry.attributes.normal as THREE.BufferAttribute;
  const count = pos.count;
  const uv = new Float32Array(count * 2);
  // v of the slab underside at the panel's front (z = +22.5), in cm.
  const frontUndersideV = PANEL_Z1 + TOP_DEPTH / 2; // 80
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
      u = (x + TOP_LENGTH / 2) / TOP_LENGTH;
      v = (z + TOP_DEPTH / 2) / TOP_DEPTH;
    } else if (nx >= nz) {
      u = (z + TOP_DEPTH / 2) / TOP_DEPTH;
      v = y / TOP_DEPTH;
    } else if (nor.getZ(i) > 0) {
      // Front face (z = +22.5): fold from the slab underside.
      u = (x + TOP_LENGTH / 2) / TOP_LENGTH;
      v =
        (frontUndersideV - (ISLAND_HEIGHT - TOP_THICK - y)) / TOP_DEPTH;
    } else {
      // Back face (z = -57.5): fold from the slab's back edge wall.
      u = (x + TOP_LENGTH / 2) / TOP_LENGTH;
      v = (ISLAND_HEIGHT - y) / TOP_DEPTH;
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

export default function WaterfallIslandPanel3DViewer({
  product,
  finish,
  active,
  fallbackImage,
}: WaterfallIslandPanel3DViewerProps) {
  const locale = useLocale();
  const wrapRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<ViewerState | null>(null);
  const currentMapsRef = useRef<StoneMaps | null>(null);
  const finishRef = useRef<ConfiguratorFinish>(finish);
  finishRef.current = finish;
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
      ? "Cuisine avec îlot central en marbre"
      : "Kitchen with a central marble island";
  const dragHint =
    locale === "fr" ? "Glisser pour tourner" : "Drag to rotate";
  const resetLabel =
    locale === "fr" ? "Réinitialiser la vue" : "Reset view";

  // The scene is built once, on first mount; stone and finish are
  // synced by the effects below.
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

    // Marble: top slab + two waterfall legs + front panel (one
    // material, one stone — the panel is marble, not wood).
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

    const panelGeometry = buildPanelGeometry();
    panelUVs(panelGeometry);
    disposables.push(panelGeometry);
    const panelMesh = new THREE.Mesh(panelGeometry, material);
    panelMesh.castShadow = true;
    panelMesh.receiveShadow = true;
    scene.add(panelMesh);

    const cache = new Map<string, StoneMaps>();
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
      cache,
      seq,
      maxAniso,
      applyMaterial,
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
        for (const item of disposables) item.dispose();
        renderer.dispose();
        if (renderer.domElement.parentElement === mount) {
          mount.removeChild(renderer.domElement);
        }
      },
    };
    stateRef.current = state;

    return () => {
      state.dispose();
      stateRef.current = null;
      currentMapsRef.current = null;
    };
    // The scene is built once; stone, finish and visibility are
    // synced by the effects below.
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
