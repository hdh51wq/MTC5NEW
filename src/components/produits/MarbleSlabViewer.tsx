"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useTranslations } from "next-intl";

type MarbleSlabViewerProps = {
  /** The product's catalogue photo (product.images[0]). */
  image: string;
  name: string;
  /** Slab thickness in cm (1.2 / 2.0 / 3.0); 2.0 is the baseline geometry. */
  thicknessCm?: number;
};

type StoneMaps = {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  /** White-stone brightness factor (0 dark → 1 bright white). */
  factor: number;
  /** Average colour of the stone, for the slab sides. */
  avgColor: THREE.Color;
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

function smoothstep01(x: number): number {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

/** Draw the photo to a canvas, scaled so the longest side is maxSide. */
function drawImageToCanvas(
  image: HTMLImageElement,
  maxSide: number,
): HTMLCanvasElement {
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const w = Math.max(1, Math.round(image.width * scale));
  const h = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) ctx.drawImage(image, 0, 0, w, h);
  return canvas;
}

/**
 * Builds the colour, bump and roughness maps for one stone from its
 * catalogue photo, plus the white-stone brightness factor and the
 * average colour (for the slab sides). Same approach as the oval
 * table 3D viewer: bright white stones are darkened slightly and
 * given a contrast boost so the veins read instead of washing out.
 * All maps come from the SAME single canvas so they line up.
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
  // the white base instead of washing out.
  const darken = 1 - 0.08 * factor;
  const contrast = 1 + 0.35 * factor;
  const meanDark = avgLum * 255 * darken;
  for (let i = 0; i < count; i += 1) {
    for (let c = 0; c < 3; c += 1) {
      const idx = i * 4 + c;
      const value = meanDark + (data[idx] * darken - meanDark) * contrast;
      data[idx] = Math.min(255, Math.max(0, value));
    }
    lum[i] =
      (0.2126 * data[i * 4] +
        0.7152 * data[i * 4 + 1] +
        0.0722 * data[i * 4 + 2]) /
      255;
  }
  ctx.putImageData(imageData, 0, 0);

  // Average colour (for the slab sides): draw the processed canvas
  // down to a single pixel.
  const avgCanvas = document.createElement("canvas");
  avgCanvas.width = 1;
  avgCanvas.height = 1;
  const avgCtx = avgCanvas.getContext("2d");
  let avgColor = new THREE.Color(0x8a8378);
  if (avgCtx) {
    avgCtx.drawImage(canvas, 0, 0, 1, 1);
    const px = avgCtx.getImageData(0, 0, 1, 1).data;
    avgColor = new THREE.Color(px[0] / 255, px[1] / 255, px[2] / 255);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.repeat.set(1, 1);
  map.anisotropy = maxAniso;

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

  return { map, bumpMap, roughnessMap, factor, avgColor };
}

/**
 * A 3D marble slab for one catalogue stone: the stone's photo on the
 * top face, the stone's average colour on the sides, drag to rotate.
 * Mounted only while the product card is expanded and the 3D view is
 * selected, so at most one WebGL context ever exists; it is fully
 * disposed on unmount.
 */
export default function MarbleSlabViewer({
  image,
  name,
  thicknessCm = 2.0,
}: MarbleSlabViewerProps) {
  const t = useTranslations("products");
  const mountRef = useRef<HTMLDivElement>(null);
  const slabRef = useRef<THREE.Mesh | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [supported] = useState(webglSupported);
  const [showHint, setShowHint] = useState(false);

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
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const scene = new THREE.Scene();
    // Exact beige requested for the 3D section (user 2026-12-12).
    scene.background = new THREE.Color(0xeae3d3);

    const camera = new THREE.PerspectiveCamera(
      38,
      mount.clientWidth / Math.max(mount.clientHeight, 1),
      0.1,
      100,
    );
    camera.position.set(0.9, 1.9, 3.3);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.05, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.1;
    controls.minDistance = 1.6;
    controls.maxDistance = 7;
    controls.maxPolarAngle = (85 * Math.PI) / 180;

    // The canvas must not trap page scrolling: plain wheel scrolls
    // the page, only Ctrl/Cmd + wheel zooms. Touch: vertical drags
    // scroll the page while drags still rotate.
    renderer.domElement.style.touchAction = "pan-y";
    const wheelGuard = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) return;
      event.stopImmediatePropagation();
    };
    mount.addEventListener("wheel", wheelGuard, {
      capture: true,
      passive: true,
    });

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0xffffff, 0x55504a, 0.35));

    const key = new THREE.DirectionalLight(0xffffff, 0.7);
    key.position.set(3, 5, 2.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -3;
    key.shadow.camera.right = 3;
    key.shadow.camera.top = 3;
    key.shadow.camera.bottom = -3;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 20;
    key.shadow.bias = -0.0005;
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xffffff, 0.18);
    fill.position.set(-3, 2, -2.5);
    scene.add(fill);

    const disposables: Array<{ dispose(): void }> = [envTexture];

    // Ground: only the shadow shows, plus a thin ring like the
    // reference ball photo.
    const groundGeometry = new THREE.CircleGeometry(3, 48);
    const groundMaterial = new THREE.ShadowMaterial({ opacity: 0.3 });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = true;
    scene.add(ground);
    disposables.push(groundGeometry, groundMaterial);

    const ringGeometry = new THREE.RingGeometry(1.75, 1.78, 96);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0x555555,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.001;
    scene.add(ring);
    disposables.push(ringGeometry, ringMaterial);

    // The slab: 2.3 x 0.16 x 1.5. Top face (+y) gets the stone,
    // the sides get the stone's average colour.
    const topMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xe8e4dc,
      roughness: 0.55,
      metalness: 0,
      clearcoat: 0,
      clearcoatRoughness: 0.5,
      envMapIntensity: 0.6,
      bumpScale: 0.02,
    });
    const sideMaterial = new THREE.MeshStandardMaterial({
      color: 0x8a8378,
      roughness: 0.45,
      metalness: 0,
    });
    disposables.push(topMaterial, sideMaterial);

    const slabGeometry = new THREE.BoxGeometry(2.3, 0.16, 1.5);
    disposables.push(slabGeometry);
    // Box face order: +x, -x, +y, -y, +z, -z — index 2 is the top.
    const slab = new THREE.Mesh(slabGeometry, [
      sideMaterial,
      sideMaterial,
      topMaterial,
      sideMaterial,
      sideMaterial,
      sideMaterial,
    ]);
    slab.position.y = 0.08;
    slab.rotation.y = -0.35;
    slab.castShadow = true;
    slab.receiveShadow = true;
    scene.add(slab);
    slabRef.current = slab;

    let maps: StoneMaps | null = null;
    let seq = 0;
    const applyMaps = (m: StoneMaps | null) => {
      maps = m;
      if (!m) {
        topMaterial.map = null;
        topMaterial.bumpMap = null;
        topMaterial.roughnessMap = null;
        topMaterial.color.set(0xe8e4dc);
        topMaterial.roughness = 0.55;
        topMaterial.clearcoat = 0;
        topMaterial.clearcoatRoughness = 0.5;
        topMaterial.envMapIntensity = 0.6;
        sideMaterial.color.set(0x8a8378);
      } else {
        topMaterial.map = m.map;
        topMaterial.bumpMap = m.bumpMap;
        topMaterial.bumpScale = 0.02;
        topMaterial.roughnessMap = m.roughnessMap;
        topMaterial.roughness = 1;
        topMaterial.color.set(0xffffff);
        // White stones reflect far less (the brightness factor);
        // dark stones keep the full gloss.
        topMaterial.envMapIntensity = 1.0 - 0.85 * m.factor;
        topMaterial.clearcoat = 0.4 * (1 - m.factor);
        topMaterial.clearcoatRoughness = 0.25;
        sideMaterial.color.copy(m.avgColor).multiplyScalar(0.82);
      }
      topMaterial.needsUpdate = true;
      sideMaterial.needsUpdate = true;
    };

    const loadSeq = ++seq;
    new THREE.ImageLoader().load(
      image,
      (img) => {
        if (loadSeq !== seq) return;
        try {
          const m = buildStoneMaps(img, maxAniso);
          maps = m;
          disposables.push(m.map, m.bumpMap, m.roughnessMap);
          applyMaps(m);
        } catch {
          applyMaps(null);
        }
      },
      undefined,
      () => {
        if (loadSeq !== seq) return;
        applyMaps(null);
      },
    );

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
    resize();

    let frameId = 0;
    let firstFrame = true;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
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
      slabRef.current = null;
      mount.removeEventListener("wheel", wheelGuard, { capture: true });
      controls.dispose();
      if (maps) {
        maps.map.dispose();
        maps.bumpMap.dispose();
        maps.roughnessMap.dispose();
      }
      for (const item of disposables) item.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
    // Built once per mount; the parent remounts on every open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supported]);

  // Thickness (2026-12-08): the product page's thickness buttons
  // scale the slab's depth — 2.0 cm is the baseline 0.16 geometry.
  useEffect(() => {
    const slab = slabRef.current;
    if (!slab) return;
    const scale = thicknessCm / 2;
    slab.scale.y = scale;
    slab.position.y = 0.08 * scale;
  }, [thicknessCm]);

  // Drag hint: each time the 3D view opens, "Glisser pour tourner"
  // fades in at the centre, then fades out after a few seconds.
  useEffect(() => {
    if (!ready) return;
    setShowHint(true);
    const timer = window.setTimeout(() => setShowHint(false), 3200);
    return () => window.clearTimeout(timer);
  }, [ready]);

  // No WebGL, or the renderer failed: fall back to the photo.
  if (!supported || failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt={name}
        className="h-full w-full object-cover"
      />
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#eae3d3]">
      <div ref={mountRef} className="absolute inset-0" />
      {showHint && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-10 -translate-y-1/2 text-center">
          <span className="rounded-full bg-black/55 px-4 py-1.5 text-xs font-semibold tracking-wide text-white">
            {t("dragToRotate")}
          </span>
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-2 z-10 text-center text-[11px] tracking-wide text-white/60">
        {t("dragToRotate")}
      </div>
    </div>
  );
}
