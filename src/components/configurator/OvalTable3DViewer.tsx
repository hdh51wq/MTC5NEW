"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useLocale, useTranslations } from "next-intl";
import type { Product } from "@/types/content";
import type { ConfiguratorFinish } from "./KitchenViewer";

type OvalTable3DViewerProps = {
  product: Product;
  finish: ConfiguratorFinish;
  active: boolean;
  fallbackImage: string;
};

const HOME_POSITION = new THREE.Vector3(190, 150, 250);
const HOME_TARGET = new THREE.Vector3(0, 36, 0);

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
 * Tabletop: stadium 240 long (x) x 110 wide (z), full-round ends.
 * The shape is drawn 1 cm undersize (R54.5, straights at +/-54.5,
 * centres at +/-65) because the 0.5 bevel expands the outline by
 * 0.5 on every side, so the finished slab is exactly 240 x 110.
 * Extrude depth 3 + 0.5 bevel on both faces = 4 thick; after the
 * rotation the slab is translated to span y 71..75.
 */
function buildTopGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-65, -54.5);
  shape.lineTo(65, -54.5);
  shape.absarc(65, 0, 54.5, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(-65, 54.5);
  shape.absarc(-65, 0, 54.5, Math.PI / 2, Math.PI * 1.5, false);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 3,
    bevelEnabled: true,
    bevelThickness: 0.5,
    bevelSize: 0.5,
    bevelSegments: 2,
    curveSegments: 48,
  });
  // Shape y -> world -z, extrude z -> world y (slab -0.5..3.5).
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 71.5, 0);
  return geometry;
}

/**
 * Leg cross-section: 14 (x) x 60 (shape y) rectangle with 3
 * semicircular CONCAVE notches (r 1.75) per long side at y = -20, 0,
 * +20, cut into the slab. Extruded 71 tall, no bevel. After the
 * rotation the shape y becomes world z (60 deep) and the extrude
 * direction becomes world y (0..71), so each leg is a DEEP panel
 * running front-to-back; from the front you see only the 14 cm edge.
 */
function buildLegGeometry(): THREE.ExtrudeGeometry {
  const r = 1.75;
  const shape = new THREE.Shape();
  shape.moveTo(-7, -30);
  shape.lineTo(-7, -21.75);
  shape.absarc(-7, -20, r, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(-7, -1.75);
  shape.absarc(-7, 0, r, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(-7, 18.25);
  shape.absarc(-7, 20, r, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(-7, 30);
  shape.lineTo(7, 30);
  shape.lineTo(7, 21.75);
  shape.absarc(7, 20, r, Math.PI / 2, Math.PI * 1.5, false);
  shape.lineTo(7, 1.75);
  shape.absarc(7, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  shape.lineTo(7, -18.25);
  shape.absarc(7, -20, r, Math.PI / 2, Math.PI * 1.5, false);
  shape.lineTo(7, -30);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 71,
    bevelEnabled: false,
    curveSegments: 24,
  });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

/**
 * Box-projected UVs in world space, from each geometry's position +
 * normal attributes. One texture spans the whole face (a single slab,
 * no tiling): the top face maps the 240 x 110 tile, a leg broad face
 * maps the 60 x 71 tile. Edge faces sample a thin centre slice of the
 * same tile so the vein scale stays continuous with the face.
 */
function boxProjectUVs(geometry: THREE.BufferGeometry, kind: "top" | "leg") {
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
    if (kind === "top") {
      if (ny >= nx && ny >= nz) {
        u = (x + 120) / 240;
        v = (z + 55) / 110;
      } else if (nx >= nz) {
        // Edge along z: centre slice, same vein scale as the top.
        u = (z + 55) / 110;
        v = 0.5 + (y - 73) / 110;
      } else {
        // Edge along x: centre slice, same vein scale as the top.
        u = (x + 120) / 240;
        v = 0.5 + (y - 73) / 110;
      }
    } else if (nx >= ny && nx >= nz) {
      // Broad face (60 deep x 71 tall).
      u = (z + 30) / 60;
      v = y / 71;
    } else if (nz >= ny) {
      // Narrow edge (14 wide x 71 tall): centre slice of the leg tile.
      u = (x + 30) / 60;
      v = y / 71;
    } else {
      u = (z + 30) / 60;
      v = (x + 30) / 60;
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
  // along the table length (x axis) instead of across it.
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

export default function OvalTable3DViewer({
  product,
  finish,
  active,
  fallbackImage,
}: OvalTable3DViewerProps) {
  const t = useTranslations("configuratorTables");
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
    controls.minDistance = 130;
    controls.maxDistance = 650;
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

    const topGeometry = buildTopGeometry();
    boxProjectUVs(topGeometry, "top");
    disposables.push(topGeometry);
    const topMesh = new THREE.Mesh(topGeometry, material);
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    scene.add(topMesh);

    const legGeometry = buildLegGeometry();
    boxProjectUVs(legGeometry, "leg");
    disposables.push(legGeometry);
    for (const x of [-75, 75]) {
      const leg = new THREE.Mesh(legGeometry, material);
      leg.position.x = x;
      leg.castShadow = true;
      leg.receiveShadow = true;
      scene.add(leg);
    }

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
          alt={t("referenceAlt")}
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
                  <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                </svg>
              )}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
