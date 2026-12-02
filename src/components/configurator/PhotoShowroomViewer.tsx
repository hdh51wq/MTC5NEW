"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type PhotoShowroomFinish = "lustre" | "ponceMat";

type PhotoShowroomViewerProps = {
  textureUrl: string;
  fallbackTextureUrl: string;
  finish: PhotoShowroomFinish;
  loadingLabel: string;
  unavailableLabel: string;
  referenceImage: string;
  referenceAlt: string;
};

// ---------------------------------------------------------------------------
// Photographic showroom — SEGMENTATION PROTOTYPE (2026-11-08).
// The user asked to remove the floating 3D marble and focus exclusively
// on detecting the marble countertop in the photograph. The 3D island is
// therefore HIDDEN and the camera is FIXED (no movement yet). The work
// now is the countertop segmentation: its exact boundaries, corners and
// visible edges, as a precise mask/polygon in the photo's own
// perspective, so the original countertop material can be replaced.
// The segmentation polygon below is the source of truth; the debug
// overlay in PhotoShowroom.tsx draws it over the photo.
// ---------------------------------------------------------------------------

// Reference photo size (public/configurateur/photo-kitchen/
// high-angle-reference.webp, 1193x896 — a Gemini kitchen photo, high
// angle looking down at the island, sent by the user 2026-11-08).
// All segmentation coordinates are measured in these pixels; the
// mapping to the viewer accounts for object-fit: cover.
export const PHOTO_W = 1193;
export const PHOTO_H = 896;

// Countertop segmentation polygon (clockwise from the front-left corner
// nearest the camera). METHOD: manual polygon, refined against two
// automatic attempts that were investigated and rejected for this
// prototype — (a) a bright + low-saturation threshold with morphology
// merged the island top with the wall/floor into one blob, and (b)
// GrabCut (rectangle init) gave a noisy 47-point contour (IoU 0.679 vs
// this polygon) that dipped around the sink and gold veins and missed
// the back edge. The manual polygon is clean and the user accepts
// manual correction for this first prototype. CORRECTED 2026-11-08
// after the debug-overlay test: the first polygon was shifted ~30 px
// upward (front edge left a ~20 px marble band uncovered, back edge
// overflowed ~35-40 px onto the floor behind the island and covered a
// floor vent grille, right edge inset ~15-20 px). Front edge moved down
// to y=665, back edge to y=520, right corners widened to x=915/840.
// CORRECTED AGAIN 2026-11-08 after the second debug test: that moved
// the back edge ~10 px (screen) too far down (a band of marble stayed
// uncovered and the sink was cut by the line) and both sides were still
// inset ~7-13 px. Back edge raised to y=510, sides widened (A x=260,
// B x=922, C x=855, D x=290). Front edge y=665 confirmed exact.
// CORRECTED A THIRD TIME 2026-11-08 after the third debug test (pixel
// measurements along y=730/760/790/820): the widening had overshot —
// the right edge overflowed ~22-27 px (screen) onto the floor/table and
// the left front overflowed ~16 px, while the back edge was still ~7 px
// (screen) too low. Back edge raised to y=502, right edge tightened
// ~30 px west (B x=892, C x=825), A moved east ~20 px (x=280, D stays
// x=290). Front edge y=665 still exact. FOURTH CORRECTION 2026-11-08
// (pixel-level test): front, right and left edges now exact within
// 0-2 px (screen); only the back edge still left a ~2 px uncovered
// marble band. Back edge raised 4 px to y=498.
// It excludes the sink and the fruit bowl (objects on/in the
// The definitive countertop isolation, captured by the user in the
// manual polygon editor and sent 2026-11-08 18:21 CET. Do NOT
// re-estimate or second-guess these points — they are the user's own
// placement. The countertop is the island slab; the holes are the
// sink (hole 1), the fruit bowl (hole 2) and the stove (hole 3, which
// sits inside the wall-countertop zone, not the island). The zone is
// the wall countertop behind the stove. Also saved as
// public/configurateur/photo-kitchen/countertop-polygon.json and as a
// binary mask in countertop-mask.png (mask = countertop + zone,
// minus all holes).
export const COUNTERTOP_POLYGON: Array<[number, number]> = [
  [272, 666], // front-left (near)
  [893, 667], // front-right
  [825, 498], // back-right
  [342, 502], // back-left
];

// Holes cut out of the marble (objects on/in the surfaces). Each is
// [id, points]; the id is stable so a zone/hole keeps its name when
// another is deleted.
export const COUNTERTOP_HOLES: Array<{
  id: number;
  points: Array<[number, number]>;
}> = [
  {
    id: 1,
    points: [
      [384, 573],
      [448, 574],
      [454, 535],
      [378, 539],
    ], // sink, in the island countertop
  },
  {
    id: 2,
    points: [
      [557, 547],
      [619, 569],
      [718, 540],
      [709, 501],
      [561, 504],
    ], // fruit bowl, in the island countertop
  },
  {
    id: 3,
    points: [
      [694, 423],
      [671, 373],
      [534, 374],
      [527, 426],
    ], // stove, inside the wall-countertop zone
  },
];

// Independent marble surfaces at a different place in the photo.
export const COUNTERTOP_ZONES: Array<{
  id: number;
  points: Array<[number, number]>;
}> = [
  {
    id: 1,
    points: [
      [331, 421],
      [847, 421],
      [823, 364],
      [345, 368],
    ], // Zone 2: the wall countertop behind the stove
  },
];

// Island top corners (same polygon; kept for the hidden 3D island).
const TOP_CORNERS: Array<[number, number]> = COUNTERTOP_POLYGON;

// NOTE (2026-11-08): there is NO long-front marble waterfall on this
// photo. The island's long front below the slab is LIGHT OAK with three
// stools in front of it; only the two short ends are marble waterfalls.
// An earlier version built a marble FALL panel across the front — it
// painted marble over the oak front and the stool backs, which is
// exactly the photograph/3D mismatch the user rejects. So the front
// stays the photograph's oak, and only the two end waterfalls are 3D.

// Short-end waterfall bottom corners (floor level). The island's short
// left end (TOP_CORNERS[0] -> TOP_CORNERS[3]) is the clearly visible
// white marble waterfall in the photograph; without it a band of
// photographed marble sticks out on the left of the front panel.
const FALL2_BOTTOM: Array<[number, number]> = [
  [270, 860], // under the front-left top corner
  [300, 780], // under the back-left top corner
];

// Right short-end waterfall bottom corners (floor level). The island's
// short RIGHT end (TOP_CORNERS[1] -> TOP_CORNERS[2]) is a thin oblique
// pale marble strip in the photograph (x~865-890, y=670-750, to floor
// ~y=780); without it a band of photographed marble sticks out on the
// right of the 3D top. Same marble, same material, switches with it.
const FALL3_BOTTOM: Array<[number, number]> = [
  [880, 780], // under the front-right top corner
  [810, 700], // under the back-right top corner
];

const TOP_Y = 0.9; // countertop height (m)
const FLOOR_Y = 0; // floor level (m)
const TOP_THICKNESS = 0.06; // countertop slab thickness (m) — thick
// enough that the 3D slab's edge covers the photographed slab edge
// (a white marble band visible just under the top in the photo).
const FALL_THICKNESS = 0.02; // waterfall panel thickness (m)
// Texture scale: one tile of the slab photo covers this many metres, so
// the veins read at a realistic size on the island.
const TEXTURE_METRES = 1.5;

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

// Build a prism from 4 coplanar corners extruded along `dir` by
// `thickness`. UVs are planar (real-world metres / TEXTURE_METRES) so the
// marble veins keep a consistent scale on every face.
function buildPrism(
  corners: THREE.Vector3[],
  dir: THREE.Vector3,
  thickness: number,
): THREE.BufferGeometry {
  const top = corners;
  const bottom = corners.map((p) =>
    p.clone().addScaledVector(dir, thickness),
  );
  // Orthonormal axes in the quad plane for planar UVs.
  const uAxis = top[1].clone().sub(top[0]).normalize();
  const normal = new THREE.Vector3()
    .crossVectors(
      top[1].clone().sub(top[0]),
      top[3].clone().sub(top[0]),
    )
    .normalize();
  const vAxis = new THREE.Vector3()
    .crossVectors(normal, uAxis)
    .normalize();
  const origin = top[0];
  const uv = (p: THREE.Vector3): [number, number] => [
    p.clone().sub(origin).dot(uAxis) / TEXTURE_METRES,
    p.clone().sub(origin).dot(vAxis) / TEXTURE_METRES,
  ];

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const pushVertex = (p: THREE.Vector3) => {
    positions.push(p.x, p.y, p.z);
    const [u, v] = uv(p);
    uvs.push(u, v);
    return positions.length / 3 - 1;
  };
  // Top face.
  {
    const idx = top.map((p) => pushVertex(p));
    indices.push(idx[0], idx[1], idx[2], idx[0], idx[2], idx[3]);
  }
  // Bottom face (reversed winding).
  {
    const idx = bottom.map((p) => pushVertex(p));
    indices.push(idx[0], idx[2], idx[1], idx[0], idx[3], idx[2]);
  }
  // Four side faces.
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const a = pushVertex(top[i]);
    const b = pushVertex(top[j]);
    const c = pushVertex(bottom[j]);
    const d = pushVertex(bottom[i]);
    indices.push(a, b, c, a, c, d);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export default function PhotoShowroomViewer({
  textureUrl,
  fallbackTextureUrl,
  finish,
  loadingLabel,
  unavailableLabel,
  referenceImage,
  referenceAlt,
}: PhotoShowroomViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [supported, setSupported] = useState(true);
  const stoneMatsRef = useRef<{
    top: THREE.MeshPhysicalMaterial;
    fall: THREE.MeshPhysicalMaterial;
  } | null>(null);
  const stoneSeqRef = useRef(0);
  const stoneTexRef = useRef<THREE.CanvasTexture | undefined>(undefined);
  const maxAnisoRef = useRef(8);

  useEffect(() => {
    if (!webglSupported()) {
      setSupported(false);
      return;
    }
    const mount = mountRef.current;
    if (!mount) return;
    const disposables: Array<{ dispose(): void }> = [];

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    maxAnisoRef.current = Math.min(
      8,
      renderer.capabilities.getMaxAnisotropy(),
    );
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = null;

    // Fixed camera. The FOV is a starting estimate for the photo's lens;
    // the island is aligned to the photo by construction (unproject), so
    // the FOV only affects whether the 3D island is a plausible
    // rectangle, not whether it lines up.
    const camera = new THREE.PerspectiveCamera(
      50,
      mount.clientWidth / Math.max(mount.clientHeight, 1),
      0.1,
      60,
    );
    // Camera pose matched to the photograph. This is a HIGH-ANGLE
    // view looking down at the island (~32°): the island top is seen
    // from above, so the top face reads as a real surface instead of
    // an edge-on blade, and the rays to it point steeply down so the
    // island lands at a plausible distance (~3-4 m). The island centre
    // is also the orbit target, so dragging never snaps the view.
    const ORBIT_TARGET = new THREE.Vector3(0, 0.9, -1.0);
    camera.position.set(0, 2.8, 2.0);
    camera.lookAt(ORBIT_TARGET);
    camera.updateMatrixWorld(true);

    // Limited camera movement: a single photograph has no depth, so a
    // full orbit would slide the 3D island off the photographed island.
    // DISABLED for the segmentation prototype (2026-11-08): the user
    // asked for no camera movement yet — the photo is static while we
    // detect the countertop. The controls stay configured for later.
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enabled = false;
    controls.target.copy(ORBIT_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.35;
    controls.zoomSpeed = 0.6;
    controls.enablePan = false;
    controls.minDistance = 3.27;
    controls.maxDistance = 3.83;
    controls.minPolarAngle = 0.947;
    controls.maxPolarAngle = 1.067;
    controls.minAzimuthAngle = -0.08;
    controls.maxAzimuthAngle = 0.08;

    // The canvas must not trap page scrolling. Plain wheel scrolls the
    // page; only Ctrl/Cmd + wheel reaches the controls and zooms.
    renderer.domElement.style.touchAction = "pan-y";
    const wheelGuard = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) return;
      event.stopImmediatePropagation();
    };
    mount.addEventListener("wheel", wheelGuard, {
      capture: true,
      passive: true,
    });

    // The stone: one physical material shared by the top and the
    // waterfall, so a marble switch changes the whole island coherently.
    // DoubleSide: the prism faces are built from photo corners, and a
    // flipped winding would otherwise cull the top face entirely,
    // leaving only its thin edge visible (a "floating grey blade").
    // Three.js flips the normal for back faces, so DoubleSide also
    // keeps the lighting correct.
    const makeStone = () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xf2efe9,
        roughness: 0.1,
        metalness: 0,
        clearcoat: 0.7,
        clearcoatRoughness: 0.1,
        envMapIntensity: 0.8,
        bumpScale: 0.012,
        side: THREE.DoubleSide,
      });
    const stoneTop = makeStone();
    const stoneFall = makeStone();
    disposables.push(stoneTop, stoneFall);
    stoneMatsRef.current = { top: stoneTop, fall: stoneFall };

    // Photo pixel -> NDC, accounting for object-fit: cover on the <img>.
    const photoToNDC = (px: number, py: number): [number, number] => {
      const vw = mount.clientWidth;
      const vh = mount.clientHeight;
      const photoAspect = PHOTO_W / PHOTO_H;
      const viewAspect = vw / vh;
      let scale: number;
      let offX = 0;
      let offY = 0;
      if (viewAspect > photoAspect) {
        scale = vw / PHOTO_W;
        offY = (PHOTO_H * scale - vh) / 2;
      } else {
        scale = vh / PHOTO_H;
        offX = (PHOTO_W * scale - vw) / 2;
      }
      const vx = px * scale - offX;
      const vy = py * scale - offY;
      return [(vx / vw) * 2 - 1, 1 - (vy / vh) * 2];
    };

    // Unproject a photo corner to the 3D point where its ray meets a
    // horizontal plane. Because the same camera renders the scene, the
    // point projects back to exactly the photo pixel it came from —
    // the alignment is exact by construction.
    const cornerOnPlane = (
      px: number,
      py: number,
      planeY: number,
    ): THREE.Vector3 => {
      const [nx, ny] = photoToNDC(px, py);
      const v = new THREE.Vector3(nx, ny, 0.5).unproject(camera);
      const dir = v.sub(camera.position).normalize();
      const t = (planeY - camera.position.y) / dir.y;
      return camera.position.clone().add(dir.multiplyScalar(t));
    };

    // The island group is rebuilt on resize (the cover mapping changes,
    // so the 3D points must be recomputed for the new size).
    const islandGroup = new THREE.Group();
    scene.add(islandGroup);
    let islandGeometries: THREE.BufferGeometry[] = [];

    const buildIsland = () => {
      for (const g of islandGeometries) g.dispose();
      islandGeometries = [];
      islandGroup.clear();

      const topPts = TOP_CORNERS.map(([x, y]) =>
        cornerOnPlane(x, y, TOP_Y),
      );
      // NO long-front waterfall panel here: on this photo the island's
      // long front below the slab is light oak with three stools in
      // front, not marble (see the note above TOP_CORNERS). Only the
      // two short ends get marble waterfalls below.

      // Top slab: extrude the top quad straight down.
      const topGeo = buildPrism(
        topPts,
        new THREE.Vector3(0, -1, 0),
        TOP_THICKNESS,
      );
      islandGeometries.push(topGeo);
      const topMesh = new THREE.Mesh(topGeo, stoneTop);
      topMesh.castShadow = true;
      topMesh.receiveShadow = true;
      // (No front waterfall: the front is the photograph's oak, not
      // marble — see the note above TOP_CORNERS.)
      islandGroup.add(topMesh);

      // Waterfall panel builder: extrude along the panel normal
      // (outward from the island). The normal is the quad's plane
      // normal, pointing away from the island body.
      const buildFall = (fallPts: THREE.Vector3[]) => {
        const fallNormal = new THREE.Vector3()
          .crossVectors(
            fallPts[1].clone().sub(fallPts[0]),
            fallPts[3].clone().sub(fallPts[0]),
          )
          .normalize();
        // Make sure the normal points away from the island centre.
        const islandCentre = topPts[0]
          .clone()
          .add(topPts[2])
          .multiplyScalar(0.5);
        if (fallNormal.dot(islandCentre.clone().sub(fallPts[0])) > 0) {
          fallNormal.negate();
        }
        const fallGeo = buildPrism(fallPts, fallNormal, FALL_THICKNESS);
        islandGeometries.push(fallGeo);
        const fallMesh = new THREE.Mesh(fallGeo, stoneFall);
        fallMesh.castShadow = true;
        fallMesh.receiveShadow = true;
        islandGroup.add(fallMesh);
      };

      // Short-end waterfall (left end, T1 -> T4): the same marble, so
      // it shares the waterfall material and switches with it.
      const fall2Top = [topPts[0], topPts[3]];
      const fall2Bottom = FALL2_BOTTOM.map(([x, y]) =>
        cornerOnPlane(x, y, FLOOR_Y),
      );
      const fall2Pts = [
        fall2Top[0],
        fall2Top[1],
        fall2Bottom[1],
        fall2Bottom[0],
      ];
      buildFall(fall2Pts);

      // Short-end waterfall (right end, T2 -> T3): the same marble, so
      // it shares the waterfall material and switches with it. Added
      // after the 2026-11-08 test found a band of photographed marble
      // sticking out on the right of the 3D top.
      const fall3Top = [topPts[1], topPts[2]];
      const fall3Bottom = FALL3_BOTTOM.map(([x, y]) =>
        cornerOnPlane(x, y, FLOOR_Y),
      );
      const fall3Pts = [
        fall3Top[0],
        fall3Top[1],
        fall3Bottom[1],
        fall3Bottom[0],
      ];
      buildFall(fall3Pts);
    };
    buildIsland();

    // The 3D island is HIDDEN (2026-11-08): the user asked to remove
    // the floating marble and focus exclusively on detecting the
    // countertop in the photograph. The island geometry is still built
    // (so the code stays intact for later), but it is not shown.
    islandGroup.visible = false;

    // Contact shadow: a transparent shadow-catcher just under the
    // countertop, so the slab reads as sitting on the island base
    // instead of floating above the photograph.
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4, 3),
      new THREE.ShadowMaterial({ opacity: 0.35 }),
    );
    disposables.push(
      shadowPlane.geometry,
      shadowPlane.material as THREE.Material,
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, TOP_Y - 0.045, -1.2);
    shadowPlane.receiveShadow = true;
    // Hidden with the island (no marble to cast a shadow).
    shadowPlane.visible = false;
    scene.add(shadowPlane);

    // Reflections come from the photograph itself: the photo is used as
    // the environment map, so the marble reflects the actual kitchen
    // (warm wood, bright windows, garden) instead of a generic sky.
    // A generated studio environment is the fallback until it loads.
    const pmrem = new THREE.PMREMGenerator(renderer);
    let pmremAlive = true;
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.7;
    new THREE.TextureLoader().load(
      referenceImage,
      (texture) => {
        if (!pmremAlive) return;
        texture.mapping = THREE.EquirectangularReflectionMapping;
        texture.colorSpace = THREE.SRGBColorSpace;
        const photoEnv = pmrem.fromEquirectangular(texture).texture;
        scene.environment = photoEnv;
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
        disposables.push(photoEnv);
      },
      undefined,
      () => {
        // Keep the RoomEnvironment fallback if the photo fails as an env.
      },
    );

    // Light matched to the photograph: warm daylight from the garden
    // windows on the right, plus a soft ambient so the marble is never
    // flat black in shadow.
    const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
    sun.position.set(4, 5, 2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -4;
    sun.shadow.camera.right = 4;
    sun.shadow.camera.top = 4;
    sun.shadow.camera.bottom = -4;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 20;
    sun.shadow.bias = -0.0005;
    scene.add(sun);
    const hemi = new THREE.HemisphereLight(0xfff6e8, 0x8a7a68, 0.5);
    scene.add(hemi);

    const resize = () => {
      const w = mount.clientWidth;
      const h = Math.max(mount.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      // The cover mapping changed, so the island must be rebuilt for
      // the new size or it will drift off the photographed island.
      camera.updateMatrixWorld(true);
      buildIsland();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();
    setReady(true);

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      mount.removeEventListener("wheel", wheelGuard, { capture: true });
      controls.dispose();
      mount.removeChild(renderer.domElement);
      for (const d of disposables) d.dispose();
      for (const g of islandGeometries) g.dispose();
      renderer.dispose();
    };
  }, [referenceImage]);

  // Marble texture loading: the same pipeline as the procedural kitchen
  // (contrast-enhanced catalogue texture, drawn onto a 1024 canvas and
  // reused for the top and the waterfall so the veining is continuous).
  useEffect(() => {
    const mats = stoneMatsRef.current;
    if (!mats) return;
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
          const texture = prev ?? new THREE.CanvasTexture(canvas);
          texture.image = canvas;
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.wrapS = THREE.RepeatWrapping;
          texture.wrapT = THREE.RepeatWrapping;
          texture.anisotropy = maxAnisoRef.current;
          texture.needsUpdate = true;
          stoneTexRef.current = texture;
          for (const mat of [mats.top, mats.fall]) {
            mat.map = texture;
            mat.bumpMap = texture;
            mat.needsUpdate = true;
          }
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
  }, [textureUrl, fallbackTextureUrl]);

  // Finish preview: polished is glossy with a clearcoat shine, matte is
  // honed and flat. The reflection here is the photograph itself (warm
  // kitchen, not a blue sky), so a polished dark marble reads dark with
  // warm window reflections instead of washing out to pale blue.
  useEffect(() => {
    const mats = stoneMatsRef.current;
    if (!mats) return;
    const polished = finish === "lustre";
    for (const material of Object.values(mats)) {
      material.roughness = polished ? 0.1 : 0.55;
      material.clearcoat = polished ? 0.7 : 0.05;
      material.clearcoatRoughness = polished ? 0.1 : 0.5;
      material.envMapIntensity = polished ? 0.8 : 0.5;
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
      {/* The photograph is the environment: it fills the viewer behind
          the transparent canvas. object-fit: cover matches the mapping
          used to align the 3D island. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={referenceImage}
        alt={referenceAlt}
        className="absolute inset-0 h-full w-full object-cover"
        draggable={false}
      />
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />
      {!ready ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#1c1a18]">
          <p className="animate-pulse text-sm text-white/80">{loadingLabel}</p>
        </div>
      ) : null}
    </div>
  );
}
