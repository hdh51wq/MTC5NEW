"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type ConfiguratorFinish = "lustre" | "ponceMat";

type PhotoKitchenViewerProps = {
  textureUrl: string;
  fallbackTextureUrl: string;
  finish: ConfiguratorFinish;
  loadingLabel: string;
  unavailableLabel: string;
  resetViewLabel: string;
  viewLabels: {
    overview: string;
    island: string;
    worktop: string;
    window: string;
  };
  referenceImage: string;
  referenceAlt: string;
};

const HOME_POSITION = new THREE.Vector3(-1.5, 2.1, 5.0);
const HOME_TARGET = new THREE.Vector3(0.5, 0.9, -0.6);

// Camera presets for the photo kitchen: overview, island close-up,
// wall worktop, garden window. Each one was checked against the orbit
// limits (azimuth -0.6..1.4, polar 0.35..1.45, distance 2.0..6.2) so
// the controls never snap after the flight ends. The overview sits to
// the LEFT and pulled back, so the frame takes in both ends of the
// room at once: the dining table on the left and the garden doors on
// the right. A centred camera left both ends just outside the frame.
const CAMERA_VIEWS = [
  {
    key: "overview",
    position: HOME_POSITION,
    target: HOME_TARGET,
  },
  {
    key: "island",
    position: new THREE.Vector3(2.2, 1.7, 3.2),
    target: new THREE.Vector3(0, 0.85, 0.2),
  },
  {
    key: "worktop",
    position: new THREE.Vector3(0.0, 2.6, 1.5),
    target: new THREE.Vector3(-0.5, 0.9, -2.85),
  },
  {
    key: "window",
    position: new THREE.Vector3(0.8, 1.9, 4.2),
    target: new THREE.Vector3(2.5, 1.2, -0.5),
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

/** Painted garden backdrop seen through the window: sky, trees, lawn. */
function makeGardenCanvas(): HTMLCanvasElement {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const rand = mulberry32(7);
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, "#cfe6f2");
  sky.addColorStop(0.7, "#eef3e4");
  sky.addColorStop(1, "#f7f2df");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.62);
  // Sun glow.
  const glow = ctx.createRadialGradient(760, 90, 10, 760, 90, 220);
  glow.addColorStop(0, "rgba(255,248,220,0.9)");
  glow.addColorStop(1, "rgba(255,248,220,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(500, 0, 524, 300);
  // Distant tree masses.
  const tree = (x: number, y: number, r: number, color: string) => {
    for (let i = 0; i < 14; i += 1) {
      const a = rand() * Math.PI * 2;
      const d = rand() * r * 0.7;
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.5 + rand() * 0.4;
      ctx.beginPath();
      ctx.ellipse(
        x + Math.cos(a) * d,
        y + Math.sin(a) * d * 0.55,
        r * (0.35 + rand() * 0.4),
        r * (0.25 + rand() * 0.3),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  tree(150, 235, 110, "#6f9a58");
  tree(420, 215, 130, "#5d8a4a");
  tree(720, 225, 120, "#7ba05b");
  tree(930, 240, 90, "#649254");
  // Pale fence behind the lawn, like the white fence in the photo.
  ctx.fillStyle = "#e8e4da";
  ctx.fillRect(0, h * 0.44, w, h * 0.14);
  // Lawn.
  const lawn = ctx.createLinearGradient(0, h * 0.55, 0, h);
  lawn.addColorStop(0, "#a9c47e");
  lawn.addColorStop(1, "#7fae62");
  ctx.fillStyle = lawn;
  ctx.fillRect(0, h * 0.55, w, h * 0.45);
  // Tree trunks grounding the canopies.
  ctx.fillStyle = "#6b4a2f";
  for (const x of [150, 420, 720, 930]) {
    ctx.fillRect(x - 7, h * 0.42, 14, h * 0.2);
  }
  // Sun-dappled highlights over the foliage.
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.fillStyle = i % 2 ? "rgba(168, 212, 122, 0.5)" : "rgba(196, 232, 154, 0.45)";
    ctx.arc(rand() * w, h * 0.08 + rand() * h * 0.4, 8 + rand() * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  // Foreground shrubs.
  tree(90, 470, 70, "#4e7a3e");
  tree(520, 485, 80, "#557f42");
  tree(900, 475, 75, "#4e7a3e");
  return canvas;
}

/** Soft radial contact shadow. */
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
    10,
    size / 2,
    size / 2,
    size / 2,
  );
  gradient.addColorStop(0, "rgba(0,0,0,0.34)");
  gradient.addColorStop(0.7, "rgba(0,0,0,0.16)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/**
 * Light-oak veneer with strong, readable grain, painted in code. The
 * photographed veneer is almost flat pale beige, so its grain never
 * reads at normal viewing distance. Wavy vertical grain lines on a
 * light-oak base, plus fine streaks and a few knots — the grain has to
 * be visible from across the room, like the reel's wood worktop.
 */
function makeWoodCanvas(): HTMLCanvasElement {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const rand = mulberry32(11);
  const base = ctx.createLinearGradient(0, 0, w, 0);
  base.addColorStop(0, "#c9a271");
  base.addColorStop(0.5, "#d2af7e");
  base.addColorStop(1, "#c6a06e");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  // Broad tonal bands (veneer sheets).
  for (let i = 0; i < 10; i++) {
    const x = rand() * w;
    ctx.fillStyle = `rgba(160, 120, 70, ${0.05 + rand() * 0.08})`;
    ctx.fillRect(x, 0, 30 + rand() * 90, h);
  }
  // Strong wavy vertical grain lines.
  for (let i = 0; i < 120; i++) {
    const x0 = rand() * w;
    const dark = rand() > 0.35;
    ctx.strokeStyle = dark
      ? `rgba(122, 88, 48, ${0.26 + rand() * 0.32})`
      : `rgba(232, 204, 158, ${0.15 + rand() * 0.25})`;
    ctx.lineWidth = 0.9 + rand() * 2.6;
    ctx.beginPath();
    let x = x0;
    ctx.moveTo(x, 0);
    for (let y = 0; y <= h; y += 32) {
      x = x0 + Math.sin(y * 0.008 + i) * (6 + rand() * 10) + (rand() - 0.5) * 4;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Fine streaks.
  for (let i = 0; i < 260; i++) {
    const x0 = rand() * w;
    ctx.strokeStyle = `rgba(110, 78, 40, ${0.05 + rand() * 0.12})`;
    ctx.lineWidth = 0.6 + rand();
    ctx.beginPath();
    const y0 = rand() * h;
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + (rand() - 0.5) * 12, y0 + 60 + rand() * 200);
    ctx.stroke();
  }
  // A few small knots.
  for (let i = 0; i < 5; i++) {
    const kx = rand() * w;
    const ky = rand() * h;
    for (let r = 12; r > 0; r -= 3) {
      ctx.strokeStyle = `rgba(100, 70, 36, ${0.12 + (12 - r) * 0.012})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(kx, ky, r * 0.7, r * 1.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  return canvas;
}

/** Very subtle vertical gradient for the walls so they are not one
 * flat white-grey: warm near the top, a touch darker near the floor,
 * like light falling off. */
function makeWallCanvas(): HTMLCanvasElement {
  const w = 4;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, "#f7e6c2");
  gradient.addColorStop(0.6, "#e8dcc0");
  gradient.addColorStop(1, "#c4b28c");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
  return canvas;
}

/** Warm radial glow used as a halo sprite around the pendant globes. */
function makeGlowCanvas(): HTMLCanvasElement {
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
  gradient.addColorStop(0, "rgba(255, 214, 150, 0.85)");
  gradient.addColorStop(0.4, "rgba(255, 196, 120, 0.28)");
  gradient.addColorStop(1, "rgba(255, 196, 120, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/**
 * Photo kitchen: a 3D kitchen built to match the user's four reference
 * photos (light oak, white gold-veined marble waterfall island, clear
 * glass globe pendants, garden windows). The floor, oak and garden are
 * real textures cropped from those photos, so the room reads like the
 * photo; the marble stays swappable from the same catalogue textures.
 */
export default function PhotoKitchenViewer({
  textureUrl,
  fallbackTextureUrl,
  finish,
  loadingLabel,
  unavailableLabel,
  resetViewLabel,
  viewLabels,
  referenceImage,
  referenceAlt,
}: PhotoKitchenViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const stoneMatsRef = useRef<{
    top: THREE.MeshPhysicalMaterial;
    side: THREE.MeshPhysicalMaterial;
    wall: THREE.MeshPhysicalMaterial;
  } | null>(null);
  const stoneTexRef = useRef<{
    top: THREE.CanvasTexture;
    side: THREE.CanvasTexture;
    wall: THREE.CanvasTexture;
  } | null>(null);
  const stoneSeqRef = useRef(0);
  const maxAnisoRef = useRef(8);
  const resetAnimRef = useRef({
    active: false,
    start: 0,
    fromPosition: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toPosition: HOME_POSITION.clone(),
    toTarget: HOME_TARGET.clone(),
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
    // behind the walls into a grey void. The window view needs a wider
    // swing to the left (-0.6) to face the garden doors; the right side
    // is open (doors only, no solid wall), so the wider swing is safe.
    controls.minAzimuthAngle = -0.6;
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
    // only Ctrl/Cmd + wheel reaches the controls and zooms the scene.
    // Touch: vertical drags scroll the page (pan-y) while horizontal
    // drags still rotate and pinch still zooms.
    renderer.domElement.style.touchAction = "pan-y";
    const wheelGuard = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) return;
      event.stopImmediatePropagation();
    };
    mount.addEventListener("wheel", wheelGuard, {
      capture: true,
      passive: true,
    });

    // Reflections and ambient light come from a real daylight HDRI
    // (CC0, Poly Haven: kloppenheim_06_puresky). A generated studio
    // environment is the fallback until it loads, and stays if the
    // HDRI file is missing, so the scene never renders flat.
    const pmrem = new THREE.PMREMGenerator(renderer);
    let pmremAlive = true;
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.85;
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

    // Daylight from the garden sliding doors on the right + a cool fill
    // from the front so faces away from the doors are not muddy. Warm
    // and bright, like the photo's airy daylight.
    scene.add(new THREE.HemisphereLight(0xfff6e8, 0x9a8a76, 0.45));

    const sun = new THREE.DirectionalLight(0xffe9c4, 3.0);
    sun.position.set(4.5, 4.2, 2.0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -5.5;
    sun.shadow.camera.right = 5.5;
    sun.shadow.camera.top = 5.5;
    sun.shadow.camera.bottom = -5.5;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 16;
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.03;
    sun.target.position.set(-0.5, 0, 0.5);
    scene.add(sun, sun.target);

    const fill = new THREE.DirectionalLight(0xeaf2ff, 0.5);
    fill.position.set(-2.5, 2.8, 4.5);
    scene.add(fill);

    // Warm wash on the back wall: the sun comes from behind it, so
    // the wall only ever gets cool fill and sky light and reads
    // grey-beige no matter what colour the wall texture is.
    const wallWash = new THREE.PointLight(0xffdfae, 6, 7, 2);
    wallWash.position.set(0.5, 2.2, -1.6);
    scene.add(wallWash);

    const disposables: Array<{ dispose(): void }> = [envTexture];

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

    // Real photographed PBR surfaces (CC0, Poly Haven): a scanned oak
    // floor, oak veneer for the cabinets and walnut veneer for the
    // dining table, each with diffuse + roughness + normal maps. The
    // ARM texture carries roughness in its green channel.
    const pbrTexture = (
      url: string,
      srgb: boolean,
      repeatX: number,
      repeatY: number,
      rotate = false,
    ) => {
      const texture = new THREE.TextureLoader().load(url);
      if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(repeatX, repeatY);
      if (rotate) {
        // The veneer grain runs horizontally in the photo; cabinet
        // grain runs vertically, like the reference kitchen.
        texture.center.set(0.5, 0.5);
        texture.rotation = Math.PI / 2;
      }
      texture.anisotropy = maxAnisoRef.current;
      disposables.push(texture);
      return texture;
    };
    const PBR = "/configurateur/pbr";
    // Floor and oak are real textures cropped from the user's photos:
    // the light wood planks of the photo's floor and the light oak of
    // its cabinets. The floor crop is a short plank strip, so it
    // repeats more along Z to keep the planks a realistic width.
    const PHOTO = "/configurateur/photo-kitchen";
    const floorTex = pbrTexture(`${PHOTO}/floor.webp`, true, 2, 6);
    const floorMat = std(0xffffff, 0.85, { map: floorTex });
    // Cabinets use the painted wood canvas, not the photo oak: the
    // photo's oak carries perspective (its grain converges), and
    // stretching that crop over wide cabinet faces turns the grain
    // into visible diagonal seams. The painted grain is straight and
    // vertical, so the cabinets read clean. The floor and garden
    // still use the photo's real textures.
    const woodCanvas = makeWoodCanvas();
    const woodTex = canvasTexture(woodCanvas, 1, 1);
    const woodBump = canvasTexture(woodCanvas, 1, 1);
    const oakMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.62,
      map: woodTex,
      bumpMap: woodBump,
      bumpScale: 0.015,
    });
    disposables.push(oakMat);
    const walnutDiff = pbrTexture(
      `${PBR}/walnut_veneer_diff_1k.jpg`,
      true,
      1,
      1,
    );
    const walnutArm = pbrTexture(
      `${PBR}/walnut_veneer_arm_1k.jpg`,
      false,
      1,
      1,
    );
    const walnutNor = pbrTexture(
      `${PBR}/walnut_veneer_nor_gl_1k.jpg`,
      false,
      1,
      1,
    );
    const walnutMat = std(0xffffff, 0.8, {
      map: walnutDiff,
      roughnessMap: walnutArm,
      normalMap: walnutNor,
      normalScale: new THREE.Vector2(0.4, 0.4),
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.96,
      map: canvasTexture(makeWallCanvas(), 1, 1),
      // The cool sky HDRI washes the walls grey; turn its pull on
      // the walls down so the warm gradient actually shows.
      envMapIntensity: 0.35,
    });
    disposables.push(wallMat);
    const steel = std(0xb8bcc0, 0.32, { metalness: 0.95 });
    const steelDark = std(0x6f7478, 0.4, { metalness: 0.9 });
    const blackMetal = std(0x1c1c1e, 0.45, { metalness: 0.6 });
    const darkGlass = new THREE.MeshPhysicalMaterial({
      color: 0x17181a,
      roughness: 0.12,
      metalness: 0.4,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.5,
    });
    const frameMat = std(0x24211d, 0.55);

    // The stone: three physical materials (top / waterfall sides / wall
    // counter) sharing one enhanced slab image, each with its own repeat
    // so the veining scale stays natural on every face. Clearcoat gives
    // the polished finish its gloss; matte drops it.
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
    const stoneSide = makeStone();
    const stoneWall = makeStone();
    disposables.push(stoneTop, stoneSide, stoneWall);
    stoneMatsRef.current = { top: stoneTop, side: stoneSide, wall: stoneWall };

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

    // --- Room shell (dollhouse style: back + left walls, garden doors
    // on the right, open front). The right side has no solid wall: the
    // sliding doors are just frames + glass + a garden plane facing
    // into the room, so the camera can swing right without hitting a
    // wall (the plane is single-sided, invisible from behind).
    box(7.4, 0.1, 6.4, floorMat, 0, -0.05, 0, false);
    // Back wall (solid; the back counter and upper cabinets stand against it).
    box(7.4, 3.1, 0.1, wallMat, 0, 1.55, -3.15, false);
    // Left wall with a tall window opening (z -2.2..-1.2, y 0.9..2.5).
    box(0.1, 3.1, 1.0, wallMat, -3.65, 1.55, -2.7, false);
    box(0.1, 3.1, 4.4, wallMat, -3.65, 1.55, 1.0, false);
    box(0.1, 0.9, 1.0, wallMat, -3.65, 0.45, -1.7, false);
    box(0.1, 0.6, 1.0, wallMat, -3.65, 2.8, -1.7, false);
    // Baseboards.
    box(7.4, 0.09, 0.02, wallMat, 0, 0.045, -3.09, false);
    box(0.02, 0.09, 6.4, wallMat, -3.59, 0.045, 0, false);

    // Garden texture (cropped from the photo's own windows) shared by
    // both openings; the painted canvas is the first frame and the
    // fallback if the photo fails to load.
    const gardenMat = new THREE.MeshBasicMaterial({
      map: canvasTexture(makeGardenCanvas(), 1, 1),
    });
    disposables.push(gardenMat);
    new THREE.TextureLoader().load(
      "/configurateur/photo-kitchen/garden.webp",
      (photo) => {
        photo.colorSpace = THREE.SRGBColorSpace;
        photo.anisotropy = maxAnisoRef.current;
        gardenMat.map = photo;
        gardenMat.needsUpdate = true;
        disposables.push(photo);
      },
    );

    // Left tall window: black frame, one mullion, glass, garden behind.
    box(0.09, 0.08, 1.08, frameMat, -3.62, 0.9, -1.7, false);
    box(0.09, 0.08, 1.08, frameMat, -3.62, 2.5, -1.7, false);
    box(0.09, 1.68, 0.08, frameMat, -3.62, 1.7, -2.2, false);
    box(0.09, 1.68, 0.08, frameMat, -3.62, 1.7, -1.2, false);
    box(0.07, 1.6, 0.06, frameMat, -3.62, 1.7, -1.7, false);
    box(0.16, 0.04, 1.1, wallMat, -3.58, 0.88, -1.7, false);
    const glassLeft = new THREE.Mesh(
      new THREE.PlaneGeometry(1.0, 1.6),
      new THREE.MeshStandardMaterial({
        color: 0xeaf6f8,
        roughness: 0.05,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      }),
    );
    glassLeft.rotation.y = Math.PI / 2;
    glassLeft.position.set(-3.64, 1.7, -1.7);
    glassLeft.renderOrder = 2;
    scene.add(glassLeft);
    disposables.push(glassLeft.geometry, glassLeft.material as THREE.Material);
    const gardenLeft = new THREE.Mesh(
      new THREE.PlaneGeometry(1.0, 1.6),
      gardenMat,
    );
    gardenLeft.rotation.y = Math.PI / 2;
    gardenLeft.position.set(-3.8, 1.7, -1.7);
    scene.add(gardenLeft);
    disposables.push(gardenLeft.geometry);

    // Right sliding doors: black frames, two mullions (three panels),
    // glass, garden behind. The doors are the photo's big garden view.
    box(0.09, 0.08, 3.08, frameMat, 3.62, 2.4, 0.5, false);
    box(0.09, 0.08, 3.08, frameMat, 3.62, 0.02, 0.5, false);
    box(0.09, 2.4, 0.08, frameMat, 3.62, 1.2, -1.0, false);
    box(0.09, 2.4, 0.08, frameMat, 3.62, 1.2, 2.0, false);
    for (const z of [0.0, 1.0]) {
      box(0.07, 2.4, 0.06, frameMat, 3.62, 1.2, z, false);
    }
    const glassRight = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 2.4),
      new THREE.MeshStandardMaterial({
        color: 0xeaf6f8,
        roughness: 0.05,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
      }),
    );
    glassRight.rotation.y = -Math.PI / 2;
    glassRight.position.set(3.64, 1.2, 0.5);
    glassRight.renderOrder = 2;
    scene.add(glassRight);
    disposables.push(glassRight.geometry, glassRight.material as THREE.Material);
    const gardenRight = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 2.4),
      gardenMat,
    );
    gardenRight.rotation.y = -Math.PI / 2;
    gardenRight.position.set(3.8, 1.2, 0.5);
    scene.add(gardenRight);
    disposables.push(gardenRight.geometry);

    // --- Back counter: oak cabinets, marble top, cooktop, hood, oven tower ---
    // Base cabinets along the back wall (x -2.5..1.5).
    box(4.0, 0.84, 0.65, oakMat, -0.5, 0.44, -2.8, true, 0.01);
    box(3.94, 0.07, 0.59, std(0x8a6f52, 0.8), -0.5, 0.035, -2.8);
    // Six flat-panel doors with long black pulls, like the photo.
    for (let i = 0; i < 6; i += 1) {
      const x = -2.18 + i * 0.63;
      box(0.6, 0.68, 0.012, oakMat, x, 0.47, -2.46, false);
      box(0.3, 0.025, 0.03, blackMetal, x, 0.74, -2.44, false);
    }
    // Marble wall countertop.
    box(4.14, 0.05, 0.72, stoneWall, -0.5, 0.885, -2.8, true, 0.015);
    // Upper cabinets ONLY to the left of the hood: the hood must stand
    // free against the wall. Spanning the cabinets across the hood
    // buried the canopy inside them, so it read as a floating grey
    // slab. The light strip matches the cabinet run.
    box(1.55, 0.82, 0.36, oakMat, -1.725, 2.34, -2.94, true, 0.01);
    for (const x of [-2.2, -1.25]) {
      box(0.012, 0.66, 0.015, std(0x9a7c5c, 0.7), x, 2.34, -2.75, false);
    }
    box(
      1.55,
      0.015,
      0.3,
      new THREE.MeshBasicMaterial({ color: 0xffe2ae }),
      -1.725,
      1.925,
      -2.94,
      false,
    );

    // Cooktop + knobs + hood rising to the ceiling.
    box(0.6, 0.012, 0.56, darkGlass, -0.5, 0.916, -2.8);
    for (const dz of [-0.18, 0.18]) {
      for (const dx of [-0.14, 0.14]) {
        const ringGeometry = new THREE.TorusGeometry(0.075, 0.008, 8, 24);
        disposables.push(ringGeometry);
        const ring = new THREE.Mesh(ringGeometry, steelDark);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(-0.5 + dx, 0.924, -2.8 + dz);
        scene.add(ring);
        cylinder(0.06, 0.06, 0.008, blackMetal, -0.5 + dx, 0.924, -2.8 + dz);
      }
    }
    for (let i = 0; i < 4; i += 1) {
      const knob = cylinder(0.018, 0.018, 0.025, steel, -0.75 + i * 0.17, 0.72, -2.44);
      knob.rotation.x = Math.PI / 2;
    }
    // Flared chimney hood: a tapered canopy (wider at the bottom, like
    // the photo's steel hood) sitting ~0.8 m above the cooktop, with a
    // rectangular chimney rising to the ceiling. A flat slab + tall
    // chimney read as a floating panel; the flare and the lower height
    // anchor it over the cooktop.
    const hoodCanopyGeometry = new THREE.CylinderGeometry(0.26, 0.46, 0.28, 4, 1);
    disposables.push(hoodCanopyGeometry);
    const hoodCanopy = new THREE.Mesh(hoodCanopyGeometry, steel);
    hoodCanopy.rotation.y = Math.PI / 4;
    hoodCanopy.scale.set(1.35, 1, 0.95);
    hoodCanopy.position.set(-0.5, 1.82, -2.9);
    hoodCanopy.castShadow = true;
    hoodCanopy.receiveShadow = true;
    scene.add(hoodCanopy);
    box(0.38, 1.15, 0.38, steel, -0.5, 2.53, -2.95);

    // Tall cabinets with two built-in ovens at the right end of the run.
    box(1.5, 2.4, 0.65, oakMat, 2.65, 1.2, -2.8, true, 0.01);
    for (const y of [1.12, 1.74]) {
      box(1.1, 0.58, 0.02, steel, 2.65, y, -2.46, false);
      box(1.0, 0.52, 0.02, darkGlass, 2.65, y, -2.45);
      const handle = cylinder(0.012, 0.012, 0.9, steel, 2.65, y + 0.24, -2.43);
      handle.rotation.z = Math.PI / 2;
    }
    for (const x of [2.05, 3.25]) {
      box(0.03, 0.5, 0.025, blackMetal, x, 1.2, -2.44, false);
    }

    // Espresso machine + leaning board on the back counter. (No herb
    // pot: three green spheres read as a cartoon cactus, not a plant.)
    box(0.3, 0.34, 0.32, blackMetal, -2.0, 1.08, -2.8);
    box(0.02, 0.26, 0.24, steelDark, -2.0, 1.08, -2.63, false);
    const board = box(0.3, 0.42, 0.02, oakMat, -1.6, 1.11, -3.05);
    board.rotation.x = -0.16;

    // --- Central island with thick waterfall countertop ---
    // Long axis along X, like the photo: marble top, marble waterfall
    // sides at both ends, oak body, three stools on the front side.
    box(2.5, 0.8, 1.0, oakMat, 0, 0.42, 0.2, true, 0.015);
    box(2.44, 0.06, 0.94, std(0x6b563e, 0.85), 0, 0.03, 0.2, false);
    for (let i = 0; i < 3; i += 1) {
      box(0.78, 0.62, 0.012, oakMat, -0.8 + i * 0.8, 0.44, 0.705, false);
    }
    box(2.72, 0.08, 1.28, stoneTop, 0, 0.86, 0.2, true, 0.02);
    box(0.08, 0.86, 1.28, stoneSide, -1.32, 0.43, 0.2, true, 0.015);
    box(0.08, 0.86, 1.28, stoneSide, 1.32, 0.43, 0.2, true, 0.015);

    // Undermount black sink + gooseneck faucet with a real curve.
    box(0.62, 0.025, 0.44, darkGlass, -0.4, 0.894, 0.2);
    cylinder(0.035, 0.035, 0.006, steelDark, -0.4, 0.907, 0.2);
    cylinder(0.02, 0.025, 0.32, blackMetal, -0.4, 1.06, -0.07);
    const arcGeometry = new THREE.TorusGeometry(0.11, 0.016, 12, 32, Math.PI);
    disposables.push(arcGeometry);
    const arc = new THREE.Mesh(arcGeometry, blackMetal);
    arc.rotation.y = Math.PI / 2;
    arc.position.set(-0.4, 1.22, 0.04);
    arc.castShadow = true;
    scene.add(arc);
    cylinder(0.016, 0.016, 0.1, blackMetal, -0.4, 1.17, 0.15);

    // Fruit bowl, like the photo.
    const bowlGeometry = new THREE.SphereGeometry(0.16, 24, 12);
    disposables.push(bowlGeometry);
    const bowl = new THREE.Mesh(bowlGeometry, walnutMat);
    bowl.scale.set(1, 0.45, 1);
    bowl.position.set(0.72, 0.92, 0.45);
    bowl.castShadow = true;
    scene.add(bowl);
    const fruitColors = [0xe8912d, 0xf2c230, 0xc23b2e, 0xf2c230, 0x8fae4d];
    const fruitSizes = [0.05, 0.042, 0.048, 0.04, 0.045];
    fruitColors.forEach((color, i) => {
      const geometry = new THREE.SphereGeometry(fruitSizes[i], 12, 10);
      disposables.push(geometry);
      const fruit = new THREE.Mesh(geometry, std(color, 0.5));
      // Slightly squashed and varied, so the fruit reads as fruit
      // instead of five identical shiny balls.
      fruit.scale.y = 0.88;
      fruit.position.set(
        0.64 + (i % 3) * 0.08,
        0.96,
        0.4 + Math.floor(i / 3) * 0.09,
      );
      fruit.castShadow = true;
      scene.add(fruit);
    });

    // --- Stools along the island (light wood seat + back, thin dark
    // metal legs, like the photo) ---
    const makeStool = (x: number) => {
      box(0.44, 0.07, 0.44, oakMat, x, 0.62, 1.35, true, 0.02);
      for (const dx of [-0.18, 0.18]) {
        for (const dz of [-0.18, 0.18]) {
          cylinder(0.014, 0.014, 0.6, blackMetal, x + dx, 0.31, 1.35 + dz);
        }
      }
      for (const dx of [-0.18, 0.18]) {
        const rail = cylinder(0.011, 0.011, 0.36, blackMetal, x + dx, 0.18, 1.35);
        rail.rotation.x = Math.PI / 2;
      }
      for (const dx of [-0.17, 0.17]) {
        cylinder(0.013, 0.013, 0.42, blackMetal, x + dx, 0.85, 1.56);
      }
      const back = box(0.42, 0.4, 0.035, oakMat, x, 1.02, 1.58);
      back.rotation.x = -0.12;
    };
    makeStool(-0.85);
    makeStool(0);
    makeStool(0.85);

    // --- Globe pendants: clear glass, warm bulb, black cords ---
    // The photo's pendants are clear glass globes with a visible warm
    // bulb inside, not frosted amber. The globe is barely-there glass
    // (a more visible shell reads as a flat translucent disc) and the
    // bulb is large and bright so it reads as a bulb, not a dot.
    const globeMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.08,
      roughness: 0.05,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.2,
    });
    disposables.push(globeMat);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff2b0 });
    disposables.push(bulbMat);
    // No halo sprite: a sprite is always a flat disc facing the camera,
    // and that disc is exactly what made the pendants read as flat
    // translucent discs. The bulb itself (a solid bright sphere) plus
    // the point light carry the glow now.
    for (const x of [-0.65, 0.65]) {
      cylinder(0.03, 0.035, 0.03, blackMetal, x, 3.07, 0.2);
      cylinder(0.007, 0.007, 0.58, blackMetal, x, 2.78, 0.2);
      sphere(0.17, globeMat, x, 2.32, 0.2);
      sphere(0.1, bulbMat, x, 2.32, 0.2);
      const glow = new THREE.PointLight(0xffc98a, 4, 3.4, 2);
      glow.position.set(x, 2.3, 0.2);
      scene.add(glow);
    }

    // --- Dining table + chairs on the left side, like the photo ---
    box(1.55, 0.05, 0.95, walnutMat, -2.2, 0.735, 1.6, true, 0.02);
    for (const dx of [-0.68, 0.68]) {
      for (const dz of [-0.38, 0.38]) {
        box(0.07, 0.71, 0.07, walnutMat, -2.2 + dx, 0.355, 1.6 + dz);
      }
    }
    const makeChair = (x: number, z: number, facing: number) => {
      const group = new THREE.Group();
      const seatGeometry = new THREE.BoxGeometry(0.44, 0.05, 0.44);
      const backGeometry = new THREE.BoxGeometry(0.44, 0.48, 0.045);
      const legGeometry = new THREE.CylinderGeometry(0.018, 0.018, 0.44, 10);
      disposables.push(seatGeometry, backGeometry, legGeometry);
      const seat = new THREE.Mesh(seatGeometry, oakMat);
      seat.position.y = 0.45;
      seat.castShadow = true;
      group.add(seat);
      const back = new THREE.Mesh(backGeometry, oakMat);
      back.position.set(0, 0.72, -0.2 * facing);
      back.rotation.x = -0.08 * facing;
      back.castShadow = true;
      group.add(back);
      for (const dx of [-0.18, 0.18]) {
        for (const dz of [-0.18, 0.18]) {
          const leg = new THREE.Mesh(legGeometry, blackMetal);
          leg.position.set(dx, 0.22, dz);
          leg.castShadow = true;
          group.add(leg);
        }
      }
      group.position.set(x, 0, z);
      group.rotation.y = facing > 0 ? Math.PI : 0;
      scene.add(group);
    };
    makeChair(-2.55, 2.2, 1);
    makeChair(-1.85, 2.2, 1);
    makeChair(-2.55, 1.0, -1);
    makeChair(-1.85, 1.0, -1);
    // An orange on the table, like the photo's pumpkin.
    sphere(0.07, std(0xe8912d, 0.6), -2.2, 0.82, 1.6);

    // Grounding contact shadows under the island, table and back run.
    contactShadow(3.6, 2.0, 0, 0.2);
    contactShadow(2.3, 1.7, -2.2, 1.6);
    contactShadow(5.0, 1.4, 0.5, -2.8);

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
  // a square canvas, then mapped per surface with repeats that keep the
  // veining at a natural scale instead of stretching it.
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
          const build = (
            existing: THREE.CanvasTexture | undefined,
            repeatX: number,
            repeatY: number,
          ) => {
            const texture = existing ?? new THREE.CanvasTexture(canvas);
            texture.image = canvas;
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.wrapS = THREE.RepeatWrapping;
            texture.wrapT = THREE.RepeatWrapping;
            texture.repeat.set(repeatX, repeatY);
            texture.anisotropy = maxAnisoRef.current;
            texture.needsUpdate = true;
            return texture;
          };
          const top = build(prev?.top, 1.7, 0.8);
          const side = build(prev?.side, 0.8, 0.6);
          const wall = build(prev?.wall, 0.5, 2.0);
          stoneTexRef.current = { top, side, wall };
          mats.top.map = top;
          mats.top.bumpMap = top;
          mats.top.needsUpdate = true;
          mats.side.map = side;
          mats.side.bumpMap = side;
          mats.side.needsUpdate = true;
          mats.wall.map = wall;
          mats.wall.bumpMap = wall;
          mats.wall.needsUpdate = true;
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
  // honed and flat. The polished reflection is cut hard here: the
  // earlier restrained values (envMapIntensity 0.6, clearcoat 0.5) were
  // NOT enough — the exposed island top still read pale blue-grey in
  // Noir Aziza while the shaded wall countertop stayed black. A dark
  // polished stone under a bright sky HDRI will always lift on a
  // horizontal surface, so the sky reflection is nearly removed and
  // the gloss is kept only as a soft sheen; correct marble colour
  // matters more than a mirror shine in a configurator.
  useEffect(() => {
    const mats = stoneMatsRef.current;
    if (!mats) return;
    const polished = finish === "lustre";
    for (const material of Object.values(mats)) {
      material.roughness = polished ? 0.25 : 0.55;
      material.clearcoat = polished ? 0.3 : 0.05;
      material.clearcoatRoughness = polished ? 0.3 : 0.5;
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
              { key: "island", label: viewLabels.island },
              { key: "worktop", label: viewLabels.worktop },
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
          {/* Reset sits with the view buttons at the top: at the bottom
              of the viewer it fell below the fold (the one-screen layout
              is a few pixels taller than the viewport once the kitchen
              switcher is added), so clicking it scrolled the page down
              and the user saw only the bottom of the scene instead of
              the wide overview. */}
          <button
            type="button"
            onClick={resetView}
            className="rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-brand-dark shadow-md backdrop-blur-sm transition hover:bg-white"
          >
            {resetViewLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}
