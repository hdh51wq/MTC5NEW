"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useLocale, useTranslations } from "next-intl";
import type { Product } from "@/types/content";
import SinkAR from "./SinkAR";
import type { SinkId } from "./SinkShowroom";

type Sink3DViewerProps = {
  product: Product;
  sink: SinkId;
  active: boolean;
  fallbackImage: string;
};

/**
 * Sink 3D viewer (2026-11-29) — the 360° model on the sink
 * configurator pages, same pattern as the dining table
 * (DiningTable3DViewer, 2026-11-24): a procedural Three.js model
 * built from the user's real dimensions, the catalogue marble
 * texture box-projected onto it (one slab, no tiling), drag to
 * rotate, zoom / reset / fullscreen, and the "Voir chez vous" AR
 * button inside the view (SinkAR).
 *
 * Dimensions (user, 2026-11-29):
 *   Lystra: oval vessel 65 (x) x 45 (z) x 13 (y), fluted outer sides.
 *   Kyme:   round vessel, diameter 45, height 15.
 *   Simena: vanity 90 (x) x 45 (z) x 90 (y), integrated oval basin
 *           on top, three drawer fronts, dark gaps, base strip.
 * All sizes in cm; the scene works in cm like the dining viewer.
 */

type SinkViewConfig = {
  homePosition: THREE.Vector3;
  homeTarget: THREE.Vector3;
  minDistance: number;
  maxDistance: number;
  groundRadius: number;
  shadowBound: number;
};

const SINK_VIEW_CONFIG: Record<SinkId, SinkViewConfig> = {
  lystra: {
    homePosition: new THREE.Vector3(52, 42, 68),
    homeTarget: new THREE.Vector3(0, 5, 0),
    minDistance: 45,
    maxDistance: 260,
    groundRadius: 70,
    shadowBound: 90,
  },
  kyme: {
    homePosition: new THREE.Vector3(38, 32, 50),
    homeTarget: new THREE.Vector3(0, 6, 0),
    minDistance: 35,
    maxDistance: 220,
    groundRadius: 55,
    shadowBound: 70,
  },
  simena: {
    homePosition: new THREE.Vector3(95, 80, 125),
    homeTarget: new THREE.Vector3(0, 42, 0),
    minDistance: 60,
    maxDistance: 400,
    groundRadius: 110,
    shadowBound: 130,
  },
};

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
  applyMaterials: () => void;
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

// ---------------------------------------------------------------------------
// Geometry (cm, y-up, centred on the origin, sitting on y = 0).
// ---------------------------------------------------------------------------

/**
 * Vessel (Lystra + Kyme): one lathe surface from the bottom centre,
 * out across the base, up the outer wall, over the rim, down the
 * inner wall to the basin floor centre — a closed solid with a real
 * bowl. The profile is circular (radius 22.5); Lystra is scaled in
 * x to 65/45 so the footprint is the 65 x 45 oval. Lystra's outer
 * wall is fluted: side-wall vertices are displaced radially by a
 * cosine around the circumference (28 flutes, ~0.4 cm deep), the
 * same radial-displacement technique as the dining base's barrel
 * bulge. UVs are box-projected after the displacement (see below).
 */
function buildVesselGeometry(
  profile: Array<[number, number]>,
  scaleX: number,
  flutes: number,
): THREE.LatheGeometry {
  const points = profile.map(([x, y]) => new THREE.Vector2(x, y));
  const geometry = new THREE.LatheGeometry(points, 64);
  if (flutes > 0) {
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      // Outer wall only: near the full radius, between base and rim.
      if (r < 21 || y < 1 || y > 12.6) continue;
      const theta = Math.atan2(z, x);
      // Grooves cut IN from the nominal radius (crests stay at
      // 22.5), so the finished width stays the true 65 cm.
      const s = 1 + 0.009 * (Math.cos(theta * flutes) - 1);
      pos.setX(i, x * s);
      pos.setZ(i, z * s);
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  }
  if (scaleX !== 1) geometry.scale(scaleX, 1, 1);
  return geometry;
}

const KYME_PROFILE: Array<[number, number]> = [
  [0, 0],
  [14, 0],
  [20, 1.2],
  [22.0, 2.5],
  [22.5, 6.0],
  [22.5, 12.5],
  [22.3, 14.2],
  [21.6, 14.9],
  [20.6, 15.0],
  [19.6, 14.6],
  [18.8, 13.2],
  [18.2, 10.0],
  [17.0, 6.0],
  [13.0, 4.0],
  [6.0, 3.4],
  [0, 3.2],
];

const LYSTRA_PROFILE: Array<[number, number]> = [
  [0, 0],
  [14, 0],
  [20, 0.3],
  [22.0, 2.0],
  [22.5, 5.0],
  [22.5, 10.5],
  [22.3, 12.2],
  [21.6, 12.9],
  [20.6, 13.0],
  [19.6, 12.6],
  [18.8, 11.2],
  [18.2, 8.0],
  [17.0, 5.0],
  [13.0, 3.6],
  [6.0, 3.2],
  [0, 3.0],
];

/** Rounded-rectangle shape (centred), for the Simena body + top. */
function roundedRectShape(w: number, d: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hd = d / 2;
  s.moveTo(-hw + r, -hd);
  s.lineTo(hw - r, -hd);
  s.absarc(hw - r, -hd + r, r, -Math.PI / 2, 0, false);
  s.lineTo(hw, hd - r);
  s.absarc(hw - r, hd - r, r, 0, Math.PI / 2, false);
  s.lineTo(-hw + r, hd);
  s.absarc(-hw + r, hd - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-hw, -hd + r);
  s.absarc(-hw + r, -hd + r, r, Math.PI, Math.PI * 1.5, false);
  s.closePath();
  return s;
}

/**
 * Simena: one marble material for the body, the countertop (with an
 * elliptical hole for the integrated basin), the basin bowl, the
 * three drawer fronts and the base strip; a dark material for the
 * two thin gaps between the drawers (the photo's dark lines — the
 * gaps stay dark, like the AI renders). The bowl is a lathe scaled
 * to the 40 x 28 oval; its rim tucks under the countertop edge.
 */
function buildSimenaMeshes(
  marble: THREE.MeshPhysicalMaterial,
  dark: THREE.Material,
): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    meshes.push(mesh);
    return mesh;
  };

  // Body: rounded rect 90 x 45, y 6..84.
  const bodyGeo = new THREE.ExtrudeGeometry(roundedRectShape(90, 45, 2), {
    depth: 78,
    bevelEnabled: false,
    curveSegments: 12,
  });
  bodyGeo.rotateX(-Math.PI / 2);
  bodyGeo.translate(0, 6, 0);
  boxProjectUVs(bodyGeo, 90, 90, 45);
  add(bodyGeo, marble);

  // Countertop: rounded rect 90 x 45 with an elliptical hole
  // (40 x 28) for the basin, y 84..90.
  const topShape = roundedRectShape(90, 45, 2);
  const hole = new THREE.Path();
  hole.absellipse(0, 0, 20, 14, 0, Math.PI * 2, true);
  topShape.holes.push(hole);
  const topGeo = new THREE.ExtrudeGeometry(topShape, {
    depth: 6,
    bevelEnabled: false,
    curveSegments: 24,
  });
  topGeo.rotateX(-Math.PI / 2);
  topGeo.translate(0, 84, 0);
  boxProjectUVs(topGeo, 90, 90, 45);
  add(topGeo, marble);

  // Basin bowl: lathe (circular r=20) scaled to the 40 x 28 oval,
  // rim tucked under the countertop edge, floor at y ~79.
  const bowlProfile: Array<[number, number]> = [
    [20.5, 89.5],
    [20.4, 89.0],
    [20.0, 87.5],
    [19.2, 85.5],
    [17.5, 83.0],
    [14.0, 80.8],
    [7.0, 79.6],
    [0, 79.4],
  ];
  const bowlGeo = new THREE.LatheGeometry(
    bowlProfile.map(([x, y]) => new THREE.Vector2(x, y)),
    48,
  );
  bowlGeo.scale(1, 1, 0.7);
  boxProjectUVs(bowlGeo, 90, 90, 45);
  add(bowlGeo, marble);

  // Drawer fronts: 3 panels, 88 x 24 x 1, proud of the front face
  // by 1 cm. Drawer zone y 8..82 (3 x 24 + 2 x 1 gaps).
  for (const centerY of [70, 45, 20]) {
    const drawerGeo = new THREE.BoxGeometry(88, 24, 1);
    drawerGeo.translate(0, centerY, 23);
    boxProjectUVs(drawerGeo, 90, 90, 45);
    add(drawerGeo, marble);
  }

  // Drawer gaps: thin dark strips behind the drawer fronts.
  for (const centerY of [57.5, 32.5]) {
    const gapGeo = new THREE.BoxGeometry(88, 1, 0.6);
    gapGeo.translate(0, centerY, 22.8);
    add(gapGeo, dark);
  }

  // Base strip: 88 x 6 x 43, recessed 1 cm all round, y 0..6.
  const baseGeo = new THREE.BoxGeometry(88, 6, 43);
  baseGeo.translate(0, 3, 0);
  boxProjectUVs(baseGeo, 90, 90, 45);
  add(baseGeo, marble);

  // Drain cover: small flat cylinder on the basin floor.
  const drainGeo = new THREE.CylinderGeometry(2, 2, 0.4, 24);
  drainGeo.translate(0, 79.5, 0);
  boxProjectUVs(drainGeo, 90, 90, 45);
  add(drainGeo, marble);

  return meshes;
}

/**
 * Box-projected UVs in world space, from each geometry's position +
 * normal attributes. One texture spans the whole face (a single slab,
 * no tiling): top faces map the full tile (sizeX x sizeZ), side
 * faces sample a centre slice of the same tile so the vein scale
 * stays continuous with the face — the dining table's rule. At a
 * shared edge the coordinates coincide, so veins run unbroken over
 * the edge (the client's vein rule, as far as a 3D model allows).
 */
function boxProjectUVs(
  geometry: THREE.BufferGeometry,
  sizeX: number,
  sizeY: number,
  sizeZ: number,
) {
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
      u = (x + sizeX / 2) / sizeX;
      v = (z + sizeZ / 2) / sizeZ;
    } else if (nx >= nz) {
      u = (z + sizeZ / 2) / sizeZ;
      v = 0.5 + (y - sizeY / 2) / sizeX;
    } else {
      u = (x + sizeX / 2) / sizeX;
      v = 0.5 + (y - sizeY / 2) / sizeX;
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
  // along the piece's length (x axis) instead of across it.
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
 * and Noir Aziza 0. Same treatment as the dining table viewer.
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

/**
 * Applies one stone's maps to the marble material. No maps (texture
 * failed to load) means a plain light stone, never a crash. Sinks
 * are always polished (no finish option, like the photo scenes).
 */
function applyStoneToMaterial(
  material: THREE.MeshPhysicalMaterial,
  maps: StoneMaps | null,
) {
  if (!maps) {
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
    // stones keep the full gloss.
    material.envMapIntensity = 1.0 - 0.85 * maps.factor;
    material.roughnessMap = maps.roughnessMap;
    material.roughness = 1;
    material.clearcoat = 0.4 * (1 - maps.factor);
    material.clearcoatRoughness = 0.25;
  }
  material.needsUpdate = true;
}

export default function Sink3DViewer({
  product,
  sink,
  active,
  fallbackImage,
}: Sink3DViewerProps) {
  const t = useTranslations("configuratorSink");
  const locale = useLocale();
  const config = SINK_VIEW_CONFIG[sink];
  const wrapRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<ViewerState | null>(null);
  const currentMapsRef = useRef<StoneMaps | null>(null);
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

  // The scene is built once, on first mount; the stone and visibility
  // are synced by the effects below.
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
    camera.position.copy(config.homePosition);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(config.homeTarget);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = config.minDistance;
    controls.maxDistance = config.maxDistance;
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
    sun.shadow.camera.left = -config.shadowBound;
    sun.shadow.camera.right = config.shadowBound;
    sun.shadow.camera.top = config.shadowBound;
    sun.shadow.camera.bottom = -config.shadowBound;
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
    const groundGeometry = new THREE.CircleGeometry(
      config.groundRadius,
      48,
    );
    const groundMaterial = new THREE.ShadowMaterial({ opacity: 0.22 });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = true;
    scene.add(ground);
    disposables.push(groundGeometry, groundMaterial);

    // One marble material for the whole piece (DoubleSide so the
    // basin interiors always render, whatever the lathe winding),
    // plus a dark material for the Simena drawer gaps.
    const material = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.18,
      metalness: 0,
      clearcoat: 0.4,
      clearcoatRoughness: 0.25,
      envMapIntensity: 1.0,
      bumpScale: 0.02,
      side: THREE.DoubleSide,
    });
    const darkMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a1714,
      roughness: 0.9,
      metalness: 0,
    });
    disposables.push(material, darkMaterial);

    // The piece's meshes, per sink.
    const meshes: THREE.Mesh[] = [];
    if (sink === "simena") {
      meshes.push(...buildSimenaMeshes(material, darkMaterial));
    } else if (sink === "lystra") {
      const vesselGeo = buildVesselGeometry(LYSTRA_PROFILE, 65 / 45, 28);
      boxProjectUVs(vesselGeo, 65, 13, 45);
      const vessel = new THREE.Mesh(vesselGeo, material);
      vessel.castShadow = true;
      vessel.receiveShadow = true;
      meshes.push(vessel);
      const drainGeo = new THREE.CylinderGeometry(2.5, 2.5, 0.4, 24);
      drainGeo.translate(0, 3.1, 0);
      boxProjectUVs(drainGeo, 65, 13, 45);
      const drain = new THREE.Mesh(drainGeo, material);
      drain.castShadow = true;
      drain.receiveShadow = true;
      meshes.push(drain);
    } else {
      const vesselGeo = buildVesselGeometry(KYME_PROFILE, 1, 0);
      boxProjectUVs(vesselGeo, 45, 15, 45);
      const vessel = new THREE.Mesh(vesselGeo, material);
      vessel.castShadow = true;
      vessel.receiveShadow = true;
      meshes.push(vessel);
      const drainGeo = new THREE.CylinderGeometry(3, 3, 0.4, 24);
      drainGeo.translate(0, 3.3, 0);
      boxProjectUVs(drainGeo, 45, 15, 45);
      const drain = new THREE.Mesh(drainGeo, material);
      drain.castShadow = true;
      drain.receiveShadow = true;
      meshes.push(drain);
    }
    for (const mesh of meshes) {
      scene.add(mesh);
      disposables.push(mesh.geometry);
    }

    const cache = new Map<string, StoneMaps>();
    const seq = 0;

    const applyMaterials = () => {
      applyStoneToMaterial(material, currentMapsRef.current);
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
      applyMaterials,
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
    // The scene is built once; the stone and visibility are synced
    // by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supported]);

  // Live stone swap, cached per texture URL, with a sequence guard so
  // a slow load never overwrites a newer selection.
  const loadStone = (imageUrl: string) => {
    const state = stateRef.current;
    if (!state || !supported) return;
    const cached = state.cache.get(imageUrl);
    const applyMaps = (maps: StoneMaps | null) => {
      currentMapsRef.current = maps;
      state.applyMaterials();
      if (activeRef.current) state.renderOnce();
    };
    if (cached) {
      applyMaps(cached);
      return;
    }
    const currentSeq = ++state.seq;
    new THREE.ImageLoader().load(
      imageUrl,
      (image) => {
        if (currentSeq !== state.seq) return;
        const maps = buildStoneMaps(image, state.maxAniso);
        state.cache.set(imageUrl, maps);
        applyMaps(maps);
      },
      undefined,
      () => {
        if (currentSeq !== state.seq) return;
        applyMaps(null);
      },
    );
  };

  // Changing the stone updates the whole piece (one marble).
  useEffect(() => {
    loadStone(product.image);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product]);

  // The parent keeps this mounted (hidden) after first activation;
  // when it becomes visible again the container has a real size, so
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
    state.camera.position.copy(config.homePosition);
    state.controls.target.copy(config.homeTarget);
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
          alt={t("lystraAlt")}
          className="max-h-56 w-auto rounded-xl object-cover"
        />
        <p className="max-w-md text-sm leading-relaxed text-white/80">
          {t("webglUnavailable")}
        </p>
      </div>
    );
  }

  const dragHint =
    locale === "fr" ? "Glisser pour tourner" : "Drag to rotate";
  const resetLabel =
    locale === "fr" ? "Réinitialiser la vue" : "Reset view";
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
            {t("loading")}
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
              aria-label={t("zoomIn")}
              title={t("zoomIn")}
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
              aria-label={t("zoomOut")}
              title={t("zoomOut")}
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
              aria-label={t("fullscreen")}
              title={t("fullscreen")}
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
                  <path d="M8 3H5a2 2 0 0 0-2-2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                </svg>
              )}
            </button>
          </div>
          {/* AR (2026-11-29, user request): "Voir chez vous" — places
              the sink in the user's room via the phone camera. Only
              for the 8 stones with a pre-generated AR model, and only
              on touch devices; the component renders nothing otherwise. */}
          <SinkAR sink={sink} slug={product.slug} />
        </>
      ) : null}
    </div>
  );
}
