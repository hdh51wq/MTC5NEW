"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import type { ConfiguratorFinish } from "./KitchenViewer";

type TablesViewerProps = {
  textureUrl: string;
  fallbackTextureUrl: string;
  finish: ConfiguratorFinish;
  loadingLabel: string;
  unavailableLabel: string;
  resetViewLabel: string;
  viewLabels: {
    overview: string;
    table: string;
    chairs: string;
    window: string;
  };
  referenceImage: string;
  referenceAlt: string;
};

const HOME_POSITION = new THREE.Vector3(3.6, 2.3, 4.6);
const HOME_TARGET = new THREE.Vector3(0, 0.75, 0);

// Camera presets, like the kitchen's: overview, table top, chairs,
// garden window. Each one was checked against the orbit limits
// (azimuth -0.35..1.4, polar 0.35..1.45, distance 2.0..6.2) so the
// controls never snap after the flight ends.
const CAMERA_VIEWS = [
  {
    key: "overview",
    position: HOME_POSITION,
    target: HOME_TARGET,
  },
  {
    key: "table",
    position: new THREE.Vector3(1.6, 1.6, 2.6),
    target: new THREE.Vector3(0, 0.75, 0),
  },
  {
    key: "chairs",
    position: new THREE.Vector3(2.8, 1.5, 2.8),
    target: new THREE.Vector3(0, 0.6, 0),
  },
  {
    key: "window",
    position: new THREE.Vector3(0.5, 2.3, 3.0),
    target: new THREE.Vector3(-0.4, 1.4, -2.75),
  },
] as const;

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

/** Deterministic pseudo-random generator so procedural textures are stable. */
function mulberry32(seed: number) {
  let value = seed;
  return () => {
    value |= 0;
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Large-format grey marble floor tiles: 2 x 2 tiles per canvas, each
    tile a soft light grey with faint darker veining and a grout line. */
function makeFloorCanvas(): HTMLCanvasElement {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const rnd = mulberry32(41);
  const tile = size / 2;
  for (let ty = 0; ty < 2; ty += 1) {
    for (let tx = 0; tx < 2; tx += 1) {
      const base = 198 + Math.floor(rnd() * 14);
      ctx.fillStyle = `rgb(${base},${base - 2},${base - 6})`;
      ctx.fillRect(tx * tile, ty * tile, tile, tile);
      for (let i = 0; i < 7; i += 1) {
        const x0 = tx * tile + rnd() * tile;
        const y0 = ty * tile + rnd() * tile;
        const x1 = x0 + (rnd() - 0.5) * tile * 0.9;
        const y1 = y0 + (rnd() - 0.5) * tile * 0.9;
        ctx.strokeStyle = `rgba(120,124,132,${0.1 + rnd() * 0.14})`;
        ctx.lineWidth = 1 + rnd() * 2.2;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      for (let i = 0; i < 260; i += 1) {
        const g = 150 + Math.floor(rnd() * 90);
        ctx.fillStyle = `rgba(${g},${g},${g},0.16)`;
        ctx.fillRect(
          tx * tile + rnd() * tile,
          ty * tile + rnd() * tile,
          1.6,
          1.6,
        );
      }
    }
  }
  ctx.strokeStyle = "rgba(140,142,148,0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(tile, 0);
  ctx.lineTo(tile, size);
  ctx.moveTo(0, tile);
  ctx.lineTo(size, tile);
  ctx.stroke();
  return canvas;
}

/** Woven jute rug: a fine crosshatch of tan and beige threads. The
    weave is deliberately fine (3 px) and low-contrast so it reads as
    fabric, not a checkerboard. */
function makeRugCanvas(): HTMLCanvasElement {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const rnd = mulberry32(77);
  ctx.fillStyle = "#b99f78";
  ctx.fillRect(0, 0, size, size);
  const step = 4;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const light = rnd() > 0.5;
      ctx.fillStyle = light
        ? `rgba(216,196,150,${0.45 + rnd() * 0.4})`
        : `rgba(138,110,70,${0.45 + rnd() * 0.4})`;
      ctx.fillRect(x, y, step - 1, step - 1);
    }
  }
  ctx.strokeStyle = "rgba(122,98,64,0.8)";
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, size - 28, size - 28);
  return canvas;
}

/** Light grey cast concrete for the pedestal base: fine speckle with
    faint vertical formwork streaks. */
function makeConcreteCanvas(): HTMLCanvasElement {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const rnd = mulberry32(23);
  ctx.fillStyle = "#98948d";
  ctx.fillRect(0, 0, size, size);
  // Large soft blotches for cast-concrete variation.
  for (let i = 0; i < 26; i += 1) {
    const g = 120 + Math.floor(rnd() * 60);
    ctx.fillStyle = `rgba(${g},${g},${g - 4},${0.12 + rnd() * 0.18})`;
    ctx.beginPath();
    ctx.arc(rnd() * size, rnd() * size, 18 + rnd() * 42, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bold aggregate speckle, big enough to read at room scale. No
  // vertical streaks: they read as flutes, not concrete.
  for (let i = 0; i < 9000; i += 1) {
    const g = 105 + Math.floor(rnd() * 100);
    ctx.fillStyle = `rgba(${g},${g},${g - 4},${0.3 + rnd() * 0.45})`;
    const s = 2.5 + rnd() * 2.5;
    ctx.fillRect(rnd() * size, rnd() * size, s, s);
  }
  return canvas;
}

/** Abstract wall art: a bold geometric pattern of a diagonal band
    and overlapping circles in three contrasting tones, so the
    panels read as artwork instead of plain pale rectangles. */
function makeArtCanvas(
  base: string,
  accentA: string,
  accentB: string,
  seed: number,
): HTMLCanvasElement {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const rnd = mulberry32(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  // A diagonal band across the panel.
  ctx.fillStyle = accentA;
  ctx.beginPath();
  ctx.moveTo(0, size * (0.55 + rnd() * 0.12));
  ctx.lineTo(size, size * (0.25 + rnd() * 0.12));
  ctx.lineTo(size, size * (0.45 + rnd() * 0.12));
  ctx.lineTo(0, size * (0.75 + rnd() * 0.12));
  ctx.closePath();
  ctx.fill();
  // Overlapping circles.
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? accentB : accentA;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(
      size * (0.2 + rnd() * 0.6),
      size * (0.2 + rnd() * 0.6),
      size * (0.12 + rnd() * 0.16),
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return canvas;
}

/** Warm grey wall: a subtle vertical gradient, lighter at the top. */
function makeWallCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const gradient = ctx.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, "#cfcbc4");
  gradient.addColorStop(0.55, "#c2beb6");
  gradient.addColorStop(1, "#b3afa7");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 512);
  return canvas;
}

/** Soft radial contact shadow, dark in the middle fading out. */
function makeShadowCanvas(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    8,
    size / 2,
    size / 2,
    size / 2,
  );
  gradient.addColorStop(0, "rgba(0,0,0,0.42)");
  gradient.addColorStop(0.6, "rgba(0,0,0,0.18)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/** Warm radial glow used as a halo sprite around the pendant bulbs. */
function makeHaloCanvas(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    4,
    size / 2,
    size / 2,
    size / 2,
  );
  gradient.addColorStop(0, "rgba(255,214,150,0.9)");
  gradient.addColorStop(0.35, "rgba(255,190,110,0.35)");
  gradient.addColorStop(1, "rgba(255,180,100,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/** Painted garden backdrop (first frame / fallback): sky, olive trees,
    lawn and hedges, like the view through the photo's windows. */
function makeGardenCanvas(): HTMLCanvasElement {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const rnd = mulberry32(11);
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
  sky.addColorStop(0, "#dfe9ee");
  sky.addColorStop(1, "#eef2e8");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.55);
  ctx.fillStyle = "#b9c4ae";
  ctx.beginPath();
  ctx.moveTo(0, h * 0.42);
  for (let x = 0; x <= w; x += 64) {
    ctx.lineTo(x, h * 0.42 - Math.sin(x * 0.008) * 26 - rnd() * 8);
  }
  ctx.lineTo(w, h * 0.55);
  ctx.lineTo(0, h * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#5d7a45";
  ctx.fillRect(0, h * 0.52, w, h * 0.1);
  for (const [tx, s] of [
    [140, 1],
    [380, 1.25],
    [660, 0.9],
    [880, 1.15],
  ] as const) {
    ctx.fillStyle = "#6b5a48";
    ctx.fillRect(tx - 5 * s, h * 0.52, 10 * s, h * 0.14);
    ctx.fillStyle = "#7d9266";
    ctx.beginPath();
    ctx.ellipse(tx, h * 0.42, 78 * s, 52 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#93a878";
    ctx.beginPath();
    ctx.ellipse(tx - 24 * s, h * 0.46, 44 * s, 30 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const lawn = ctx.createLinearGradient(0, h * 0.62, 0, h);
  lawn.addColorStop(0, "#8aa864");
  lawn.addColorStop(1, "#6f9450");
  ctx.fillStyle = lawn;
  ctx.fillRect(0, h * 0.62, w, h * 0.38);
  return canvas;
}

export default function TablesViewer({
  textureUrl,
  fallbackTextureUrl,
  finish,
  loadingLabel,
  unavailableLabel,
  resetViewLabel,
  viewLabels,
  referenceImage,
  referenceAlt,
}: TablesViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const maxAnisoRef = useRef(1);
  const stoneSeqRef = useRef(0);
  const stoneMatsRef = useRef<{
    top: THREE.MeshPhysicalMaterial;
  } | null>(null);
  const stoneTexRef = useRef<{
    top: THREE.CanvasTexture;
  } | null>(null);
  const resetAnimRef = useRef({
    fromPosition: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toPosition: HOME_POSITION.clone(),
    toTarget: HOME_TARGET.clone(),
    start: 0,
    active: false,
  });
  const flyToRef = useRef<(key: (typeof CAMERA_VIEWS)[number]["key"]) => void>(
    () => {},
  );
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [supported] = useState(webglSupported);
  const [activeView, setActiveView] = useState<string>("overview");

  const resetView = () => {
    flyToRef.current("overview");
  };

  useEffect(() => {
    if (!supported) return;
    const mount = mountRef.current;
    if (!mount) return;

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
    renderer.toneMappingExposure = 1.18;
    maxAnisoRef.current = Math.min(
      8,
      renderer.capabilities.getMaxAnisotropy(),
    );
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xece7de);

    const camera = new THREE.PerspectiveCamera(
      40,
      mount.clientWidth / Math.max(mount.clientHeight, 1),
      0.1,
      60,
    );
    camera.position.copy(HOME_POSITION);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(HOME_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.45;
    controls.zoomSpeed = 0.85;
    controls.enablePan = false;
    controls.minDistance = 2.0;
    controls.maxDistance = 6.2;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = 1.45;
    // Keep the camera in front of the dollhouse: it can never swing
    // behind the walls into a grey void. The window view needs a
    // slightly wider swing to the left (-0.35), still inside the room.
    controls.minAzimuthAngle = -0.35;
    controls.maxAzimuthAngle = 1.4;
    controlsRef.current = controls;

    // Smooth camera flights for the preset views (and the reset
    // button, which is just a flight back to the overview).
    flyToRef.current = (key) => {
      const view = CAMERA_VIEWS.find((v) => v.key === key);
      if (!view) return;
      const anim = resetAnimRef.current;
      anim.fromPosition.copy(camera.position);
      anim.fromTarget.copy(controls.target);
      anim.toPosition.copy(view.position);
      anim.toTarget.copy(view.target);
      anim.start = performance.now();
      anim.active = true;
      controls.enabled = false;
      setActiveView(key);
    };
    // A manual drag means the visitor left the preset view.
    const onControlStart = () => setActiveView("");
    controls.addEventListener("start", onControlStart);

    // The canvas must not trap page scrolling. OrbitControls swallows
    // every wheel event over the canvas to zoom, which left visitors
    // unable to scroll down to the marble picker below. This capture
    // listener on the wrapper runs first and stops plain wheel events
    // before OrbitControls sees them, so the page scrolls normally;
    // Ctrl/Cmd + wheel still zooms the scene.
    const wheelGuard = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      e.stopPropagation();
    };
    mount.addEventListener("wheel", wheelGuard, { capture: true });

    const disposables: { dispose(): void }[] = [];
    const canvasTexture = (
      canvas: HTMLCanvasElement,
      repeatX: number,
      repeatY: number,
    ) => {
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(repeatX, repeatY);
      texture.anisotropy = maxAnisoRef.current;
      disposables.push(texture);
      return texture;
    };

    // Reflections and ambient light come from a real daylight HDRI
    // (CC0, Poly Haven: kloppenheim_06_puresky). A generated studio
    // environment is the fallback until it loads, and stays if the
    // HDRI file is missing, so the scene never renders flat.
    const pmrem = new THREE.PMREMGenerator(renderer);
    let pmremAlive = true;
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    // The Kloppenheim sky HDRI is very bright: at 0.85 it drowns
    // the dark polished stones in a white-blue reflection, even
    // with the stone's own envMapIntensity cut hard. 0.55 keeps the
    // room airy while letting the stone keep its colour.
    scene.environmentIntensity = 0.55;
    new RGBELoader().load(
      "/configurateur/pbr/kloppenheim_06_puresky_1k.hdr",
      (texture) => {
        if (!pmremAlive) return;
        texture.mapping = THREE.EquirectangularReflectionMapping;
        const hdriEnv = pmrem.fromEquirectangular(texture).texture;
        scene.environment = hdriEnv;
        scene.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (mesh.isMesh) {
            const material = mesh.material as THREE.Material;
            if (material) material.needsUpdate = true;
          }
        });
        texture.dispose();
        pmrem.dispose();
        pmremAlive = false;
        disposables.push(hdriEnv);
      },
      undefined,
      () => {
        // HDRI unavailable: the studio fallback above stays in place.
      },
    );

    scene.add(new THREE.HemisphereLight(0xfff6e8, 0x9a8a76, 0.45));
    // Warm sun through the back windows, like the photo's daylight.
    const sun = new THREE.DirectionalLight(0xffe9c4, 2.4);
    sun.position.set(-3.5, 5.5, -6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -6;
    sun.shadow.camera.right = 6;
    sun.shadow.camera.top = 6;
    sun.shadow.camera.bottom = -6;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 25;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    sun.target.position.set(0.3, 0, 0.6);
    scene.add(sun, sun.target);
    const fill = new THREE.DirectionalLight(0xeaf2ff, 0.5);
    fill.position.set(5, 3.5, 5);
    scene.add(fill);
    // Warm wash from the pendant side so the grey wall reads warm.
    const wallWash = new THREE.PointLight(0xffdfae, 6, 7, 2);
    wallWash.position.set(2.2, 2.2, 0.5);
    scene.add(wallWash);

    const std = (
      color: number,
      roughness: number,
      extra: Partial<THREE.MeshStandardMaterialParameters> = {},
    ) => {
      const material = new THREE.MeshStandardMaterial({
        color,
        roughness,
        ...extra,
      });
      disposables.push(material);
      return material;
    };

    const pbrTexture = (
      url: string,
      srgb: boolean,
      repeatX: number,
      repeatY: number,
    ) => {
      const texture = new THREE.TextureLoader().load(url);
      if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(repeatX, repeatY);
      texture.anisotropy = maxAnisoRef.current;
      disposables.push(texture);
      return texture;
    };
    const PBR = "/configurateur/pbr";
    const walnutDiff = pbrTexture(`${PBR}/walnut_veneer_diff_1k.jpg`, true, 1, 1);
    const walnutArm = pbrTexture(`${PBR}/walnut_veneer_arm_1k.jpg`, false, 1, 1);
    const walnutNor = pbrTexture(`${PBR}/walnut_veneer_nor_gl_1k.jpg`, false, 1, 1);
    const walnutMat = std(0xffffff, 0.8, {
      map: walnutDiff,
      roughnessMap: walnutArm,
      normalMap: walnutNor,
      normalScale: new THREE.Vector2(0.4, 0.4),
    });

    const floorMat = std(0xffffff, 0.35, {
      map: canvasTexture(makeFloorCanvas(), 3, 3),
      envMapIntensity: 0.7,
    });
    const rugMat = std(0xffffff, 0.95, {
      map: canvasTexture(makeRugCanvas(), 1, 1),
    });
    const concreteMat = std(0xffffff, 0.9, {
      map: canvasTexture(makeConcreteCanvas(), 1, 1),
      bumpMap: canvasTexture(makeConcreteCanvas(), 1, 1),
      bumpScale: 0.03,
      envMapIntensity: 0.35,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.96,
      map: canvasTexture(makeWallCanvas(), 1, 1),
      envMapIntensity: 0.35,
    });
    disposables.push(wallMat);
    const ceilingMat = std(0xf5f3ef, 0.95);
    const blackMetal = std(0x1c1c1e, 0.45, { metalness: 0.6 });
    const bronzeMat = std(0x7a5c33, 0.35, { metalness: 0.9 });
    const frameMat = std(0x24211d, 0.55);
    const beigeFabric = std(0xb3a58c, 0.95);
    const greenFabric = std(0x39443a, 0.95);
    const creamCeramic = std(0xe8e0d0, 0.35);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xd8c9a8,
      roughness: 0.08,
      metalness: 0,
      transparent: true,
      opacity: 0.3,
      envMapIntensity: 1.5,
      side: THREE.DoubleSide,
    });
    disposables.push(glassMat);
    const clearGlass = new THREE.MeshPhysicalMaterial({
      color: 0xeef4f2,
      roughness: 0.05,
      metalness: 0,
      transparent: true,
      opacity: 0.28,
      envMapIntensity: 1.4,
    });
    disposables.push(clearGlass);

    // The stone: one physical material for the tabletop slab. Clearcoat
    // gives the polished finish its gloss; matte drops it.
    const makeStone = () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xf2efe9,
        roughness: 0.06,
        metalness: 0,
        clearcoat: 0.6,
        clearcoatRoughness: 0.12,
        envMapIntensity: 1.1,
        bumpScale: 0.012,
      });
    const stoneTop = makeStone();
    disposables.push(stoneTop);
    stoneMatsRef.current = { top: stoneTop };

    // Boxes that read as real milled stone and joinery get softly
    // rounded edges: razor-sharp 90° corners are what makes a scene
    // look like a SketchUp sketch. Small parts keep plain boxes.
    const box = (
      w: number,
      h: number,
      d: number,
      material: THREE.Material,
      x: number,
      y: number,
      z: number,
      castShadow = true,
      radius = 0,
    ) => {
      const geometry =
        radius > 0
          ? new RoundedBoxGeometry(w, h, d, 3, radius)
          : new THREE.BoxGeometry(w, h, d);
      disposables.push(geometry);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    };

    const cylinder = (
      rTop: number,
      rBottom: number,
      h: number,
      material: THREE.Material,
      x: number,
      y: number,
      z: number,
    ) => {
      const geometry = new THREE.CylinderGeometry(rTop, rBottom, h, 20);
      disposables.push(geometry);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    };

    const sphere = (
      r: number,
      material: THREE.Material,
      x: number,
      y: number,
      z: number,
      scaleY = 1,
    ) => {
      const geometry = new THREE.SphereGeometry(r, 24, 18);
      disposables.push(geometry);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.scale.y = scaleY;
      mesh.castShadow = true;
      scene.add(mesh);
      return mesh;
    };

    const contactShadow = (w: number, d: number, x: number, z: number) => {
      const geometry = new THREE.PlaneGeometry(w, d);
      const material = new THREE.MeshBasicMaterial({
        map: canvasTexture(makeShadowCanvas(), 1, 1),
        transparent: true,
        depthWrite: false,
      });
      disposables.push(geometry, material);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, 0.006, z);
      mesh.renderOrder = 1;
      scene.add(mesh);
    };

    // --- Room shell (dollhouse style: back + left glass walls, solid
    // right wall with the art, open front, white ceiling) ---
    box(7.4, 0.1, 6.4, floorMat, 0, -0.05, 0, false);
    // Ceiling with two black tracks, like the photo.
    box(7.4, 0.08, 6.4, ceilingMat, 0, 3.14, 0, false);
    box(0.05, 0.03, 5.6, blackMetal, -1.2, 3.09, 0, false);
    box(0.05, 0.03, 5.6, blackMetal, 1.2, 3.09, 0, false);
    // Back wall: only slim columns and a top beam — the whole back is
    // glass, floor to ceiling.
    box(0.2, 3.1, 0.1, wallMat, -3.6, 1.55, -3.15, false);
    box(0.2, 3.1, 0.1, wallMat, 3.6, 1.55, -3.15, false);
    box(7.4, 0.12, 0.1, wallMat, 0, 3.04, -3.15, false);
    // Left wall: solid segments at both ends, glass between.
    box(0.1, 3.1, 0.35, wallMat, -3.65, 1.55, -2.98, false);
    box(0.1, 3.1, 0.7, wallMat, -3.65, 1.55, 2.85, false);
    box(0.1, 0.12, 6.4, wallMat, -3.65, 3.04, 0, false);
    // Right wall: solid grey plaster, the art wall from the photo.
    box(0.1, 3.1, 2.35, wallMat, 3.65, 1.55, -1.98, false);
    // Baseboards.
    box(7.4, 0.09, 0.02, wallMat, 0, 0.045, -3.09, false);
    box(0.02, 0.09, 6.4, wallMat, -3.59, 0.045, 0, false);

    // Back window: slim black frames and mullions, glass, real garden
    // photograph behind it.
    for (const x of [-1.75, 0, 1.75]) {
      box(0.06, 3.0, 0.07, frameMat, x, 1.5, -3.1, false);
    }
    box(7.0, 0.06, 0.07, frameMat, 0, 2.2, -3.1, false);
    box(7.0, 0.08, 0.09, frameMat, 0, 0.04, -3.1, false);
    const backGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(7.0, 3.0),
      new THREE.MeshStandardMaterial({
        color: 0xeaf6f8,
        roughness: 0.05,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
      }),
    );
    backGlass.position.set(0, 1.5, -3.14);
    backGlass.renderOrder = 2;
    scene.add(backGlass);
    disposables.push(backGlass.geometry, backGlass.material as THREE.Material);
    const backGardenMat = new THREE.MeshBasicMaterial({
      map: canvasTexture(makeGardenCanvas(), 1, 1),
    });
    const backGarden = new THREE.Mesh(
      new THREE.PlaneGeometry(7.4, 3.1),
      backGardenMat,
    );
    backGarden.position.set(0, 1.55, -3.45);
    scene.add(backGarden);
    disposables.push(backGarden.geometry, backGardenMat);
    new THREE.TextureLoader().load(
      "/configurateur/garden-view.webp",
      (photo) => {
        photo.colorSpace = THREE.SRGBColorSpace;
        photo.anisotropy = maxAnisoRef.current;
        backGardenMat.map = photo;
        backGardenMat.needsUpdate = true;
      },
    );

    // Left window: same treatment on the side wall.
    for (const z of [-1.5, 0, 1.25]) {
      box(0.07, 3.0, 0.06, frameMat, -3.6, 1.5, z, false);
    }
    box(0.07, 0.06, 5.5, frameMat, -3.6, 2.2, -0.25, false);
    const leftGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, 3.0),
      new THREE.MeshStandardMaterial({
        color: 0xeaf6f8,
        roughness: 0.05,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
      }),
    );
    leftGlass.rotation.y = Math.PI / 2;
    leftGlass.position.set(-3.64, 1.5, -0.25);
    leftGlass.renderOrder = 2;
    scene.add(leftGlass);
    disposables.push(leftGlass.geometry, leftGlass.material as THREE.Material);
    const leftGardenMat = new THREE.MeshBasicMaterial({
      map: canvasTexture(makeGardenCanvas(), 1, 1),
    });
    const leftGarden = new THREE.Mesh(
      new THREE.PlaneGeometry(5.9, 3.1),
      leftGardenMat,
    );
    leftGarden.rotation.y = Math.PI / 2;
    leftGarden.position.set(-3.95, 1.55, -0.25);
    scene.add(leftGarden);
    disposables.push(leftGarden.geometry, leftGardenMat);
    new THREE.TextureLoader().load(
      "/configurateur/garden-view.webp",
      (photo) => {
        photo.colorSpace = THREE.SRGBColorSpace;
        photo.anisotropy = maxAnisoRef.current;
        leftGardenMat.map = photo;
        leftGardenMat.needsUpdate = true;
      },
    );

    // --- Jute rug under the table ---
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.4), rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.008, 0);
    rug.receiveShadow = true;
    scene.add(rug);
    disposables.push(rug.geometry);

    // --- Dining table: stone slab on a cast-concrete pedestal ---
    box(2.4, 0.06, 1.3, stoneTop, 0, 0.72, 0, true, 0.012);
    box(1.1, 0.69, 0.5, concreteMat, 0, 0.345, 0, true, 0.06);

    // --- Chairs: dark walnut legs, upholstered seat and curved back.
    // Built facing -z (backrest on the +z side); rotate for the far side.
    const makeChair = (
      x: number,
      z: number,
      rotY: number,
      fabric: THREE.Material,
    ) => {
      const group = new THREE.Group();
      const legGeo = new THREE.BoxGeometry(0.05, 0.45, 0.05);
      disposables.push(legGeo);
      for (const [lx, lz] of [
        [-0.19, -0.17],
        [0.19, -0.17],
        [-0.19, 0.17],
        [0.19, 0.17],
      ] as const) {
        const leg = new THREE.Mesh(legGeo, walnutMat);
        leg.position.set(lx, 0.225, lz);
        leg.castShadow = true;
        group.add(leg);
      }
      const seat = new THREE.Mesh(
        new RoundedBoxGeometry(0.46, 0.07, 0.44, 3, 0.02),
        fabric,
      );
      disposables.push(seat.geometry);
      seat.position.set(0, 0.47, 0);
      seat.castShadow = true;
      seat.receiveShadow = true;
      group.add(seat);
      const back = new THREE.Mesh(
        new RoundedBoxGeometry(0.46, 0.55, 0.06, 3, 0.03),
        fabric,
      );
      disposables.push(back.geometry);
      back.position.set(0, 0.78, 0.2);
      back.rotation.x = -0.12;
      back.castShadow = true;
      group.add(back);
      group.position.set(x, 0, z);
      group.rotation.y = rotY;
      scene.add(group);
    };
    makeChair(-0.8, 0.95, 0, beigeFabric);
    makeChair(0, 0.95, 0, beigeFabric);
    makeChair(0.8, 0.95, 0, greenFabric);
    makeChair(-0.8, -0.95, Math.PI, greenFabric);
    makeChair(0, -0.95, Math.PI, beigeFabric);
    makeChair(0.8, -0.95, Math.PI, greenFabric);

    // --- Pendants: cylindrical glass shades with bronze rims and a
    // warm bulb inside. The glass stays thin (opacity 0.3) so the
    // bulb reads through it instead of a flat disc.
    const halos: THREE.Sprite[] = [];
    const haloTex = canvasTexture(makeHaloCanvas(), 1, 1);
    const makePendant = (x: number, big: boolean) => {
      const r = big ? 0.14 : 0.1;
      const h = big ? 0.45 : 0.32;
      const yTop = 3.1;
      const yShade = big ? 2.32 : 2.42;
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, yTop - (yShade + h / 2), 8),
        blackMetal,
      );
      disposables.push(rod.geometry);
      rod.position.set(x, (yTop + yShade + h / 2) / 2, 0);
      scene.add(rod);
      const shade = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r, h, 28, 1, true),
        glassMat,
      );
      disposables.push(shade.geometry);
      shade.position.set(x, yShade, 0);
      scene.add(shade);
      const rimTop = new THREE.Mesh(
        new THREE.CylinderGeometry(r + 0.012, r + 0.012, 0.03, 28),
        bronzeMat,
      );
      disposables.push(rimTop.geometry);
      rimTop.position.set(x, yShade + h / 2, 0);
      scene.add(rimTop);
      const rimBottom = new THREE.Mesh(
        new THREE.CylinderGeometry(r + 0.012, r + 0.012, 0.02, 28),
        bronzeMat,
      );
      disposables.push(rimBottom.geometry);
      rimBottom.position.set(x, yShade - h / 2, 0);
      scene.add(rimBottom);
      const bulb = sphere(
        big ? 0.05 : 0.038,
        new THREE.MeshBasicMaterial({ color: 0xfff2b0 }),
        x,
        yShade,
        0,
      );
      bulb.castShadow = false;
      disposables.push(bulb.material as THREE.Material);
      const haloMat = new THREE.SpriteMaterial({
        map: haloTex,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
      });
      disposables.push(haloMat);
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(big ? 0.7 : 0.5, big ? 0.7 : 0.5, 1);
      halo.position.set(x, yShade, 0);
      scene.add(halo);
      halos.push(halo);
      const glow = new THREE.PointLight(0xffc98a, 4, 3, 2);
      glow.position.set(x, yShade, 0);
      scene.add(glow);
    };
    makePendant(-0.75, true);
    makePendant(0, false);
    makePendant(0.75, true);

    // --- Abstract wall art on the right wall: three panels with
    // bold geometric patterns in clearly different tones, so they
    // read as artwork against the grey plaster instead of pale
    // plain rectangles. ---
    const artMatA = std(0xffffff, 0.9, {
      map: canvasTexture(makeArtCanvas("#6b6257", "#d8c9a8", "#3f3a33", 11), 1, 1),
      envMapIntensity: 0.35,
    });
    const artMatB = std(0xffffff, 0.9, {
      map: canvasTexture(makeArtCanvas("#a89f8c", "#5c5546", "#e6ddc8", 22), 1, 1),
      envMapIntensity: 0.35,
    });
    const artMatC = std(0xffffff, 0.9, {
      map: canvasTexture(makeArtCanvas("#cfc4ae", "#7e7768", "#4a4438", 33), 1, 1),
      envMapIntensity: 0.35,
    });
    box(0.04, 1.9, 0.7, artMatA, 3.58, 1.75, -1.5, false, 0.02);
    box(0.04, 1.5, 0.55, artMatB, 3.56, 1.55, -2.15, false, 0.02);
    box(0.04, 1.1, 0.45, artMatC, 3.54, 1.85, -2.6, false, 0.02);

    // --- Table decor: a shallow bowl with dried stems, two glass
    // carafes and two small glasses. ---
    const bowlProfile: THREE.Vector2[] = [];
    for (let i = 0; i <= 12; i += 1) {
      const t = i / 12;
      bowlProfile.push(new THREE.Vector2(0.02 + t * 0.16, t * 0.07));
    }
    const bowlGeo = new THREE.LatheGeometry(bowlProfile, 28);
    disposables.push(bowlGeo);
    const bowl = new THREE.Mesh(bowlGeo, creamCeramic);
    bowl.position.set(-0.35, 0.75, 0.1);
    bowl.castShadow = true;
    scene.add(bowl);
    for (let i = 0; i < 5; i += 1) {
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.004, 0.004, 0.22, 6),
        std(0x8a6f4d, 0.9),
      );
      disposables.push(stem.geometry, stem.material as THREE.Material);
      stem.position.set(-0.35 + (i - 2) * 0.02, 0.86, 0.1 + (i % 2) * 0.02);
      stem.rotation.z = (i - 2) * 0.18;
      scene.add(stem);
      sphere(0.018, std(0x9a7b52, 0.9), -0.35 + (i - 2) * 0.045, 0.97, 0.1 + (i % 2) * 0.02).castShadow = false;
    }
    const carafeProfile: THREE.Vector2[] = [];
    for (let i = 0; i <= 14; i += 1) {
      const t = i / 14;
      const r = t < 0.5 ? 0.02 + t * 0.1 : 0.07 - (t - 0.5) * 0.09;
      carafeProfile.push(new THREE.Vector2(Math.max(r, 0.012), t * 0.26));
    }
    for (const [cx, cz] of [
      [0.38, -0.18],
      [0.52, 0.08],
    ] as const) {
      const carafeGeo = new THREE.LatheGeometry(carafeProfile, 24);
      disposables.push(carafeGeo);
      const carafe = new THREE.Mesh(carafeGeo, clearGlass);
      carafe.position.set(cx, 0.75, cz);
      carafe.castShadow = true;
      scene.add(carafe);
    }
    for (const [gx, gz] of [
      [0.28, 0.22],
      [0.62, -0.12],
    ] as const) {
      cylinder(0.035, 0.03, 0.09, clearGlass, gx, 0.795, gz).castShadow = false;
    }

    // Grounding contact shadows under the table and chairs.
    contactShadow(3.2, 2.0, 0, 0);
    contactShadow(0.9, 0.9, -0.8, 0.95);
    contactShadow(0.9, 0.9, 0.8, -0.95);

    const resize = () => {
      const width = mount.clientWidth;
      const height = Math.max(mount.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(mount);

    let frameId = 0;
    let firstFrame = true;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const anim = resetAnimRef.current;
      if (anim.active) {
        const k = Math.min(
          1,
          (performance.now() - anim.start) / 700,
        );
        const eased = k * k * (3 - 2 * k);
        camera.position.lerpVectors(anim.fromPosition, anim.toPosition, eased);
        controls.target.lerpVectors(anim.fromTarget, anim.toTarget, eased);
        if (k >= 1) {
          anim.active = false;
          controls.enabled = true;
        }
      }
      controls.update();
      // Halos fade out as the camera closes in on a pendant, so the
      // table view is not filled by a white disc.
      for (const halo of halos) {
        const dist = camera.position.distanceTo(halo.position);
        const mat = halo.material as THREE.SpriteMaterial;
        mat.opacity =
          0.4 * THREE.MathUtils.clamp((dist - 1.2) / 1.5, 0, 1);
      }
      renderer.render(scene, camera);
      if (firstFrame) {
        firstFrame = false;
        setReady(true);
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      mount.removeEventListener("wheel", wheelGuard, { capture: true });
      if (pmremAlive) pmrem.dispose();
      controls.removeEventListener("start", onControlStart);
      controls.dispose();
      stoneSeqRef.current += 1;
      for (const texture of Object.values(stoneTexRef.current ?? {})) {
        texture.dispose();
      }
      stoneTexRef.current = null;
      stoneMatsRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      for (const item of disposables) item.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
    // The scene is built once; stone and finish are synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supported]);

  // Live stone swap: the enhanced slab image is drawn cover-cropped onto
  // a square canvas, then mapped onto the tabletop with repeats that keep
  // the veining at a natural scale instead of stretching it.
  useEffect(() => {
    const mats = stoneMatsRef.current;
    if (!mats || !supported) return;
    const seq = ++stoneSeqRef.current;
    const load = (url: string, allowFallback: boolean) => {
      new THREE.ImageLoader().load(
        url,
        (image) => {
          if (seq !== stoneSeqRef.current) return;
          const canvas = document.createElement("canvas");
          canvas.width = 1024;
          canvas.height = 1024;
          const ctx = canvas.getContext("2d");
          if (!ctx) return;
          const scale = Math.max(1024 / image.width, 1024 / image.height);
          const w = image.width * scale;
          const h = image.height * scale;
          ctx.drawImage(image, (1024 - w) / 2, (1024 - h) / 2, w, h);
          const prev = stoneTexRef.current;
          const texture =
            prev?.top ?? new THREE.CanvasTexture(canvas);
          texture.image = canvas;
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.wrapS = THREE.RepeatWrapping;
          texture.wrapT = THREE.RepeatWrapping;
          texture.repeat.set(1.6, 0.9);
          texture.anisotropy = maxAnisoRef.current;
          texture.needsUpdate = true;
          stoneTexRef.current = { top: texture };
          mats.top.map = texture;
          mats.top.bumpMap = texture;
          mats.top.needsUpdate = true;
        },
        undefined,
        () => {
          if (allowFallback && url !== fallbackTextureUrl) {
            load(fallbackTextureUrl, false);
          }
        },
      );
    };
    load(textureUrl, true);
  }, [textureUrl, fallbackTextureUrl, supported]);

  // Finish preview: polished is glossy with a clearcoat shine, matte is
  // honed and flat. The gap is deliberately wide so it reads on screen.
  useEffect(() => {
    const mats = stoneMatsRef.current;
    if (!mats) return;
    // The polished finish still needs to read as gloss, but a mirror
    // reflection of the bright sky HDRI washes dark stones out: in
    // Poli, Patagonia and Noir Aziza read almost identically pale
    // blue-grey on the horizontal tabletop. Round 1 (0.6) and round 2
    // (0.22) both failed — the decisive proof is that the SAME stone
    // reads dark and true in Mat, so the washout lives entirely in
    // the Poli reflection (clearcoat + low roughness at a grazing
    // angle), not in the texture. Round 3 cuts the clearcoat to a
    // thin sheen, lifts the roughness, drops the stone's environment
    // reflection to 0.15, and dims the whole scene environment to
    // 0.55. The gloss stays visible, but the stone's own colour has
    // to survive it.
    const polished = finish === "lustre";
    for (const material of Object.values(mats)) {
      material.roughness = polished ? 0.22 : 0.55;
      material.clearcoat = polished ? 0.2 : 0.05;
      material.clearcoatRoughness = polished ? 0.18 : 0.5;
      material.envMapIntensity = polished ? 0.15 : 0.5;
    }
  }, [finish]);

  if (!supported || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-[#1c1a18] p-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={referenceImage}
          alt={referenceAlt}
          className="max-h-56 w-auto rounded-xl object-cover"
        />
        <p className="max-w-md text-sm leading-relaxed text-white/80">
          {unavailableLabel}
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <div ref={mountRef} className="h-full w-full" />
      {!ready ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#1c1a18]">
          <p className="animate-pulse text-sm text-white/80">{loadingLabel}</p>
        </div>
      ) : null}
      {ready ? (
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {(
            [
              { key: "overview", label: viewLabels.overview },
              { key: "table", label: viewLabels.table },
              { key: "chairs", label: viewLabels.chairs },
              { key: "window", label: viewLabels.window },
            ] as const
          ).map((view) => (
            <button
              key={view.key}
              type="button"
              onClick={() => flyToRef.current(view.key)}
              aria-pressed={activeView === view.key}
              className={`rounded-full px-3 py-1.5 text-xs font-medium shadow-md backdrop-blur-sm transition ${
                activeView === view.key
                  ? "bg-brand-dark text-white"
                  : "bg-white/90 text-brand-dark hover:bg-white"
              }`}
            >
              {view.label}
            </button>
          ))}
        </div>
      ) : null}
      {ready ? (
        <button
          type="button"
          onClick={resetView}
          className="absolute bottom-3 right-3 rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-brand-dark shadow-md backdrop-blur-sm transition hover:bg-white"
        >
          {resetViewLabel}
        </button>
      ) : null}
    </div>
  );
}
